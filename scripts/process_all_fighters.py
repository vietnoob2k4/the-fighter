#!/usr/bin/env python3
"""
1. Reorganizes all existing fighters (01..50 + boss_mahoraga) into per-character folders:
     public/assets/fighters/<id>_<slug>/
       ├── character.json
       ├── atlas.png
       ├── ult_atlas.png
       └── frames/<anim>/frame_00.png ...
2. Processes all new fighters (51..84) from multiverse_brawl_sprites_51_84/:
   - Flood-fill removes white #FFFFFF background
   - Slices 7x8 base frames and 4x8 (32) ulti frames
   - Saves individual transparent frame PNGs into frames/<anim>/
   - Packs atlas.png & ult_atlas.png, writes character.json
3. Rebuilds public/assets/fighters/roster.json (84 fighters) and boss.json.
"""

from collections import deque
import json
import os
import re
import shutil
import unicodedata
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FIGHTERS_DIR = os.path.join(ROOT, "public", "assets", "fighters")
ROSTER_PATH = os.path.join(FIGHTERS_DIR, "roster.json")
BOSS_PATH = os.path.join(FIGHTERS_DIR, "boss.json")
BACKLOG_PATH = os.path.join(ROOT, "scripts", "fgo_pending_backlog.json")
NEW_SPRITES_DIR = os.path.join(ROOT, "multiverse_brawl_sprites_51_84")

BASE_ROWS = ["idle", "run", "melee", "attack", "skill1", "skill2", "victory"]


def make_slug(name: str) -> str:
    s = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode("ascii")
    s = re.sub(r"[^a-zA-Z0-9]+", "_", s).strip("_").lower()
    return s[:36] or "fighter"


def remove_white_bg_floodfill(im: Image.Image) -> Image.Image:
    arr = np.array(im.convert("RGBA"), dtype=np.uint8)
    h, w, _ = arr.shape
    rgb = arr[:, :, :3].astype(np.int16)
    is_near_white = (
        (rgb[:, :, 0] > 232)
        & (rgb[:, :, 1] > 232)
        & (rgb[:, :, 2] > 232)
        & ((np.max(rgb, axis=2) - np.min(rgb, axis=2)) < 24)
    )

    visited = np.zeros((h, w), dtype=bool)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if is_near_white[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if is_near_white[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))

    while q:
        cy, cx = q.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and is_near_white[ny, nx]:
                visited[ny, nx] = True
                q.append((ny, nx))

    arr[visited, 3] = 0

    # Feather 1px outer bright fringe
    bg = arr[:, :, 3] == 0
    fg = ~bg
    touch_bg = np.zeros((h, w), dtype=bool)
    touch_bg[1:, :] |= bg[:-1, :]
    touch_bg[:-1, :] |= bg[1:, :]
    touch_bg[:, 1:] |= bg[:, :-1]
    touch_bg[:, :-1] |= bg[:, 1:]
    lum = (rgb[:, :, 0] + rgb[:, :, 1] + rgb[:, :, 2]) / 3.0
    fringe = fg & touch_bg & (lum > 215) & ((np.max(rgb, axis=2) - np.min(rgb, axis=2)) < 26)
    arr[fringe, 3] = np.clip((255 - lum[fringe]) * 4.5, 0, 255).astype(np.uint8)
    return Image.fromarray(arr, "RGBA")


def find_bands(proj: np.ndarray, min_len=24, min_gap=4):
    has = proj > 0
    bands = []
    in_b = False
    s = 0
    gap = 0
    for i, v in enumerate(has):
        if v:
            if not in_b:
                s = i
                in_b = True
            gap = 0
        else:
            if in_b:
                gap += 1
                if gap > min_gap:
                    e = i - gap + 1
                    if e - s >= min_len:
                        bands.append((s, e))
                    in_b = False
    if in_b:
        e = len(has)
        if e - s >= min_len:
            bands.append((s, e))
    return bands


def split_by_valleys(proj: np.ndarray, count: int):
    nz = np.where(proj > 0)[0]
    if len(nz) == 0:
        return []
    start = max(0, int(nz[0]) - 6)
    end = min(len(proj), int(nz[-1]) + 7)
    span = end - start
    step = span / float(count)
    cuts = [start]
    win = int(step * 0.25)
    for k in range(1, count):
        center = start + int(round(k * step))
        lo = max(cuts[-1] + 20, center - win)
        hi = min(end - 20, center + win)
        if lo >= hi:
            cuts.append(center)
        else:
            cuts.append(lo + int(np.argmin(proj[lo:hi])))
    cuts.append(end)
    return [(cuts[i], cuts[i + 1]) for i in range(count)]


def slice_grid(im_rgba: Image.Image, rows_count: int, cols_count: int, upscale=2):
    up = im_rgba.resize((im_rgba.width * upscale, im_rgba.height * upscale), Image.Resampling.LANCZOS)
    alpha = np.array(up)[:, :, 3]
    row_proj = (alpha > 24).sum(axis=1)
    y_bands = find_bands(row_proj, min_len=90, min_gap=10)
    if len(y_bands) != rows_count:
        y_bands = split_by_valleys(row_proj, rows_count)

    rows_frames = []
    for y0, y1 in y_bands:
        band_a = alpha[y0:y1, :]
        col_proj = (band_a > 24).sum(axis=0)
        x_bands = find_bands(col_proj, min_len=45, min_gap=10)
        if len(x_bands) != cols_count:
            x_bands = split_by_valleys(col_proj, cols_count)

        row_list = []
        for x0, x1 in x_bands:
            sub_a = band_a[:, x0:x1]
            xs = np.where((sub_a > 20).any(axis=0))[0]
            ys = np.where((sub_a > 20).any(axis=1))[0]
            if len(xs) == 0 or len(ys) == 0:
                continue
            tx0, tx1 = x0 + int(xs[0]), x0 + int(xs[-1]) + 1
            ty0, ty1 = y0 + int(ys[0]), y0 + int(ys[-1]) + 1
            crop = up.crop((tx0, ty0, tx1, ty1))
            w, h = crop.size
            foot_a = np.array(crop)[int(h * 0.65):, :, 3]
            if foot_a.sum() > 0:
                col_mass = foot_a.sum(axis=0)
                anchor_x = float(np.sum(np.arange(w) * col_mass) / np.sum(col_mass))
            else:
                anchor_x = w / 2.0
            row_list.append({
                "img": crop,
                "w": w,
                "h": h,
                "anchorX": round(anchor_x, 1),
                "anchorY": float(h),
            })
        rows_frames.append(row_list)
    return rows_frames


def pack_atlas(frames_dict: dict, out_path: str, max_w=2048, quantize=False):
    all_frames = []
    for anim_name, flist in frames_dict.items():
        for f in flist:
            all_frames.append(f)

    pad = 4
    cur_x, cur_y, row_h = pad, pad, 0
    for f in all_frames:
        if cur_x + f["w"] + pad > max_w:
            cur_x = pad
            cur_y += row_h + pad
            row_h = 0
        f["ax"] = cur_x
        f["ay"] = cur_y
        cur_x += f["w"] + pad
        row_h = max(row_h, f["h"])

    atlas_h = max(1, cur_y + row_h + pad)
    atlas = Image.new("RGBA", (max_w, atlas_h), (0, 0, 0, 0))
    for f in all_frames:
        atlas.paste(f["img"], (f["ax"], f["ay"]), f["img"])

    if quantize:
        atlas = atlas.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
    atlas.save(out_path, "PNG", optimize=True)

    return {
        anim_name: [
            {
                "x": f["ax"],
                "y": f["ay"],
                "w": f["w"],
                "h": f["h"],
                "anchorX": f["anchorX"],
                "anchorY": f["anchorY"],
            }
            for f in flist
        ]
        for anim_name, flist in frames_dict.items()
    }


def save_individual_frames(frames_root: str, anim_name: str, flist: list):
    anim_dir = os.path.join(frames_root, anim_name)
    os.makedirs(anim_dir, exist_ok=True)
    for idx, f in enumerate(flist):
        f["img"].save(os.path.join(anim_dir, f"frame_{idx:02d}.png"), "PNG", optimize=True)


def migrate_existing_fighter(meta: dict) -> dict:
    fid = meta["id"]
    folder_name = fid if fid == "boss_mahoraga" else f"{fid}_{make_slug(meta['name'])}"
    fdir = os.path.join(FIGHTERS_DIR, folder_name)
    frames_dir = os.path.join(fdir, "frames")
    os.makedirs(frames_dir, exist_ok=True)

    base_rel = meta["atlas"].replace("assets/fighters/", "")
    base_src = os.path.join(FIGHTERS_DIR, base_rel)
    base_dst = os.path.join(fdir, "atlas.png")
    if os.path.exists(base_src) and os.path.abspath(base_src) != os.path.abspath(base_dst):
        base_img = Image.open(base_src).convert("RGBA")
        for anim_name in BASE_ROWS:
            flist = meta["animations"].get(anim_name, [])
            anim_dir = os.path.join(frames_dir, anim_name)
            os.makedirs(anim_dir, exist_ok=True)
            for idx, fr in enumerate(flist):
                crop = base_img.crop((fr["x"], fr["y"], fr["x"] + fr["w"], fr["y"] + fr["h"]))
                crop.save(os.path.join(anim_dir, f"frame_{idx:02d}.png"), "PNG", optimize=True)
        shutil.move(base_src, base_dst)

    if meta.get("secretAtlas"):
        ult_rel = meta["secretAtlas"].replace("assets/fighters/", "")
        ult_src = os.path.join(FIGHTERS_DIR, ult_rel)
        ult_dst = os.path.join(fdir, "ult_atlas.png")
        if os.path.exists(ult_src) and os.path.abspath(ult_src) != os.path.abspath(ult_dst):
            ult_img = Image.open(ult_src).convert("RGBA")
            slist = meta["animations"].get("secret", [])
            sdir = os.path.join(frames_dir, "secret")
            os.makedirs(sdir, exist_ok=True)
            for idx, fr in enumerate(slist):
                crop = ult_img.crop((fr["x"], fr["y"], fr["x"] + fr["w"], fr["y"] + fr["h"]))
                crop.save(os.path.join(sdir, f"frame_{idx:02d}.png"), "PNG", optimize=True)
            shutil.move(ult_src, ult_dst)

    updated = dict(meta)
    updated["folder"] = f"assets/fighters/{folder_name}"
    updated["atlas"] = f"assets/fighters/{folder_name}/atlas.png"
    if meta.get("secretAtlas"):
        updated["secretAtlas"] = f"assets/fighters/{folder_name}/ult_atlas.png"

    with open(os.path.join(fdir, "character.json"), "w", encoding="utf-8") as cf:
        json.dump(updated, cf, ensure_ascii=False, indent=2)
    return updated


def derive_stats_and_skills(b: dict) -> dict:
    arch = b["archetype"]
    style = b["secretStyle"]
    ranged = style in ("beam", "gunfu", "storm") or arch in ("Xạ Thủ", "Pháp Sư")
    hp = 1140 if arch in ("Đỡ Đòn", "Đấu Sĩ") else 1070 if arch in ("Hủy Diệt", "Cuồng Kiếm") else 980 if arch in ("Sát Thủ", "Tốc Độ") else 1020
    spd = 430 if arch in ("Tốc Độ", "Sát Thủ", "Áp Sát", "Nhẫn Giả") else 375 if arch in ("Đỡ Đòn", "Hủy Diệt") else 400
    pwr = 1.17 if arch in ("Hủy Diệt", "Cuồng Kiếm") else 1.12 if arch in ("Sát Thủ", "Đấu Sĩ", "Pháp Sư") else 1.09

    if style == "gunfu":
        skills = {
            "melee": "Cận Chiến Chiến Thuật",
            "attack": "Liên Hoàn Xả Đạn",
            "skill1": "Vòng Xoáy Hỏa Lực",
            "skill2": "Oanh Tạc Chấn Địa",
            "secret": b["secret"],
        }
    elif style == "storm":
        skills = {
            "melee": "Đánh Pháp Thuật",
            "attack": "Xung Kích Nguyên Tố",
            "skill1": "Lốc Xoáy Ma Pháp",
            "skill2": "Thiên Giáng Bão Tố",
            "secret": b["secret"],
        }
    elif style == "barrage" or style == "slam":
        skills = {
            "melee": "Liên Hoàn Trọng Kích",
            "attack": "Xung Kích Phá Không",
            "skill1": "Cuồng Phong Toàn Thân",
            "skill2": "Địa Chấn Hủy Diệt",
            "secret": b["secret"],
        }
    else:
        skills = {
            "melee": "Liên Trảm Thần Tốc",
            "attack": "Kiếm Khí Xuyên Phá",
            "skill1": "Vòng Xoáy Kiếm Vũ",
            "skill2": "Thiên Kiếm Chấn Địa",
            "secret": b["secret"],
        }

    return {"hp": hp, "speed": spd, "power": pwr, "ranged": ranged, "skills": skills}


def process_new_fighter(b: dict) -> dict:
    fid = str(b["id"])
    folder_name = f"{fid}_{make_slug(b['name'])}"
    fdir = os.path.join(FIGHTERS_DIR, folder_name)
    frames_dir = os.path.join(fdir, "frames")
    os.makedirs(frames_dir, exist_ok=True)

    base_raw = Image.open(os.path.join(NEW_SPRITES_DIR, f"{fid}_base.png"))
    ult_raw = Image.open(os.path.join(NEW_SPRITES_DIR, f"{fid}_ulti.png"))

    base_clean = remove_white_bg_floodfill(base_raw)
    ult_clean = remove_white_bg_floodfill(ult_raw)

    base_rows = slice_grid(base_clean, 7, 8, upscale=2)
    ult_rows = slice_grid(ult_clean, 4, 8, upscale=2)

    base_dict = {BASE_ROWS[i]: base_rows[i] for i in range(len(BASE_ROWS))}
    ult_flat = [fr for row in ult_rows for fr in row]
    ult_dict = {"secret": ult_flat}

    for anim_name, flist in base_dict.items():
        save_individual_frames(frames_dir, anim_name, flist)
    save_individual_frames(frames_dir, "secret", ult_flat)

    base_anims = pack_atlas(base_dict, os.path.join(fdir, "atlas.png"), max_w=2048, quantize=False)
    ult_anims = pack_atlas(ult_dict, os.path.join(fdir, "ult_atlas.png"), max_w=2048, quantize=True)

    anims = {**base_anims, **ult_anims}
    derived = derive_stats_and_skills(b)

    entry = {
        "id": fid,
        "name": b["name"],
        "title": b["title"],
        "color": b["color"],
        "accent": b["accent"],
        "archetype": b["archetype"],
        "hp": derived["hp"],
        "speed": derived["speed"],
        "power": derived["power"],
        "ranged": derived["ranged"],
        "skills": derived["skills"],
        "secretStyle": b["secretStyle"],
        "folder": f"assets/fighters/{folder_name}",
        "atlas": f"assets/fighters/{folder_name}/atlas.png",
        "secretAtlas": f"assets/fighters/{folder_name}/ult_atlas.png",
        "animations": anims,
    }

    with open(os.path.join(fdir, "character.json"), "w", encoding="utf-8") as cf:
        json.dump(entry, cf, ensure_ascii=False, indent=2)

    print(f"Processed #{fid} {b['name']} -> {folder_name} (base={sum(len(v) for v in base_anims.values())}, ulti={len(ult_flat)})")
    return entry


def main():
    with open(ROSTER_PATH, "r", encoding="utf-8") as f:
        old_roster = json.load(f)
    with open(BOSS_PATH, "r", encoding="utf-8") as f:
        old_boss = json.load(f)
    with open(BACKLOG_PATH, "r", encoding="utf-8") as f:
        backlog = json.load(f)["pending"]

    new_roster = []
    seen_ids = set()

    print("Step 1: Reorganizing existing 50 fighters + Boss into per-character folders & frames...")
    for m in old_roster:
        updated = migrate_existing_fighter(m)
        new_roster.append(updated)
        seen_ids.add(updated["id"])

    boss_updated = migrate_existing_fighter(old_boss)
    with open(BOSS_PATH, "w", encoding="utf-8") as f:
        json.dump(boss_updated, f, ensure_ascii=False, indent=2)

    print("Step 2: Processing new fighters 51..84 from multiverse_brawl_sprites_51_84/...")
    for b in backlog:
        fid = str(b["id"])
        if fid in seen_ids:
            continue
        base_file = os.path.join(NEW_SPRITES_DIR, f"{fid}_base.png")
        ult_file = os.path.join(NEW_SPRITES_DIR, f"{fid}_ulti.png")
        if os.path.exists(base_file) and os.path.exists(ult_file):
            entry = process_new_fighter(b)
            new_roster.append(entry)
            seen_ids.add(fid)

    with open(ROSTER_PATH, "w", encoding="utf-8") as f:
        json.dump(new_roster, f, ensure_ascii=False, indent=2)

    print(f"Done! Total fighters in roster.json: {len(new_roster)} (+ 1 Boss = {len(new_roster) + 1})")


if __name__ == "__main__":
    main()
