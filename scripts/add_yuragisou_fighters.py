#!/usr/bin/env python3
"""
Process generated sprite sheets for Kogarashi Fuyuzora (46), Nonko Arahabaki (47),
and Sagiri Ameno (48): remove white background via exterior flood-fill, slice 7x8
animation bands, pack into public/assets/fighters/{46,47,48}.png, and update roster.json.
"""

from collections import deque
import json
import os
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW_SPRITE_DIR = os.path.join(ROOT, "raw", "sprite")
OUT_DIR = os.path.join(ROOT, "public", "assets", "fighters")
ROSTER_PATH = os.path.join(OUT_DIR, "roster.json")

ROW_NAMES = ["idle", "run", "melee", "attack", "skill1", "skill2", "victory"]

FIGHTERS = [
    {
        "id": "46",
        "src_jpg": "/home/pc/.gemini/antigravity/brain/775a3b2c-4f7f-4f28-8b34-120171fa6143/46_kogarashi_v2_1797991199213.jpg",
        "raw_png": "46_kogarashi.png",
        "name": "Kogarashi Fuyuzora",
        "title": "7th Yatahagane",
        "color": "#38bdf8",
        "accent": "#fde047",
        "archetype": "Đấu Sĩ",
        "hp": 1120,
        "speed": 410,
        "power": 1.15,
        "ranged": True,
        "skills": {
            "melee": "Quyền Cước Bát Chỉ",
            "attack": "Áp Suất Không Quyền",
            "skill1": "Cuồng Phong Toàn Thân",
            "skill2": "Chấn Địa Bát Chỉ",
        },
    },
    {
        "id": "47",
        "src_jpg": "/home/pc/.gemini/antigravity/brain/775a3b2c-4f7f-4f28-8b34-120171fa6143/47_nonko_1797991177644.jpg",
        "raw_png": "47_nonko.png",
        "name": "Nonko Arahabaki",
        "title": "Yoinozaka Oni",
        "color": "#ef4444",
        "accent": "#fb923c",
        "archetype": "Hỏa Lực",
        "hp": 1140,
        "speed": 390,
        "power": 1.16,
        "ranged": True,
        "skills": {
            "melee": "Quỷ Trảo Liên Kích",
            "attack": "Quỷ Hỏa & Hào Quang Sừng",
            "skill1": "Vòng Xoáy Lửa Quỷ",
            "skill2": "Địa Chấn Quỷ Tộc",
        },
    },
    {
        "id": "48",
        "src_jpg": "/home/pc/.gemini/antigravity/brain/775a3b2c-4f7f-4f28-8b34-120171fa6143/48_sagiri_1797991178386.jpg",
        "raw_png": "48_sagiri.png",
        "name": "Sagiri Ameno",
        "title": "Chuuma Demon-Slayer",
        "color": "#8b5cf6",
        "accent": "#67e8f9",
        "archetype": "Nhẫn Giả",
        "hp": 990,
        "speed": 430,
        "power": 1.11,
        "ranged": True,
        "skills": {
            "melee": "Song Khổ Vô Ảnh",
            "attack": "Áo Nghĩa: Thu Vũ Loạn Xạ",
            "skill1": "Bí Kỹ: Vũ Long Toàn Phong",
            "skill2": "Nhẫn Thuật: Thiên Giáng Trảm",
        },
    },
]


def remove_white_bg_floodfill(im: Image.Image) -> Image.Image:
    """Remove exterior white background via BFS flood-fill + gentle edge feathering."""
    arr = np.array(im.convert("RGBA"), dtype=np.uint8)
    h, w, _ = arr.shape
    rgb = arr[:, :, :3].astype(np.int16)
    is_near_white = (rgb[:, :, 0] > 232) & (rgb[:, :, 1] > 232) & (rgb[:, :, 2] > 232) & (
        (np.max(rgb, axis=2) - np.min(rgb, axis=2)) < 24
    )

    visited = np.zeros((h, w), dtype=bool)
    q = deque()

    # Seed all 4 borders + horizontal/vertical grid dividers if near-white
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

    # Soften 1px bright fringe touching transparent pixels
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


def split_by_valleys(proj: np.ndarray, count: int) -> list[tuple[int, int]]:
    """Find `count - 1` minimum-density valley cuts across the active span."""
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
            best = lo + int(np.argmin(proj[lo:hi]))
            cuts.append(best)
    cuts.append(end)
    return [(cuts[i], cuts[i + 1]) for i in range(count)]


def slice_and_pack(meta: dict, clean_rgba: Image.Image) -> dict:
    # Upscale 2x so sprites match ~200px baseline height of existing roster (01..45)
    up = clean_rgba.resize((clean_rgba.width * 2, clean_rgba.height * 2), Image.Resampling.LANCZOS)
    arr = np.array(up)
    alpha = arr[:, :, 3]

    row_proj = (alpha > 24).sum(axis=1)
    y_bands = find_bands(row_proj, min_len=90, min_gap=10)
    if len(y_bands) != 7:
        y_bands = split_by_valleys(row_proj, 7)

    rows_data = {}
    all_frames = []

    for row_idx, row_name in enumerate(ROW_NAMES):
        y0, y1 = y_bands[row_idx]
        band_a = alpha[y0:y1, :]
        col_proj = (band_a > 24).sum(axis=0)
        x_bands = find_bands(col_proj, min_len=45, min_gap=10)

        if len(x_bands) != 8:
            x_bands = split_by_valleys(col_proj, 8)

        flist = []
        for x0, x1 in x_bands:
            sub_a = band_a[:, x0:x1]
            xs = np.where((sub_a > 20).any(axis=0))[0]
            ys = np.where((sub_a > 20).any(axis=1))[0]
            if len(xs) == 0 or len(ys) == 0:
                continue
            tx0 = x0 + int(xs[0])
            tx1 = x0 + int(xs[-1]) + 1
            ty0 = y0 + int(ys[0])
            ty1 = y0 + int(ys[-1]) + 1

            crop = up.crop((tx0, ty0, tx1, ty1))
            w, h = crop.size
            foot_a = np.array(crop)[int(h * 0.65) :, :, 3]
            if foot_a.sum() > 0:
                col_mass = foot_a.sum(axis=0)
                anchor_x = float(np.sum(np.arange(w) * col_mass) / np.sum(col_mass))
            else:
                anchor_x = w / 2.0

            entry = {
                "img": crop,
                "w": w,
                "h": h,
                "anchorX": round(anchor_x, 1),
                "anchorY": float(h),
            }
            flist.append(entry)
            all_frames.append(entry)
        rows_data[row_name] = flist

    # Shelf-pack into atlas PNG (max width 2048)
    max_w = 2048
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

    atlas_h = cur_y + row_h + pad
    atlas = Image.new("RGBA", (max_w, atlas_h), (0, 0, 0, 0))
    for f in all_frames:
        atlas.paste(f["img"], (f["ax"], f["ay"]))

    out_png = os.path.join(OUT_DIR, f"{meta['id']}.png")
    atlas.save(out_png, "PNG", optimize=True)

    anims = {
        rn: [
            {
                "x": f["ax"],
                "y": f["ay"],
                "w": f["w"],
                "h": f["h"],
                "anchorX": f["anchorX"],
                "anchorY": f["anchorY"],
            }
            for f in rows_data[rn]
        ]
        for rn in ROW_NAMES
    }

    return {
        "name": meta["name"],
        "title": meta["title"],
        "color": meta["color"],
        "accent": meta["accent"],
        "archetype": meta["archetype"],
        "hp": meta["hp"],
        "speed": meta["speed"],
        "power": meta["power"],
        "ranged": meta["ranged"],
        "skills": dict(meta["skills"]),
        "id": meta["id"],
        "atlas": f"assets/fighters/{meta['id']}.png",
        "animations": anims,
    }


def main():
    os.makedirs(RAW_SPRITE_DIR, exist_ok=True)
    with open(ROSTER_PATH, "r", encoding="utf-8") as f:
        roster = json.load(f)

    by_id = {f["id"]: idx for idx, f in enumerate(roster)}

    for cfg in FIGHTERS:
        im = Image.open(cfg["src_jpg"])
        clean = remove_white_bg_floodfill(im)
        raw_out = os.path.join(RAW_SPRITE_DIR, cfg["raw_png"])
        clean.save(raw_out, "PNG", optimize=True)

        entry = slice_and_pack(cfg, clean)
        counts = {k: len(v) for k, v in entry["animations"].items()}
        print(f"Extracted {cfg['id']} ({cfg['name']}): {counts}")

        if cfg["id"] in by_id:
            roster[by_id[cfg["id"]]] = entry
        else:
            roster.append(entry)

    with open(ROSTER_PATH, "w", encoding="utf-8") as f:
        json.dump(roster, f, ensure_ascii=False, indent=2)
    print(f"Updated roster.json -> {len(roster)} fighters")


if __name__ == "__main__":
    main()
