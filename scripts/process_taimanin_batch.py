#!/usr/bin/env python3
"""
Parallel processor for:
1. New fighters 085..235 from multiverse_brawl_taimanin_085_235_complete/:
   - Parses CHECKLIST_TAIMANIN.md for exact names & Wiki links
   - Flood-fill removes white #FFFFFF background
   - Slices 7x8 base frames (56) and 4x8 ulti frames (32)
   - Saves individual PNGs in frames/<anim>/frame_XX.png
   - Packs atlas.png & ult_atlas.png, creates 96x96 portrait.png, writes character.json
2. Ensures ALL existing folders (01..84 + boss_mahoraga) also have 96x96 portrait.png
3. Rebuilds public/assets/fighters/roster.json (235 fighters) and boss.json.
"""

from concurrent.futures import ProcessPoolExecutor, as_completed
import json
import os
import re
import sys
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from process_all_fighters import (
    BASE_ROWS,
    derive_stats_and_skills,
    make_slug,
    pack_atlas,
    remove_white_bg_floodfill,
    slice_grid,
)
from build_sprite_prompt_pack import guess_taimanin_style

FIGHTERS_DIR = os.path.join(ROOT, "public", "assets", "fighters")
ROSTER_PATH = os.path.join(FIGHTERS_DIR, "roster.json")
BOSS_PATH = os.path.join(FIGHTERS_DIR, "boss.json")
SRC_DIR = os.path.join(ROOT, "multiverse_brawl_taimanin_085_235_complete")
CHECKLIST_SRC = os.path.join(SRC_DIR, "CHECKLIST_TAIMANIN.md")


def make_portrait_from_frame(frame_img: Image.Image, out_path: str):
    w, h = frame_img.size
    scale = min(82.0 / w, 82.0 / h)
    nw = max(1, int(round(w * scale)))
    nh = max(1, int(round(h * scale)))
    resized = frame_img.resize((nw, nh), Image.Resampling.BILINEAR)
    thumb = Image.new("RGBA", (96, 96), (0, 0, 0, 0))
    px = (96 - nw) // 2
    py = max(0, 92 - nh)
    thumb.paste(resized, (px, py), resized)
    thumb.save(out_path, "PNG", compress_level=6)


def parse_taimanin_checklist():
    entries = []
    pat = re.compile(r"\*\*#(\d{3})\s+(.+?)\*\*.*?(https://\S+)")
    with open(CHECKLIST_SRC, "r", encoding="utf-8") as f:
        for line in f:
            m = pat.search(line)
            if not m:
                continue
            fid = str(int(m.group(1)))  # "85".."235"
            raw_id = m.group(1)          # "085".."235"
            name = m.group(2).strip()
            wiki = m.group(3).strip()
            arch, col, acc, style = guess_taimanin_style(name)
            entries.append({
                "id": fid,
                "raw_id": raw_id,
                "name": name,
                "title": "Taimanin",
                "wiki": wiki,
                "archetype": arch,
                "color": col,
                "accent": acc,
                "secretStyle": style,
                "secret": f"Đối Ma Bí Truyền: {name} Tuyệt Kỹ",
            })
    return entries


def save_frames_fast(frames_root: str, anim_name: str, flist: list):
    anim_dir = os.path.join(frames_root, anim_name)
    os.makedirs(anim_dir, exist_ok=True)
    for idx, f in enumerate(flist):
        f["img"].save(os.path.join(anim_dir, f"frame_{idx:02d}.png"), "PNG", compress_level=1)


def process_one_taimanin(b: dict) -> dict:
    fid = b["id"]
    raw_id = b["raw_id"]
    folder_name = f"{raw_id}_{make_slug(b['name'])}"
    fdir = os.path.join(FIGHTERS_DIR, folder_name)
    frames_dir = os.path.join(fdir, "frames")
    os.makedirs(frames_dir, exist_ok=True)

    base_raw = Image.open(os.path.join(SRC_DIR, f"{raw_id}_base.png"))
    ult_raw = Image.open(os.path.join(SRC_DIR, f"{raw_id}_ulti.png"))

    base_clean = remove_white_bg_floodfill(base_raw)
    ult_clean = remove_white_bg_floodfill(ult_raw)

    base_rows = slice_grid(base_clean, 7, 8, upscale=2)
    ult_rows = slice_grid(ult_clean, 4, 8, upscale=2)

    base_dict = {BASE_ROWS[i]: base_rows[i] for i in range(len(BASE_ROWS))}
    ult_flat = [fr for row in ult_rows for fr in row]
    ult_dict = {"secret": ult_flat}

    for anim_name, flist in base_dict.items():
        save_frames_fast(frames_dir, anim_name, flist)
    save_frames_fast(frames_dir, "secret", ult_flat)

    # Generate 96x96 portrait thumbnail
    make_portrait_from_frame(base_dict["idle"][0]["img"], os.path.join(fdir, "portrait.png"))

    # Quantize atlases gently (FASTOCTREE) for crisp colors + compact web/mobile size
    base_anims = pack_atlas(base_dict, os.path.join(fdir, "atlas.png"), max_w=2048, quantize=True)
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
        "taimanin": True,
        "skills": derived["skills"],
        "secretStyle": b["secretStyle"],
        "folder": f"assets/fighters/{folder_name}",
        "portrait": f"assets/fighters/{folder_name}/portrait.png",
        "atlas": f"assets/fighters/{folder_name}/atlas.png",
        "secretAtlas": f"assets/fighters/{folder_name}/ult_atlas.png",
        "animations": anims,
    }

    with open(os.path.join(fdir, "character.json"), "w", encoding="utf-8") as cf:
        json.dump(entry, cf, ensure_ascii=False, indent=2)

    return entry


def ensure_existing_portrait(meta: dict) -> dict:
    folder_rel = meta["folder"].replace("assets/fighters/", "")
    fdir = os.path.join(FIGHTERS_DIR, folder_rel)
    portrait_path = os.path.join(fdir, "portrait.png")
    if not os.path.exists(portrait_path):
        frame0_path = os.path.join(fdir, "frames", "idle", "frame_00.png")
        if os.path.exists(frame0_path):
            im = Image.open(frame0_path).convert("RGBA")
        else:
            atlas_im = Image.open(os.path.join(ROOT, "public", meta["atlas"])).convert("RGBA")
            fr = meta["animations"]["idle"][0]
            im = atlas_im.crop((fr["x"], fr["y"], fr["x"] + fr["w"], fr["y"] + fr["h"]))
        make_portrait_from_frame(im, portrait_path)
    meta["portrait"] = f"{meta['folder']}/portrait.png"
    with open(os.path.join(fdir, "character.json"), "w", encoding="utf-8") as cf:
        json.dump(meta, cf, ensure_ascii=False, indent=2)
    return meta


def main():
    with open(ROSTER_PATH, "r", encoding="utf-8") as f:
        old_roster = json.load(f)
    with open(BOSS_PATH, "r", encoding="utf-8") as f:
        boss = json.load(f)

    print("Step 1: Generating 96x96 portraits for existing 84 fighters + Boss...")
    roster = [ensure_existing_portrait(m) for m in old_roster]
    boss = ensure_existing_portrait(boss)
    with open(BOSS_PATH, "w", encoding="utf-8") as f:
        json.dump(boss, f, ensure_ascii=False, indent=2)

    existing_ids = {m["id"] for m in roster}
    todos = [e for e in parse_taimanin_checklist() if e["id"] not in existing_ids]
    print(f"Step 2: Processing {len(todos)} new Taimanin fighters (085..235) in parallel...")

    new_entries = []
    workers = min(8, os.cpu_count() or 4)
    with ProcessPoolExecutor(max_workers=workers) as pool:
        futs = {pool.submit(process_one_taimanin, item): item for item in todos}
        done_cnt = 0
        for fut in as_completed(futs):
            entry = fut.result()
            new_entries.append(entry)
            done_cnt += 1
            if done_cnt % 15 == 0 or done_cnt == len(todos):
                print(f"  Processed {done_cnt}/{len(todos)} -> latest #{entry['id']} {entry['name']}")

    roster.extend(new_entries)
    roster.sort(key=lambda x: int(x["id"]))
    with open(ROSTER_PATH, "w", encoding="utf-8") as f:
        json.dump(roster, f, ensure_ascii=False, indent=2)

    print(f"Done! Total fighters in roster.json: {len(roster)} (+ 1 Boss = {len(roster) + 1})")


if __name__ == "__main__":
    main()
