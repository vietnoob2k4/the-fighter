#!/usr/bin/env python3
"""
Process Fate/Grand Order Saber sprite sheets and register them in
public/assets/fighters/{id}.png and public/assets/fighters/roster.json.
"""

import json
import os
from PIL import Image
from add_yuragisou_fighters import remove_white_bg_floodfill, slice_and_pack

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW_SPRITE_DIR = os.path.join(ROOT, "raw", "sprite")
OUT_DIR = os.path.join(ROOT, "public", "assets", "fighters")
ROSTER_PATH = os.path.join(OUT_DIR, "roster.json")

FGO_FIGHTERS = [
    {
        "id": "49",
        "src_jpg": "/home/pc/.gemini/antigravity/brain/775a3b2c-4f7f-4f28-8b34-120171fa6143/artoria_saber_spritesheet_v3_1797991985738.jpg",
        "raw_png": "49_artoria.png",
        "name": "Artoria Pendragon",
        "title": "King of Knights",
        "color": "#38bdf8",
        "accent": "#fde047",
        "archetype": "Kiếm Thánh",
        "hp": 1100,
        "speed": 415,
        "power": 1.15,
        "ranged": True,
        "skills": {
            "melee": "Phong Vương Kiếm Vũ",
            "attack": "Thánh Quang Excalibur",
            "skill1": "Phong Vương Kết Giới (Invisible Air)",
            "skill2": "Excalibur Thánh Trảm",
        },
    },
    {
        "id": "50",
        "src_jpg": "/home/pc/.gemini/antigravity/brain/775a3b2c-4f7f-4f28-8b34-120171fa6143/mordred_sprite_sheet_v2_1797991965256.jpg",
        "raw_png": "50_mordred.png",
        "name": "Mordred",
        "title": "Saber of Red",
        "color": "#ef4444",
        "accent": "#fca5a5",
        "archetype": "Cuồng Kiếm",
        "hp": 1080,
        "speed": 420,
        "power": 1.16,
        "ranged": True,
        "skills": {
            "melee": "Huyết Kiếm Clarent",
            "attack": "Lôi Huyết Xung Kích",
            "skill1": "Cuồng Lôi Toàn Phong",
            "skill2": "Clarent Phá Địa",
        },
    },
]


def main():
    os.makedirs(RAW_SPRITE_DIR, exist_ok=True)
    with open(ROSTER_PATH, "r", encoding="utf-8") as f:
        roster = json.load(f)

    by_id = {f["id"]: idx for idx, f in enumerate(roster)}

    for cfg in FGO_FIGHTERS:
        if not os.path.exists(cfg["src_jpg"]):
            print(f"Skipping {cfg['id']} ({cfg['name']}): missing {cfg['src_jpg']}")
            continue
        im = Image.open(cfg["src_jpg"])
        clean = remove_white_bg_floodfill(im)
        clean.save(os.path.join(RAW_SPRITE_DIR, cfg["raw_png"]), "PNG", optimize=True)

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
