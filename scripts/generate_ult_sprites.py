#!/usr/bin/env python3
"""
Generate a dedicated 32-frame Secret Skill sprite atlas (ult_<id>.png)
for every playable fighter (01..45) and Boss Mahoraga, and update
public/assets/fighters/roster.json & boss.json with animations.secret + skills.secret.
"""

import json
import math
import os
import random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FIGHTERS_DIR = os.path.join(ROOT, "public", "assets", "fighters")
ROSTER_PATH = os.path.join(FIGHTERS_DIR, "roster.json")
BOSS_PATH = os.path.join(FIGHTERS_DIR, "boss.json")

FRAME_COUNT = 32
CW, CH = 340, 290
FOOT_X, FOOT_Y = 150, 252

# Character-specific skill names & animation styles (id -> (skill_name, style))
SECRET_DATA = {
    "01": ("Bóng Tối Vô Tận: Cấm Kiếm Trảm", "slash"),
    "02": ("Chiến Hồn Sparta: Bá Vương Thương", "slam"),
    "03": ("Thiên Tinh Ma Pháp: Cực Quang Phá", "beam"),
    "04": ("Tinh Linh Tuyệt Kiếm: Bão Lá Thần", "slash"),
    "05": ("Tứ Thủ Địa Chấn: Cuồng Lực Phá", "slam"),
    "06": ("Xanh Lam Bão Tố: Hống Thiên Kích", "slam"),
    "07": ("Song Tấu Hỗn Mang: Liên Kích Bão", "barrage"),
    "08": ("Túi Thần Kỳ Tích: Đại Pháo Không Khí", "beam"),
    "09": ("Ma Cước Ifrit Jambe: Hỏa Liên Cước", "barrage"),
    "10": ("Ope Ope No Mi: Gamma Kroom", "slash"),
    "11": ("Star Platinum: The World Ora-Ora", "stand"),
    "12": ("Lãnh Địa: Phục Ma Ngự Trù Tử", "storm"),
    "13": ("Lãnh Địa: Vô Lượng Hư Thức Tử", "storm"),
    "14": ("Quỷ Khí Cửu Kiếm: A Tu La", "slash"),
    "15": ("Siêu Lõi Lò Phản Ứng: Hỏa Pháo Hủy Diệt", "beam"),
    "16": ("The World: Ngưng Đọng Thập Tự Dao", "stand"),
    "17": ("Final Flash: Cuồng Nộ Hoàng Tử Ki", "beam"),
    "18": ("Cực Ý Tự Tại: Siêu Kamehameha", "beam"),
    "19": ("Trừ Linh Cộng Hưởng: Trâm Hoa Bạo", "storm"),
    "20": ("Lõi Năng Lượng Vĩnh Cửu: Siêu Liên Hoàn", "gunfu"),
    "21": ("Hỏa Vũ Nhẫn Pháp: Phượng Hoàng Thiên Vũ", "slam"),
    "22": ("Delta Red: Xoáy Sát Liên Hoàn", "barrage"),
    "23": ("Thiên Cước Huyền Ảnh: Bách Liệt Cước", "barrage"),
    "24": ("Thiên Thời Bổng: Lôi Vân Bão Tố", "storm"),
    "25": ("Hana Hana No Mi: Thiên Thủ Ác Ma", "storm"),
    "26": ("Vua Bắn Tỉa: Siêu Pháo Hỏa Điểu", "gunfu"),
    "27": ("General Franky: Siêu Radical Beam", "gunfu"),
    "28": ("Gear 5: Bạch Thần Bách Liệt Quyền", "barrage"),
    "29": ("Monster Point: Cuồng Thú Xung Kích", "slam"),
    "30": ("Linh Hồn Hoàng Tuyền: Băng Kiếm Đoạn Khúc", "slash"),
    "31": ("Ngư Nhân Không Thủ Đạo: Hải Lưu Phá", "slam"),
    "32": ("Thần Thú Bạch Lang: Băng Lôi Bát Quái", "storm"),
    "33": ("Nữ Thần Chiến Tranh: Thiên Thương Phá", "slam"),
    "34": ("Siêu Bong Bóng Áp Suất: Liên Xạ", "gunfu"),
    "35": ("Pháp Trận Linh Hồn: Hồn Tinh Bộc Phát", "beam"),
    "36": ("YoRHa 2B: Bạch Khế Ước Loạn Vũ", "slash"),
    "37": ("YoRHa 2P: Thánh Kiếm Phán Quyết", "slash"),
    "38": ("Phong Thủy Nhãn: Tà Cước Vô Ảnh", "barrage"),
    "39": ("YoRHa A2: Cuồng Nộ Bạo Kiếm", "slash"),
    "40": ("Hắc Miêu Ảnh: Xuyên Tâm Móng Vuốt", "slam"),
    "41": ("Gián Điệp Đỏ: Đạn Hoa Hồng Tử Thần", "gunfu"),
    "42": ("Bão Đạn Sinh Tồn: Hỏa Lực Áp Đảo", "gunfu"),
    "43": ("Đặc Nhiệm Raccoon: Đạn Bạc & Lựu Đạn", "gunfu"),
    "44": ("Y Chiến Đặc Nhiệm: Xung Điện Trị Liệu Phá", "gunfu"),
    "45": ("S.T.A.R.S: Railgun Hủy Diệt", "gunfu"),
    "46": ("Bát Chỉ Cương Vô Địch: Lôi Phong Phá", "beam"),
    "47": ("Quỷ Tộc Khai Ấn: Bạo Viêm Tửu Pháo", "storm"),
    "48": ("Vũ Dã Lưu: Bách Hoa Thu Vũ Long", "slash"),
    "49": ("Excalibur: Thánh Kiếm Hứa Hẹn Chiến Thắng", "beam"),
    "50": ("Clarent Blood Arthur: Phản Nghịch Vương Miện", "slash"),
    "51": ("Lục Đạo Ngũ Luân: Thiên Ma Vô Ảnh Trảm", "slash"),
    "52": ("Vô Minh Tam Đoạn Đột (Mumyou Sandan-zuki)", "slash"),
    "53": ("Black Dog Galatine: Thái Dương Thiêu Rụi", "slam"),
    "54": ("Tsumukari Muramasa: Thần Rèn Đao Tế", "slash"),
    "boss_mahoraga": ("Bát Ác Pháp Luân: Thích Ứng Tuyệt Diệt", "storm"),
}


def hex_to_rgba(hx, alpha=255):
    hx = hx.lstrip("#")
    if len(hx) == 3:
        hx = "".join(c * 2 for c in hx)
    r = int(hx[0:2], 16)
    g = int(hx[2:4], 16)
    b = int(hx[4:6], 16)
    return (r, g, b, alpha)


def tint_image(im, rgba):
    arr = np.array(im.convert("RGBA"))
    alpha = arr[:, :, 3]
    out = np.zeros_like(arr)
    out[:, :, 0] = rgba[0]
    out[:, :, 1] = rgba[1]
    out[:, :, 2] = rgba[2]
    out[:, :, 3] = (alpha.astype(np.float32) * (rgba[3] / 255.0)).astype(np.uint8)
    return Image.fromarray(out, "RGBA")


def pick_frame(anims, key, t_norm):
    idle_h = anims["idle"][0]["h"] if anims.get("idle") else 200
    raw = anims.get(key) or anims.get("idle")
    lst = [f for f in raw if not (f["w"] == 96 and f["h"] == 96) and f["h"] >= idle_h * 0.72 and f["w"] >= 50]
    if not lst:
        lst = [f for f in anims.get("idle", raw) if not (f["w"] == 96 and f["h"] == 96)] or raw
    idx = min(len(lst) - 1, max(0, int(t_norm * len(lst))))
    return lst[idx]


def paste_sprite(canvas, atlas_img, frame_meta, dx=0, dy=0, alpha=1.0, tint_rgba=None, scale=1.0):
    crop = atlas_img.crop((
        frame_meta["x"],
        frame_meta["y"],
        frame_meta["x"] + frame_meta["w"],
        frame_meta["y"] + frame_meta["h"],
    )).convert("RGBA")

    ax, ay = frame_meta["anchorX"], frame_meta["anchorY"]
    if abs(scale - 1.0) > 0.01:
        nw = max(1, int(crop.width * scale))
        nh = max(1, int(crop.height * scale))
        crop = crop.resize((nw, nh), Image.Resampling.BILINEAR)
        ax *= scale
        ay *= scale

    if tint_rgba is not None:
        crop = tint_image(crop, tint_rgba)
    elif alpha < 0.99:
        r, g, b, a = crop.split()
        a = a.point(lambda v: int(v * alpha))
        crop = Image.merge("RGBA", (r, g, b, a))

    px = int(round(FOOT_X + dx - ax))
    py = int(round(FOOT_Y + dy - ay))
    canvas.alpha_composite(crop, (px, py))


def draw_glow_line(draw, p1, p2, color, accent, width=6):
    draw.line([p1, p2], fill=(color[0], color[1], color[2], 140), width=width + 4)
    draw.line([p1, p2], fill=(accent[0], accent[1], accent[2], 235), width=width)
    draw.line([p1, p2], fill=(255, 255, 255, 240), width=max(1, width // 2))


def draw_crescent_slash(fx_layer, cx, cy, radius, start_deg, end_deg, color, accent, thickness=12):
    d = ImageDraw.Draw(fx_layer)
    bbox = [cx - radius, cy - radius * 0.72, cx + radius, cy + radius * 0.72]
    d.arc(bbox, start_deg, end_deg, fill=(color[0], color[1], color[2], 170), width=thickness + 6)
    d.arc(bbox, start_deg + 4, end_deg - 4, fill=(accent[0], accent[1], accent[2], 245), width=thickness)
    d.arc(bbox, start_deg + 10, end_deg - 10, fill=(255, 255, 255, 245), width=max(2, thickness // 3))


def draw_star_flare(d, cx, cy, r, color):
    pts = []
    for i in range(8):
        ang = i * math.pi / 4
        rad = r if i % 2 == 0 else r * 0.24
        pts.append((cx + math.cos(ang) * rad, cy + math.sin(ang) * rad))
    d.polygon(pts, fill=color)


def render_secret_frames(meta, atlas_img):
    fid = meta["id"]
    skill_name, style = SECRET_DATA.get(fid, ("Tuyệt Kỹ Bí Truyền", "slash"))
    c_main = hex_to_rgba(meta.get("color", "#38bdf8"), 255)
    c_acc = hex_to_rgba(meta.get("accent", "#fde047"), 255)
    anims = meta["animations"]
    rng = random.Random(hash(fid) & 0xFFFFFFFF)

    frames_out = []
    for i in range(FRAME_COUNT):
        p = i / (FRAME_COUNT - 1)
        canvas = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
        back_fx = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
        front_fx = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
        bd = ImageDraw.Draw(back_fx)
        fd = ImageDraw.Draw(front_fx)

        # Ground aura ring (present through whole secret art, swells dynamically)
        ring_r = 46 + math.sin(p * math.pi) * 58
        bd.ellipse(
            [FOOT_X - ring_r, FOOT_Y - ring_r * 0.34, FOOT_X + ring_r, FOOT_Y + ring_r * 0.34],
            fill=(c_main[0], c_main[1], c_main[2], int(38 + 45 * math.sin(p * math.pi))),
            outline=(c_acc[0], c_acc[1], c_acc[2], 210),
            width=3,
        )

        # Phase 1: 0..6 Charge / Ignition
        if i <= 6:
            ph = i / 6.0
            fmeta = pick_frame(anims, "idle" if i < 4 else "skill2", ph * 0.45)
            # Converging aura spikes & rising rings
            for k in range(5):
                ang = ph * 4.5 + k * (2 * math.pi / 5)
                dist = (1.0 - ph * 0.75) * 95
                px = FOOT_X + math.cos(ang) * dist
                py = FOOT_Y - 72 + math.sin(ang) * dist * 0.75
                draw_star_flare(bd, px, py, 10 + 6 * ph, (c_acc[0], c_acc[1], c_acc[2], 210))
            for rstep in range(2):
                ry = FOOT_Y - ((i * 22 + rstep * 48) % 130)
                rw = 55 - (FOOT_Y - ry) * 0.2
                bd.ellipse([FOOT_X - rw, ry - 8, FOOT_X + rw, ry + 8], outline=(c_acc[0], c_acc[1], c_acc[2], 185), width=2)
            # Glow silhouette behind fighter
            paste_sprite(back_fx, atlas_img, fmeta, dx=0, dy=0, tint_rgba=(c_acc[0], c_acc[1], c_acc[2], 125), scale=1.06)
            paste_sprite(canvas, atlas_img, fmeta, dx=0, dy=int(-4 * ph))

        # Phase 2: 7..13 Phantom Dash & Mirage Clones
        elif i <= 13:
            ph = (i - 7) / 6.0
            fmeta = pick_frame(anims, "run" if i < 10 else "melee", ph)
            lunge_x = int(ph * 26)
            # 3 trailing mirage clones
            for g in (3, 2, 1):
                ga = int(140 - g * 35)
                col = c_main if g % 2 == 0 else c_acc
                paste_sprite(back_fx, atlas_img, fmeta, dx=lunge_x - g * 24, dy=0, tint_rgba=(col[0], col[1], col[2], ga))
            # Kinetic speed lines
            for s in range(6):
                sy = FOOT_Y - 135 + s * 22 + (i % 2) * 5
                sx0 = 20 + ((i * 19 + s * 27) % 50)
                draw_glow_line(bd, (sx0, sy), (sx0 + 115, sy), c_main, c_acc, width=3)
            paste_sprite(canvas, atlas_img, fmeta, dx=lunge_x, dy=int(-6 * math.sin(ph * math.pi)))

        # Phase 3: 14..24 Character-Specific 11-Frame Signature Barrage
        elif i <= 24:
            ph = (i - 14) / 10.0
            seq_map = {
                "beam": ["attack", "attack", "skill2", "attack"],
                "gunfu": ["attack", "melee", "attack", "attack"],
                "slash": ["melee", "attack", "skill1", "skill2"],
                "stand": ["melee", "melee", "attack", "skill1"],
                "barrage": ["melee", "attack", "melee", "skill1"],
                "storm": ["skill1", "skill2", "attack", "skill2"],
                "slam": ["skill1", "skill2", "skill2", "attack"],
            }
            seq = seq_map.get(style, ["melee", "attack", "skill1", "skill2"])
            anim_key = seq[(i - 14) % len(seq)]
            fmeta = pick_frame(anims, anim_key, ((i - 14) * 0.27) % 1.0)
            bob_y = int(-16 * math.sin(ph * math.pi))
            jit_x = int(math.sin(i * 2.1) * 14) + 12

            # Glow silhouette pulse
            paste_sprite(back_fx, atlas_img, fmeta, dx=jit_x, dy=bob_y, tint_rgba=(c_acc[0], c_acc[1], c_acc[2], 145), scale=1.08)
            paste_sprite(canvas, atlas_img, fmeta, dx=jit_x, dy=bob_y)

            if style == "slash":
                ang = (i - 14) * 34
                draw_crescent_slash(front_fx, FOOT_X + 44, FOOT_Y - 76, 98, -75 + (ang % 60), 85 + (ang % 60), c_main, c_acc, 13)
                if i % 2 == 0:
                    draw_glow_line(fd, (FOOT_X - 10, FOOT_Y - 140), (FOOT_X + 165, FOOT_Y - 25), c_main, c_acc, 8)
                else:
                    draw_glow_line(fd, (FOOT_X - 10, FOOT_Y - 25), (FOOT_X + 165, FOOT_Y - 140), c_main, c_acc, 8)
                draw_star_flare(fd, FOOT_X + 110 + (i % 3) * 12, FOOT_Y - 82, 22, (255, 255, 255, 235))

            elif style == "beam":
                core_x, core_y = FOOT_X + 46, FOOT_Y - 78
                beam_len = int(45 + ph * 145)
                bh = int(16 + math.sin(ph * math.pi) * 28)
                fd.rounded_rectangle([core_x, core_y - bh, core_x + beam_len, core_y + bh], radius=bh, fill=(c_main[0], c_main[1], c_main[2], 180))
                fd.rounded_rectangle([core_x + 4, core_y - bh * 0.6, core_x + beam_len - 4, core_y + bh * 0.6], radius=max(2, int(bh * 0.6)), fill=(c_acc[0], c_acc[1], c_acc[2], 235))
                fd.rounded_rectangle([core_x + 8, core_y - bh * 0.28, core_x + beam_len - 8, core_y + bh * 0.28], radius=max(2, int(bh * 0.28)), fill=(255, 255, 255, 250))
                bd.ellipse([core_x - 24, core_y - 24, core_x + 24, core_y + 24], fill=(c_acc[0], c_acc[1], c_acc[2], 220))
                # Energy spiral rings around beam
                for rx in range(core_x + 25, core_x + beam_len, 38):
                    fd.ellipse([rx - 10, core_y - bh - 10, rx + 10, core_y + bh + 10], outline=(255, 255, 255, 210), width=3)

            elif style in ("stand", "barrage"):
                # Multi-fist / multi-kick phantom burst clones + impact stars
                for b in range(3):
                    ox = 35 + ((i * 29 + b * 41) % 85)
                    oy = -115 + ((i * 23 + b * 37) % 80)
                    col = c_acc if b % 2 == 0 else c_main
                    if b < 2:
                        paste_sprite(back_fx, atlas_img, pick_frame(anims, "melee", b * 0.5), dx=ox - 20, dy=bob_y - 4, tint_rgba=(col[0], col[1], col[2], 145))
                    fd.ellipse([FOOT_X + ox - 20, FOOT_Y + oy - 16, FOOT_X + ox + 20, FOOT_Y + oy + 16], outline=(col[0], col[1], col[2], 220), width=3)
                    draw_glow_line(fd, (FOOT_X + 20, FOOT_Y + oy), (FOOT_X + ox + 22, FOOT_Y + oy), col, (255, 255, 255, 240), 5)
                    draw_star_flare(fd, FOOT_X + ox + 16, FOOT_Y + oy, 16, (255, 255, 255, 235))

            elif style == "gunfu":
                gx, gy = FOOT_X + 46, FOOT_Y - 82
                # Crosshair reticle on right + blazing muzzle tracers
                tx, ty = FOOT_X + 135, FOOT_Y - 78 + int(math.sin(i * 1.9) * 18)
                fd.ellipse([tx - 24, ty - 24, tx + 24, ty + 24], outline=(c_acc[0], c_acc[1], c_acc[2], 230), width=3)
                fd.line([(tx - 30, ty), (tx + 30, ty)], fill=(255, 255, 255, 220), width=2)
                fd.line([(tx, ty - 30), (tx, ty + 30)], fill=(255, 255, 255, 220), width=2)
                draw_glow_line(fd, (gx, gy), (tx, ty), c_main, c_acc, 6)
                draw_star_flare(fd, gx, gy, 18, (255, 250, 200, 245))
                if i % 2 == 1:
                    fd.ellipse([tx - 32, ty - 32, tx + 32, ty + 32], fill=(c_main[0], c_main[1], c_main[2], 140), outline=(255, 255, 255, 230), width=3)

            elif style == "storm":
                # Dimensional / elemental vortex lattice & lightning bolts
                cx, cy = FOOT_X + 15, FOOT_Y - 75
                for a in range(4):
                    ang = ph * 6.28 + a * (math.pi / 2)
                    x1 = cx + math.cos(ang) * 115
                    y1 = cy + math.sin(ang) * 85
                    x2 = cx - math.cos(ang) * 115
                    y2 = cy - math.sin(ang) * 85
                    draw_glow_line(fd if a % 2 == 0 else bd, (x1, y1), (x2, y2), c_main, c_acc, 5)
                r_orb = 78 + int(math.sin(ph * math.pi) * 24)
                bd.ellipse([cx - r_orb, cy - r_orb * 0.72, cx + r_orb, cy + r_orb * 0.72], outline=(c_acc[0], c_acc[1], c_acc[2], 220), width=4)

            else:  # slam
                cx, cy = FOOT_X + 18, FOOT_Y - 12
                up_y = int(max(0, math.sin(ph * math.pi)) * 45)
                if i < 20:
                    draw_crescent_slash(front_fx, FOOT_X + 10, FOOT_Y - 70 - up_y, 85, -180, 180, c_main, c_acc, 10)
                else:
                    # Meteor impact shock pillar
                    pw = int(38 + (i - 20) * 12)
                    bd.ellipse([cx - pw * 1.4, cy - 26, cx + pw * 1.4, cy + 18], fill=(c_main[0], c_main[1], c_main[2], 130), outline=(c_acc[0], c_acc[1], c_acc[2], 240), width=4)
                    fd.rectangle([cx - pw * 0.45, cy - 190, cx + pw * 0.45, cy], fill=(c_acc[0], c_acc[1], c_acc[2], 125))
                    fd.rectangle([cx - pw * 0.2, cy - 190, cx + pw * 0.2, cy], fill=(255, 255, 255, 190))

        # Phase 4: 25..31 Finisher Explosion & Victory Pose
        else:
            ph = (i - 25) / 6.0
            fmeta = pick_frame(anims, "skill2" if i < 28 else "victory", ph)
            fade = max(0.0, 1.0 - ph)
            # Giant dissipating shockwave ring + embers
            sr = 65 + ph * 98
            bd.ellipse(
                [FOOT_X - sr, FOOT_Y - 70 - sr * 0.72, FOOT_X + sr, FOOT_Y - 70 + sr * 0.72],
                outline=(c_acc[0], c_acc[1], c_acc[2], int(235 * fade)),
                width=max(2, int(8 * fade)),
            )
            for e in range(10):
                ang = e * (2 * math.pi / 10) + ph * 1.2
                dist = 35 + ph * 105
                ex = FOOT_X + math.cos(ang) * dist
                ey = FOOT_Y - 72 + math.sin(ang) * dist * 0.75 - ph * 20
                draw_star_flare(fd, ex, ey, max(3, 13 * fade), (c_acc[0], c_acc[1], c_acc[2], int(240 * fade)))
            paste_sprite(back_fx, atlas_img, fmeta, dx=0, dy=0, tint_rgba=(c_acc[0], c_acc[1], c_acc[2], int(140 * fade)), scale=1.06)
            paste_sprite(canvas, atlas_img, fmeta, dx=0, dy=0)

        # Soft blur on back_fx for cinematic energy bloom
        back_bloom = back_fx.filter(ImageFilter.GaussianBlur(radius=2.5))
        comp = Image.alpha_composite(back_bloom, back_fx)
        comp = Image.alpha_composite(comp, canvas)
        comp = Image.alpha_composite(comp, front_fx)
        frames_out.append(comp)

    # Tight crop and shelf-pack into 8x4 (or shelf layout)
    cropped = []
    for fr in frames_out:
        bbox = fr.getbbox()
        if not bbox:
            bbox = (FOOT_X - 10, FOOT_Y - 20, FOOT_X + 10, FOOT_Y)
        x0, y0, x1, y1 = bbox
        sub = fr.crop((x0, y0, x1, y1))
        cropped.append({
            "img": sub,
            "w": sub.width,
            "h": sub.height,
            "anchorX": round(FOOT_X - x0, 1),
            "anchorY": round(FOOT_Y - y0, 1),
        })

    cols = 8
    pad = 4
    rows = (len(cropped) + cols - 1) // cols
    col_widths = [0] * cols
    row_heights = [0] * rows
    for idx, c in enumerate(cropped):
        col_widths[idx % cols] = max(col_widths[idx % cols], c["w"])
        row_heights[idx // cols] = max(row_heights[idx // cols], c["h"])

    atlas_w = sum(col_widths) + pad * (cols + 1)
    atlas_h = sum(row_heights) + pad * (rows + 1)
    atlas = Image.new("RGBA", (atlas_w, atlas_h), (0, 0, 0, 0))

    col_x = []
    cx = pad
    for w in col_widths:
        col_x.append(cx)
        cx += w + pad

    row_y = []
    cy = pad
    for h in row_heights:
        row_y.append(cy)
        cy += h + pad

    frame_rects = []
    for idx, c in enumerate(cropped):
        col = idx % cols
        row = idx // cols
        px = col_x[col]
        py = row_y[row] + (row_heights[row] - c["h"])  # align bottom
        atlas.paste(c["img"], (px, py), c["img"])
        frame_rects.append({
            "x": px,
            "y": py,
            "w": c["w"],
            "h": c["h"],
            "anchorX": c["anchorX"],
            "anchorY": c["anchorY"],
        })

    out_name = f"ult_{fid}.png"
    out_path = os.path.join(FIGHTERS_DIR, out_name)
    atlas_q = atlas.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
    atlas_q.save(out_path, "PNG", optimize=True)
    return {
        "secretAtlas": f"assets/fighters/{out_name}",
        "secretSkill": skill_name,
        "secretStyle": style,
        "frames": frame_rects,
        "bytes": os.path.getsize(out_path),
    }


def process_fighter(meta):
    atlas_rel = meta["atlas"].replace("assets/fighters/", "")
    atlas_img = Image.open(os.path.join(FIGHTERS_DIR, atlas_rel)).convert("RGBA")
    info = render_secret_frames(meta, atlas_img)
    meta["secretAtlas"] = info["secretAtlas"]
    meta["secretStyle"] = info["secretStyle"]
    meta.setdefault("skills", {})["secret"] = info["secretSkill"]
    meta["animations"]["secret"] = info["frames"]
    print(f"Generated {info['secretAtlas']} ({len(info['frames'])} frames, {info['bytes'] // 1024} KB) -> {info['secretSkill']}")


def main():
    import sys
    only_ids = set(sys.argv[1:])
    with open(ROSTER_PATH, "r", encoding="utf-8") as f:
        roster = json.load(f)
    for fighter in roster:
        if not only_ids or fighter["id"] in only_ids:
            process_fighter(fighter)
    with open(ROSTER_PATH, "w", encoding="utf-8") as f:
        json.dump(roster, f, ensure_ascii=False, indent=2)

    if os.path.exists(BOSS_PATH) and (not only_ids or "boss_mahoraga" in only_ids):
        with open(BOSS_PATH, "r", encoding="utf-8") as f:
            boss = json.load(f)
        process_fighter(boss)
        with open(BOSS_PATH, "w", encoding="utf-8") as f:
            json.dump(boss, f, ensure_ascii=False, indent=2)

    print("Done generating all 32-frame Secret Skill sprites!")


if __name__ == "__main__":
    main()
