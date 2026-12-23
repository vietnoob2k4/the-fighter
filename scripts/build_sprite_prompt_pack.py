#!/usr/bin/env python3
"""
Generates a complete Sprite & Ulti Prompt Pack + Checklist for all characters:
- Completed fighters (#01..#50 + Boss Mahoraga)
- All pending characters since image quota ran out (#51..#84) + all unique entries
  from `https taimanin fandom.txt` (#85..#235)
Packages everything into `releases/sprite_prompt_pack.zip`.
"""

import csv
import json
import os
import re
import urllib.parse
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROSTER_PATH = os.path.join(ROOT, "public", "assets", "fighters", "roster.json")
BOSS_PATH = os.path.join(ROOT, "public", "assets", "fighters", "boss.json")
BACKLOG_PATH = os.path.join(ROOT, "scripts", "fgo_pending_backlog.json")
TAIMANIN_TXT = os.path.join(ROOT, "https taimanin fandom.txt")

PACK_DIR = os.path.join(ROOT, "releases", "sprite_prompt_pack")
PROMPTS_DIR = os.path.join(PACK_DIR, "prompts_by_character")
ZIP_PATH = os.path.join(ROOT, "releases", "sprite_prompt_pack.zip")

FGO_WIKI_OVERRIDES = {
    "Okita Sōji": "https://fategrandorder.fandom.com/wiki/Okita_S%C5%8Dji",
    "Miyamoto Musashi": "https://fategrandorder.fandom.com/wiki/Miyamoto_Musashi",
    "Barghest": "https://fategrandorder.fandom.com/wiki/Barghest",
    "Senji Muramasa": "https://fategrandorder.fandom.com/wiki/Senji_Muramasa",
    "Scáthach": "https://fategrandorder.fandom.com/wiki/Sc%C3%A1thach",
    "Caenis": "https://fategrandorder.fandom.com/wiki/Caenis",
    "Medusa": "https://fategrandorder.fandom.com/wiki/Medusa",
    "Boudica": "https://fategrandorder.fandom.com/wiki/Boudica",
    "Tamamo-no-Mae": "https://fategrandorder.fandom.com/wiki/Tamamo_no_Mae",
    "Nitocris": "https://fategrandorder.fandom.com/wiki/Nitocris",
    "Leonardo Da Vinci": "https://fategrandorder.fandom.com/wiki/Leonardo_Da_Vinci",
    "Jack the Ripper": "https://fategrandorder.fandom.com/wiki/Jack_the_Ripper",
    "Carmilla": "https://fategrandorder.fandom.com/wiki/Carmilla",
    "Hassan of the Hundred Faces": "https://fategrandorder.fandom.com/wiki/Hassan_of_the_Hundred_Faces",
    "Katō Danzō": "https://fategrandorder.fandom.com/wiki/Kat%C5%8D_Danz%C5%8D",
    "Koyanskaya of Light": "https://fategrandorder.fandom.com/wiki/Koyanskaya_of_Light",
    "Lancelot (Berserker)": "https://fategrandorder.fandom.com/wiki/Lancelot",
    "Nightingale": "https://fategrandorder.fandom.com/wiki/Nightingale",
    "Minamoto no Raikō": "https://fategrandorder.fandom.com/wiki/Minamoto_no_Raik%C5%8D",
    "Penthesilea": "https://fategrandorder.fandom.com/wiki/Penthesilea",
    "Atalanta (Alter)": "https://fategrandorder.fandom.com/wiki/Atalanta_(Alter)",
    "Jeanne d'Arc (Berserker Alter)": "https://fategrandorder.fandom.com/wiki/Jeanne_d%27Arc_(Berserker_Alter)",
    "Miyamoto Musashi (Berserker)": "https://fategrandorder.fandom.com/wiki/Miyamoto_Musashi_(Berserker)",
    "Ibuki Dōji (Berserker)": "https://fategrandorder.fandom.com/wiki/Ibuki_D%C5%8Dji_(Berserker)",
    "Quetzalcoatl (Samba/Santa)": "https://fategrandorder.fandom.com/wiki/Quetzalcoatl_(Samba/Santa)",
    "Jeanne d'Arc": "https://fategrandorder.fandom.com/wiki/Jeanne_d%27Arc",
    "Jeanne d'Arc (Alter)": "https://fategrandorder.fandom.com/wiki/Jeanne_d%27Arc_(Alter)",
    "Gorgon": "https://fategrandorder.fandom.com/wiki/Gorgon",
    "Ada (Taimanin)": "https://taimanin.fandom.com/wiki/Ada",
    "ACO": "https://taimanin.fandom.com/wiki/ACO",
    "Adelheid": "https://taimanin.fandom.com/wiki/Adelheid",
    "Aina Winchester": "https://taimanin.fandom.com/wiki/Aina_Winchester",
    "Aisawa Ao": "https://taimanin.fandom.com/wiki/Aisawa_Ao",
    "Aishu Hebiko": "https://taimanin.fandom.com/wiki/Aishu_Hebiko",
}

STYLE_HINTS = {
    "slash": ("sword/blade or kunai slashes", "crescent blade arcs, rapid multi-angle sword/dagger slashes, and glowing slash waves"),
    "beam": ("ranged energy/magic/light blasts", "concentrated energy sphere charge expanding into a massive horizontal beam blast with spiral rings"),
    "barrage": ("high-speed martial punches, kicks, or multi-strike flurries", "afterimage flurry punches/kicks, shockwave rings, and explosive impact stars"),
    "gunfu": ("firearms, heavy rifles, mecha weapons, or tactical gadgets", "muzzle flashes, laser targeting streaks, twin bullet tracers, and explosive detonations"),
    "storm": ("elemental/demonic/holy magic, lightning, ice, or domain vortexes", "swirling elemental/magic sigil circles, lightning bolts, and expanding storm vortexes"),
    "slam": ("heavy melee strikes, spears/axes/hammers, or aerial plunge slams", "airborne spin ascent, blazing meteor plunge, and ground-shattering impact pillars"),
}


def guess_taimanin_style(name: str):
    n = name.lower()
    if any(k in n for k in ("asagi", "sakura", "rinko", "asuka", "ingrid", "oboro", "kagero", "murakumo", "yukimura", "saeko", "tokiko", "saika", "aki", "amane", "yukikaze", "rin")):
        if any(k in n for k in ("yukikaze", "rin")):
            return ("Tốc Độ / Lôi Điện", "#38bdf8", "#fde047", "storm")
        return ("Nhẫn Giả / Kiếm Khí", "#a855f7", "#38bdf8", "slash")
    if any(k in n for k in ("shiranui", "kirara", "astaroth", "belzebuth", "lapis", "bathory", "eliza", "alice", "lune", "for", "wiz", "lil")):
        return ("Pháp Sư / Ma Giới", "#ec4899", "#c084fc", "storm")
    if any(k in n for k in ("emily", "maika", "cannon", "canon", "laura", "monica", "claire", "mech", "simmons", "clone")):
        return ("Xạ Thủ / Công Nghệ", "#06b6d4", "#f97316", "gunfu")
    if any(k in n for k in ("murasaki", "beowulf", "suou", "fuuka", "saki", "karen", "nagi", "shizuru")):
        return ("Đấu Sĩ / Cận Chiến", "#ef4444", "#fb923c", "slam")
    return ("Nhẫn Giả Taimanin", "#8b5cf6", "#67e8f9", "slash")


def safe_slug(name: str) -> str:
    s = re.sub(r"[^a-zA-Z0-9]+", "_", name).strip("_")
    return s[:48] or "fighter"


def build_prompts(entry: dict) -> tuple[str, str]:
    name = entry["name"]
    universe = entry["universe"]
    wiki = entry["wiki"]
    role = entry["archetype"]
    color = entry["color"]
    accent = entry["accent"]
    style = entry["secretStyle"]
    skill_name = entry["secret"]
    weapon_hint, ult_vfx = STYLE_HINTS.get(style, STYLE_HINTS["slash"])

    base_prompt = f"""Generate a clean 16:9 widescreen 2D fighting game character sprite sheet on a PURE SOLID WHITE (#FFFFFF) background with ZERO text, ZERO labels, ZERO grid lines, and ZERO borders.
Character: {name} ({universe}) — Reference appearance, outfit, hair, and signature weapons strictly from: {wiki}
Combat Role: {role} | Signature Theme Colors: {color} & {accent}.
Art Style: Crisp high-detail 2D anime cel-shaded fighting game sprites with clean dark outlines, vibrant {color}/{accent} combat effects, EVERY sprite facing RIGHT and clearly separated from neighbors.
Layout: 7 neatly spaced horizontal rows stacked vertically from top to bottom (8 distinct animation frames per row = 56 frames total, evenly spaced left-to-right, no overlap between rows or frames):
Row 1 (top): 8-frame idle breathing combat stance holding signature weapon/pose.
Row 2: 8-frame fast forward dash/run cycle.
Row 3: 8-frame melee close-quarters combo using {weapon_hint}.
Row 4: 8-frame ranged/signature energy attack firing {color}/{accent} shockwaves or projectiles forward.
Row 5: 8-frame spinning whirlwind vortex special attack.
Row 6: 8-frame leaping heavy overhead ground slam crashing down with {accent} shockwave impact.
Row 7 (bottom): 8-frame confident victory stance & weapon flourish.
Export Filename: {entry['id']}_base.png"""

    ulti_prompt = f"""Generate a high-frame-count 16:9 widescreen 2D fighting game ULTIMATE / SECRET COMBO SKILL sprite sheet on a PURE SOLID WHITE (#FFFFFF) background with ZERO text, ZERO labels, ZERO grid lines, and ZERO borders.
Character: {name} ({universe}) — Must match the exact same character design, outfit, and proportions from: {wiki}
Ultimate Skill Name: "{skill_name}" | Theme Colors: {color} & {accent}.
Art Style: Crisp high-detail 2D anime cel-shaded sprites with dramatic glowing {color}/{accent} aura bloom, dynamic speed trails, EVERY sprite facing RIGHT and clearly separated from neighbors.
Layout (AS MANY FRAMES AS POSSIBLE — 32 DISTINCT FRAMES): 4 neatly spaced horizontal rows × 8 frames per row = 32 sequential animation frames (evenly spaced, no overlap):
Row 1 (Frames 1–8 — Power Ignition & Dash): Character drops into charge stance (1–3), ignites radiant {color}/{accent} ground sigil & rising energy aura (4–6), launches into phantom afterimage speed dash with ghost trails (7–8).
Row 2 (Frames 9–16 — Combo Initiation): High-speed blitz strikes, multi-clone/afterimage rush, escalating {ult_vfx} building intensity (9–16).
Row 3 (Frames 17–24 — Ultimate Climax Barrage): Peak full-power unleashing of "{skill_name}" featuring {ult_vfx} at maximum scale and bright white-core energy highlights (17–24).
Row 4 (Frames 25–32 — Finisher Detonation & Pose): Final devastating impact burst, dissipating {accent} shockwave rings & glowing embers (25–28), smoothly settling into a dramatic heroic finishing pose (29–32).
Export Filename: {entry['id']}_ulti.png"""

    return base_prompt, ulti_prompt


def main():
    os.makedirs(PROMPTS_DIR, exist_ok=True)

    with open(ROSTER_PATH, "r", encoding="utf-8") as f:
        roster = json.load(f)
    with open(BOSS_PATH, "r", encoding="utf-8") as f:
        boss = json.load(f)
    with open(BACKLOG_PATH, "r", encoding="utf-8") as f:
        backlog = json.load(f)["pending"]

    pending = []
    seen_urls = set()

    for b in backlog:
        wiki = FGO_WIKI_OVERRIDES.get(b["name"], "")
        if wiki:
            seen_urls.add(wiki.lower())
        univ = "Taimanin" if b["class"] == "Taimanin" else f"Fate/Grand Order ({b['class']})"
        pending.append({
            "id": str(b["id"]).zfill(3),
            "name": b["name"],
            "universe": univ,
            "wiki": wiki,
            "archetype": b["archetype"],
            "color": b["color"],
            "accent": b["accent"],
            "secret": b["secret"],
            "secretStyle": b["secretStyle"],
        })

    # Parse `https taimanin fandom.txt`
    next_id = max(int(p["id"]) for p in pending) + 1
    with open(TAIMANIN_TXT, "r", encoding="utf-8") as f:
        for raw_line in f:
            line = raw_line.strip()
            if not line:
                continue
            if not line.startswith("http://") and not line.startswith("https://"):
                line = "https://" + line
            if line.lower() in seen_urls:
                continue
            seen_urls.add(line.lower())

            slug = line.rstrip("/").split("/")[-1]
            name = urllib.parse.unquote(slug).replace("_", " ")
            arch, col, acc, style = guess_taimanin_style(name)
            pending.append({
                "id": str(next_id).zfill(3),
                "name": name,
                "universe": "Taimanin",
                "wiki": line,
                "archetype": arch,
                "color": col,
                "accent": acc,
                "secret": f"Đối Ma Bí Truyền: {name} Tuyệt Kỹ",
                "secretStyle": style,
            })
            next_id += 1

    # 1. Write CHECKLIST.md & checklist.csv
    checklist_md = [
        "# 📋 CHECKLIST NHÂN VẬT & HƯỚNG DẪN TẠO SPRITE — MULTIVERSE BRAWL",
        "",
        f"- **Đã hoàn thành & có sẵn trong game:** `{len(roster)} nhân vật + 1 Boss = {len(roster) + 1}` ✅",
        f"- **Đang chờ tạo sprite (sau khi hết quota + file danh sách Taimanin):** `{len(pending)}` nhân vật ⬜",
        "",
        "---",
        "",
        "## PHẦN 1: ĐÃ TẠO XONG TRONG GAME (✅)",
        "",
        "| ID | Nhân Vật | Hệ | Sprite Cơ Bản | Sprite Skill Tổ Hợp (32F) | Trạng Thái |",
        "|---|---|---|---|---|---|",
    ]
    for f in roster:
        checklist_md.append(
            f"| #{f['id']} | {f['name']} | {f['archetype']} | `{f['atlas']}` | `{f.get('secretAtlas', '')}` | ✅ Đã tạo |"
        )
    checklist_md.append(
        f"| {boss['id']} | {boss['name']} (BOSS) | {boss['archetype']} | `{boss['atlas']}` | `{boss.get('secretAtlas', '')}` | ✅ Đã tạo |"
    )

    checklist_md.extend([
        "",
        "---",
        "",
        "## PHẦN 2: DANH SÁCH CẦN TẠO SPRITE (⬜)",
        "",
        "Mỗi nhân vật cần **2 ảnh** (mở file tương ứng trong thư mục `prompts_by_character/` để lấy prompt chi tiết):",
        "1. `<ID>_base.png` — Sprite nhân vật 7 hàng × 8 cột (56 khung hình)",
        "2. `<ID>_ulti.png` — Sprite Skill Tổ Hợp (Ulti) 4 hàng × 8 cột (32 khung hình)",
        "",
        "| Checkbox | ID | Nhân Vật | Vũ Trụ / Class | File Prompt | Link Tham Khảo |",
        "|---|---|---|---|---|---|",
    ])

    csv_rows = [["status", "id", "name", "universe", "wiki_url", "base_file", "ulti_file", "prompt_file"]]
    for f in roster:
        csv_rows.append(["DONE", f["id"], f["name"], f["archetype"], "", f["atlas"], f.get("secretAtlas", ""), ""])
    csv_rows.append(["DONE", boss["id"], boss["name"], boss["archetype"], "", boss["atlas"], boss.get("secretAtlas", ""), ""])

    all_prompts_md = [
        "# 🎨 TỔNG HỢP PROMPT TẠO SPRITE NHÂN VẬT & SKILL ULTI (185 NHÂN VẬT CHỜ)",
        "",
        "Mỗi nhân vật bên dưới có đủ **2 prompt**:",
        "- **PROMPT 1**: Sprite nhân vật cơ bản (7×8 = 56 khung hình)",
        "- **PROMPT 2**: Sprite Skill Tổ Hợp / Ulti (4×8 = 32 khung hình, càng nhiều khung hình càng mượt)",
        "",
        "---",
        "",
    ]

    for p in pending:
        slug = safe_slug(p["name"])
        pfile = f"{p['id']}_{slug}.txt"
        base_p, ulti_p = build_prompts(p)

        checklist_md.append(
            f"| [ ] | #{p['id']} | {p['name']} | {p['universe']} | `prompts_by_character/{pfile}` | {p['wiki']} |"
        )
        csv_rows.append([
            "PENDING",
            p["id"],
            p["name"],
            p["universe"],
            p["wiki"],
            f"{p['id']}_base.png",
            f"{p['id']}_ulti.png",
            f"prompts_by_character/{pfile}",
        ])

        txt_content = "\n".join([
            f"=== #{p['id']} — {p['name']} ({p['universe']}) ===",
            f"Wiki Reference: {p['wiki']}",
            f"Role: {p['archetype']} | Colors: {p['color']}, {p['accent']}",
            "",
            "--- [PROMPT 1: BASE CHARACTER SPRITE SHEET (7x8 = 56 FRAMES)] ---",
            base_p,
            "",
            "--- [PROMPT 2: ULTIMATE / COMBO SKILL SPRITE SHEET (4x8 = 32 FRAMES)] ---",
            ulti_p,
            "",
        ])
        with open(os.path.join(PROMPTS_DIR, pfile), "w", encoding="utf-8") as pf:
            pf.write(txt_content)

        all_prompts_md.extend([
            f"## #{p['id']} — {p['name']} ({p['universe']})",
            f"- **Wiki:** {p['wiki']}",
            f"- **File riêng:** `prompts_by_character/{pfile}`",
            "",
            "### Prompt 1 — Base Sprite (7×8 = 56 frames)",
            "```text",
            base_p,
            "```",
            "",
            "### Prompt 2 — Ulti / Combo Skill Sprite (4×8 = 32 frames)",
            "```text",
            ulti_p,
            "```",
            "",
            "---",
            "",
        ])

    with open(os.path.join(PACK_DIR, "CHECKLIST.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(checklist_md))

    with open(os.path.join(PACK_DIR, "checklist.csv"), "w", encoding="utf-8", newline="") as f:
        csv.writer(f).writerows(csv_rows)

    with open(os.path.join(PACK_DIR, "ALL_PROMPTS.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(all_prompts_md))

    guide_md = """# 📖 HƯỚNG DẪN TẠO SPRITE NHÂN VẬT & SPRITE SKILL ULTI CHO GAME

## 1. Quy chuẩn kỹ thuật bắt buộc (để game tự động cắt & chạy mượt)
1. **Tỷ lệ ảnh**: Widescreen `16:9` (khuyên dùng `2688×1512` hoặc `1344×756` trở lên).
2. **Nền ảnh**: **Nền trắng tinh `#FFFFFF` đồng nhất** (hoặc PNG nền trong suốt).
3. **Tuyệt đối KHÔNG vẽ**: chữ chú thích, số thứ tự khung, đường kẻ lưới (grid lines), khung viền ô vuông.
4. **Hướng nhân vật**: Toàn bộ khung hình nhân vật đều **quay mặt sang PHẢI (facing RIGHT)**, căn giữa đều từng ô, không để khung này đè lên khung khác.

---

## 2. Cấu trúc 2 file ảnh cho mỗi nhân vật

### A. File Sprite Nhân Vật Cơ Bản (`<ID>_base.png`) — 7 hàng × 8 cột (56 khung hình)
- **Hàng 1 (Idle)**: 8 khung đứng thở tư thế chiến đấu.
- **Hàng 2 (Run)**: 8 khung chạy/lướt nhanh về phía trước.
- **Hàng 3 (Melee)**: 8 khung đánh cận chiến liên hoàn.
- **Hàng 4 (Attack)**: 8 khung tung đòn chưởng / bắn / kiếm khí về bên phải.
- **Hàng 5 (Skill 1)**: 8 khung tuyệt kỹ xoay tròn / lốc xoáy xung quanh thân.
- **Hàng 6 (Skill 2)**: 8 khung nhảy lên đập chấn địa / trảm mạnh xuống đất.
- **Hàng 7 (Victory)**: 8 khung ăn mừng chiến thắng.

### B. File Sprite Skill Tổ Hợp / Ulti (`<ID>_ulti.png`) — 4 hàng × 8 cột (32 khung hình)
- Cần **càng nhiều khung hình càng mượt (tối thiểu 24–32 khung hình)**:
  - **Hàng 1 (Frame 1–8)**: Tụ lực, bùng hào quang, lướt ảnh ảo (afterimage).
  - **Hàng 2 (Frame 9–16)**: Lao vào liên kích tốc độ cao, tăng dần hiệu ứng chiêu.
  - **Hàng 3 (Frame 17–24)**: Đỉnh cao tuyệt kỹ (chưởng năng lượng cực đại / bão kiếm / sấm sét / mưa đạn).
  - **Hàng 4 (Frame 25–32)**: Bùng nổ kết liễu, sóng xung kích tan dần và thu chiêu về dáng đứng anh hùng.

---

## 3. Cách gửi lại để nạp vào game
- Sau khi tạo xong, đặt tên đúng `<ID>_base.png` và `<ID>_ulti.png` (theo `CHECKLIST.md`) và gửi lại vào thư mục `raw/sprite/` của dự án, hệ thống sẽ tự tách nền, cắt khung hình và thêm toàn bộ vào game!
"""
    with open(os.path.join(PACK_DIR, "README_HUONG_DAN_TAO_SPRITE.md"), "w", encoding="utf-8") as f:
        f.write(guide_md)

    ai_instructions_md = """# 🤖 HƯỚNG DẪN GIAO VIỆC CHO AI KHÁC (AI AGENT HANDOFF GUIDE)

Hãy copy nguyên đoạn **PROMPT GIAO VIỆC** dưới đây (hoặc gửi kèm file ZIP này) cho một AI Agent khác có quyền tạo ảnh / xử lý file để nó hiểu toàn bộ bối cảnh và làm tiếp thay cho mình:

---

## 📌 PROMPT COPY-PASTE GỬI CHO CON AI KHÁC

> Tôi đang phát triển game đối kháng 2D Top-Down **Multiverse Brawl** (`the-fighter`). Hiện tại trong game đã có sẵn 50 nhân vật + 1 Boss (`#01`–`#50`), nhưng vẫn còn **185 nhân vật** (từ Fate/Grand Order và Taimanin) chưa có sprite vì lượt tạo ảnh trước bị hết quota.
>
> Trong gói file này có:
> - `CHECKLIST.md` và `checklist.csv`: ghi rõ nhân vật nào **đã tạo xong (`DONE` / `✅`)** và nhân vật nào **đang chờ (`PENDING` / `[ ]`)**.
> - `prompts_by_character/<ID>_<Ten>.txt`: prompt chi tiết cho từng nhân vật (kèm link Wiki Fandom để bạn tra cứu đúng ngoại hình, trang phục, vũ khí và chiêu thức).
> - `ALL_PROMPTS.md`: bản gộp toàn bộ 185 nhân vật.
>
> **Nhiệm vụ của bạn:**
> 1. Đọc `CHECKLIST.md` để xác định các nhân vật còn đánh dấu `[ ]` (chưa tạo).
> 2. Làm lần lượt từng nhóm nhỏ (2–4 nhân vật mỗi lượt để tránh quá tải). Với mỗi nhân vật, hãy xem link Wiki Fandom và prompt trong `prompts_by_character/<ID>_<Ten>.txt`, rồi tạo giúp tôi **2 tấm sprite sheet** (tỷ lệ 16:9, nền trắng tinh `#FFFFFF` hoặc nền trong suốt, **tuyệt đối không có chữ, không số, không kẻ ô, không viền**, nhân vật luôn **quay mặt sang phải**):
>    - **Tấm 1 (`<ID>_base.png`)**: Gồm **7 hàng × 8 cột = 56 khung hình** theo đúng thứ tự từ trên xuống dưới:
>      - Hàng 1: Đứng thở tư thế chiến đấu (Idle)
>      - Hàng 2: Chạy / lướt nhanh về bên phải (Run)
>      - Hàng 3: Combo đánh cận chiến (Melee)
>      - Hàng 4: Tung chiêu đánh xa / chưởng năng lượng (Attack)
>      - Hàng 5: Tuyệt kỹ xoay vòng quanh thân (Skill 1)
>      - Hàng 6: Nhảy lên đập chấn địa xuống đất (Skill 2)
>      - Hàng 7: Dáng ăn mừng chiến thắng (Victory)
>    - **Tấm 2 (`<ID>_ulti.png`)**: Là sprite dành riêng cho **Skill Tổ Hợp / Ulti** của nhân vật đó. Hãy vẽ **càng nhiều khung hình càng tốt (chuẩn `4 hàng × 8 cột = 32 khung hình`)** thể hiện liền mạch 4 giai đoạn: tụ lực & bùng hào quang (`1–8`) → lướt ảnh ảo tấn công (`9–16`) → tung tuyệt chiêu tối thượng đặc trưng của nhân vật (`17–24`) → bùng nổ kết liễu & thu chiêu (`25–32`).
> 3. Nếu bạn có quyền truy cập vào mã nguồn game, hãy tách nền trắng bằng flood-fill từ viền (để không làm thủng quần áo màu trắng của nhân vật), cắt từng khung hình và đóng gói thành:
>    - `public/assets/fighters/<ID>.png` (atlas cơ bản 7 hành động)
>    - `public/assets/fighters/ult_<ID>.png` (atlas 32 khung hình cho `animations.secret`)
>    - Cập nhật `public/assets/fighters/roster.json` (theo đúng cấu trúc bên dưới) và đánh dấu `[x]` vào `CHECKLIST.md`.
> 4. Nếu bạn không có quyền truy cập mã nguồn, chỉ cần xuất đúng tên file `<ID>_base.png` và `<ID>_ulti.png` cho từng nhân vật để tôi đưa lại vào dự án.

---

## 🔧 Cấu trúc dữ liệu `roster.json` (nếu AI đó tự tích hợp vào code)

Mỗi nhân vật trong `public/assets/fighters/roster.json` có định dạng:

```json
{
  "id": "51",
  "name": "Okita Sōji",
  "title": "Shinsengumi 1st Captain",
  "color": "#2dd4bf",
  "accent": "#f9a8d4",
  "archetype": "Tốc Độ",
  "hp": 1000,
  "speed": 420,
  "power": 1.12,
  "ranged": false,
  "atlas": "assets/fighters/51.png",
  "secretAtlas": "assets/fighters/ult_51.png",
  "secretStyle": "slash",
  "skills": {
    "melee": "Tam Đoạn Kiếm",
    "attack": "Khí Kiếm Tân Tuyển Tổ",
    "skill1": "Anh Hoa Toàn Phong",
    "skill2": "Thiên Giáng Nhất Kích",
    "secret": "Vô Minh Tam Đoạn Đột (Mumyou Sandan-zuki)"
  },
  "animations": {
    "idle": [{ "x": 4, "y": 4, "w": 130, "h": 210, "anchorX": 65.0, "anchorY": 210.0 }],
    "run": ["..."],
    "melee": ["..."],
    "attack": ["..."],
    "skill1": ["..."],
    "skill2": ["..."],
    "victory": ["..."],
    "secret": ["... 32 frames ..."]
  }
}
```

### Lưu ý kỹ thuật quan trọng cho AI xử lý ảnh
- `anchorX` là trọng tâm theo chiều ngang ở 35% phần chân dưới nhân vật, `anchorY` bằng đúng `h` (chạm đáy khung hình) để nhân vật đứng vững không bị giật/lệch chân khi chuyển animation.
- Không dùng global color-key để xóa nền trắng vì sẽ làm thủng áo trắng/tóc trắng của nhân vật; hãy dùng **BFS flood-fill từ 4 cạnh viền ảnh** với ngưỡng gần trắng (`R,G,B > 232`).
- Sau khi cập nhật `roster.json`, chạy `npm run check` và `npm run cap:sync` (nếu build Android) để xác nhận không có lỗi.
"""
    with open(os.path.join(PACK_DIR, "AI_INSTRUCTIONS.md"), "w", encoding="utf-8") as f:
        f.write(ai_instructions_md)

    # Zip everything cleanly
    with zipfile.ZipFile(ZIP_PATH, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for root_dir, _, files in os.walk(PACK_DIR):
            for fname in sorted(files):
                full_path = os.path.join(root_dir, fname)
                arc_name = os.path.relpath(full_path, PACK_DIR)
                zf.write(full_path, arc_name)

    zip_kb = os.path.getsize(ZIP_PATH) // 1024
    print(f"Created {ZIP_PATH} ({zip_kb} KB)")
    print(f"Completed in checklist: {len(roster)} + 1 Boss = {len(roster) + 1}")
    print(f"Pending prompts generated: {len(pending)} (IDs {pending[0]['id']}..{pending[-1]['id']})")


if __name__ == "__main__":
    main()
