#!/usr/bin/env python3
"""Extract and pack clean, baseline-aligned sprite atlases from the 14 raw sprite sheets."""

import json
import os
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SPRITE_DIR = os.path.join(ROOT, "raw", "sprite")
OUT_DIR = os.path.join(ROOT, "public", "assets", "fighters")

# 7 horizontal bands (y0, y1) matching the 7 animation rows in the 2688x1512 sheets
Y_BANDS = [
    ("idle", 0, 255),
    ("run", 255, 453),
    ("melee", 453, 655),
    ("attack", 655, 863),
    ("skill1", 863, 1072),
    ("skill2", 1072, 1284),
    ("victory", 1284, 1512),
]

FIGHTER_META = {
    "01": {
        "name": "Hắc Kiếm Sĩ",
        "title": "Shadow Monarch",
        "color": "#a855f7",
        "accent": "#e879f9",
        "archetype": "Sát Thủ",
        "hp": 1000,
        "speed": 390,
        "power": 1.05,
        "skills": {
            "melee": "Liên Hoàn Cước",
            "attack": "Trảm Cấm Kiếm",
            "skill1": "Vòng Xoáy Hắc Kiếm",
            "skill2": "Địa Chấn Cấm Kiếm",
        },
    },
    "02": {
        "name": "Chiến Binh Sparta",
        "title": "Crimson Phalanx",
        "color": "#ef4444",
        "accent": "#fbbf24",
        "archetype": "Đấu Sĩ",
        "hp": 1180,
        "speed": 330,
        "power": 1.08,
        "skills": {
            "melee": "Đập Khiên",
            "attack": "Đâm Giáo Liên Hoàn",
            "skill1": "Vòng Xoáy Trường Giáo",
            "skill2": "Địa Chấn Khiên Giáo",
        },
    },
    "03": {
        "name": "Pháp Sư Ma Thuật",
        "title": "Arcane Archmage",
        "color": "#6366f1",
        "accent": "#38bdf8",
        "archetype": "Pháp Sư",
        "hp": 940,
        "speed": 345,
        "power": 1.12,
        "ranged": True,
        "skills": {
            "melee": "Đập Trượng",
            "attack": "Phóng Cầu Pháp",
            "skill1": "Vòng Xoáy Ma Lực",
            "skill2": "Địa Chấn Pháp Sư",
        },
    },
    "04": {
        "name": "Kiếm Sĩ Tinh Linh",
        "title": "Elven Windblade",
        "color": "#10b981",
        "accent": "#6ee7b7",
        "archetype": "Kiếm Sĩ",
        "hp": 980,
        "speed": 410,
        "power": 1.02,
        "skills": {
            "melee": "Kiếm Pháp Tinh Linh",
            "attack": "Trảm Kiếm Tinh Linh",
            "skill1": "Vòng Xoáy Phong Kiếm",
            "skill2": "Địa Chấn Thánh Kiếm",
        },
    },
    "05": {
        "name": "Four Arms",
        "title": "Tetramand Titan",
        "color": "#dc2626",
        "accent": "#22c55e",
        "archetype": "Đỡ Đòn",
        "hp": 1250,
        "speed": 310,
        "power": 1.15,
        "skills": {
            "melee": "Đấm Đá Liên Hoàn",
            "attack": "Liên Hoàn Tứ Quyền",
            "skill1": "Vòng Xoáy Tứ Tay",
            "skill2": "Địa Chấn Đại Lực",
        },
    },
    "06": {
        "name": "Mordecai",
        "title": "Park Brawler",
        "color": "#3b82f6",
        "accent": "#93c5fd",
        "archetype": "Cân Bằng",
        "hp": 1020,
        "speed": 375,
        "power": 1.0,
        "skills": {
            "melee": "Đấm Đá Liên Hoàn",
            "attack": "Liên Hoàn Nắm Đấm",
            "skill1": "Vòng Xoáy Song Cầu",
            "skill2": "Địa Chấn Đại Lực",
        },
    },
    "07": {
        "name": "Gumball & Darwin",
        "title": "Watterson Duo",
        "color": "#06b6d4",
        "accent": "#fb923c",
        "archetype": "Song Đấu",
        "hp": 960,
        "speed": 395,
        "power": 1.04,
        "skills": {
            "melee": "Song Đấu Cận Chiến",
            "attack": "Liên Hoàn Song Đấu",
            "skill1": "Vòng Xoáy Đồng Tâm",
            "skill2": "Địa Chấn Đại Lực",
        },
    },
    "08": {
        "name": "Doraemon",
        "title": "Future Gadgeteer",
        "color": "#0ea5e9",
        "accent": "#facc15",
        "archetype": "Bảo Bối",
        "hp": 1040,
        "speed": 350,
        "power": 1.05,
        "ranged": True,
        "skills": {
            "melee": "Đấm Đá Bảo Bối",
            "attack": "Liên Hoàn Bảo Bối",
            "skill1": "Vòng Xoáy Chong Chóng",
            "skill2": "Búa Tạ Đại Lực",
        },
    },
    "09": {
        "name": "Sanji",
        "title": "Black Leg",
        "color": "#f97316",
        "accent": "#fde047",
        "archetype": "Tốc Độ",
        "hp": 1000,
        "speed": 415,
        "power": 1.06,
        "skills": {
            "melee": "Cước Pháp Liên Hoàn",
            "attack": "Liên Hoàn Cước Pháp",
            "skill1": "Diable Jambe Spin",
            "skill2": "Địa Chấn Hỏa Cước",
        },
    },
    "10": {
        "name": "Trafalgar Law",
        "title": "Surgeon of Death",
        "color": "#14b8a6",
        "accent": "#fde047",
        "archetype": "Chiến Thuật",
        "hp": 1010,
        "speed": 380,
        "power": 1.08,
        "skills": {
            "melee": "Kikoku Cận Chiến",
            "attack": "ROOM: Phẫu Thuật Trảm",
            "skill1": "Vòng Xoáy Không Gian",
            "skill2": "Gamma Knife Slam",
        },
    },
    "11": {
        "name": "Jotaro & Star Platinum",
        "title": "Stardust Crusader",
        "color": "#8b5cf6",
        "accent": "#facc15",
        "archetype": "Bạo Kích",
        "hp": 1100,
        "speed": 360,
        "power": 1.14,
        "skills": {
            "melee": "Stand Combo",
            "attack": "ORA ORA Rush",
            "skill1": "Star Platinum Vortex",
            "skill2": "Star Finger Slam",
        },
    },
    "12": {
        "name": "Ryomen Sukuna",
        "title": "King of Curses",
        "color": "#e11d48",
        "accent": "#fda4af",
        "archetype": "Hủy Diệt",
        "hp": 1080,
        "speed": 385,
        "power": 1.15,
        "skills": {
            "melee": "Nguyền Thuật Liên Hoàn",
            "attack": "Giải & Bát (Cleave)",
            "skill1": "Phục Ma Ngự Trù Tử",
            "skill2": "Địa Chấn Nguyền Vương",
        },
    },
    "13": {
        "name": "Satoru Gojo",
        "title": "The Honored One",
        "color": "#38bdf8",
        "accent": "#c084fc",
        "archetype": "Vô Hạn",
        "hp": 1050,
        "speed": 400,
        "power": 1.14,
        "ranged": True,
        "skills": {
            "melee": "Vô Hạ Hạn Thể Thuật",
            "attack": "Thương (Blue) Liên Hoàn",
            "skill1": "Vòng Xoáy Vô Cực",
            "skill2": "Hư Thức: Tử (Purple)",
        },
    },
    "14": {
        "name": "Roronoa Zoro",
        "title": "King of Hell",
        "color": "#22c55e",
        "accent": "#a3e635",
        "archetype": "Tam Kiếm",
        "hp": 1100,
        "speed": 375,
        "power": 1.12,
        "skills": {
            "melee": "Tam Kiếm Cận Chiến",
            "attack": "Tam Kiếm Trảm",
            "skill1": "Long Quyển (Dragon Twister)",
            "skill2": "Tam Thiên Thế Giới",
        },
    },
    "15": {
        "name": "Genos",
        "title": "Demon Cyborg",
        "src": "sprite/Gemini_Generated_Image (1).png",
        "color": "#f97316",
        "accent": "#fde047",
        "archetype": "Hỏa Lực",
        "hp": 1020,
        "speed": 395,
        "power": 1.1,
        "ranged": True,
        "skills": {
            "melee": "Cận Chiến Cơ Khí",
            "attack": "Đại Pháo Thiêu Hủy",
            "skill1": "Vòng Xoáy Phản Lực",
            "skill2": "Địa Chấn Hỏa Lực",
        },
    },
    "16": {
        "name": "DIO & The World",
        "title": "Time Stopper",
        "src": "sprite/Gemini_Generated_Image (2).png",
        "color": "#eab308",
        "accent": "#fef08a",
        "archetype": "Stand",
        "hp": 1120,
        "speed": 370,
        "power": 1.15,
        "skills": {
            "melee": "Stand Combo",
            "attack": "MUDA MUDA Rush",
            "skill1": "Vòng Xoáy Thời Gian",
            "skill2": "ZA WARUDO Slam",
        },
    },
    "17": {
        "name": "Vegeta",
        "title": "Saiyan Prince",
        "src": "sprite/Gemini_Generated_Image (3).png",
        "color": "#6366f1",
        "accent": "#c084fc",
        "archetype": "Chiến Binh Ki",
        "hp": 1080,
        "speed": 390,
        "power": 1.14,
        "ranged": True,
        "skills": {
            "melee": "Saiyan Combo",
            "attack": "Đại Pháo Galick Gun",
            "skill1": "Vòng Xoáy Ki",
            "skill2": "Final Flash Slam",
        },
    },
    "18": {
        "name": "Son Goku",
        "title": "Earth's Mightiest",
        "src": "sprite/Gemini_Generated_Image (4).png",
        "color": "#38bdf8",
        "accent": "#7dd3fc",
        "archetype": "Toàn Diện",
        "hp": 1100,
        "speed": 400,
        "power": 1.15,
        "ranged": True,
        "skills": {
            "melee": "Võ Thuật Quy Tiên",
            "attack": "Sóng Kamehameha",
            "skill1": "Vòng Xoáy Ki",
            "skill2": "Địa Chấn Siêu Saiyan",
        },
    },
    "19": {
        "name": "Nobara Kugisaki",
        "title": "Straw Doll Sorcerer",
        "src": "sprite/Gemini_Generated_Image (5).png",
        "color": "#ec4899",
        "accent": "#f9a8d4",
        "archetype": "Chú Thuật",
        "hp": 960,
        "speed": 385,
        "power": 1.06,
        "ranged": True,
        "skills": {
            "melee": "Búa Đinh Cận Chiến",
            "attack": "Đinh Thần Chú",
            "skill1": "Vòng Xoáy Cộng Hưởng",
            "skill2": "Địa Chấn Trừ Đinh",
        },
    },
    "20": {
        "name": "Android 18",
        "title": "Infinite Energy",
        "src": "sprite/Gemini_Generated_Image (6).png",
        "color": "#06b6d4",
        "accent": "#a5f3fc",
        "archetype": "Tốc Độ",
        "hp": 1030,
        "speed": 410,
        "power": 1.08,
        "skills": {
            "melee": "Liên Hoàn Cước",
            "attack": "Xung Kích Năng Lượng",
            "skill1": "Vòng Xoáy Năng Lượng",
            "skill2": "Địa Chấn Đại Lực",
        },
    },
    "21": {
        "name": "Mai Shiranui",
        "title": "Kunoichi of Flame",
        "src": "sprite/Gemini_Generated_Image (7).png",
        "color": "#ef4444",
        "accent": "#fb923c",
        "archetype": "Nhẫn Giả",
        "hp": 970,
        "speed": 420,
        "power": 1.06,
        "skills": {
            "melee": "Hỏa Vũ Cận Chiến",
            "attack": "Liên Hoàn Hỏa Quạt",
            "skill1": "Vòng Xoáy Hỏa Quạt",
            "skill2": "Địa Chấn Hỏa Diễm",
        },
    },
    "22": {
        "name": "Cammy White",
        "title": "Killer Bee",
        "src": "sprite/Gemini_Generated_Image (8).png",
        "color": "#22c55e",
        "accent": "#86efac",
        "archetype": "Áp Sát",
        "hp": 980,
        "speed": 425,
        "power": 1.07,
        "skills": {
            "melee": "Cước Pháp Đặc Nhiệm",
            "attack": "Cannon Spike Rush",
            "skill1": "Vòng Xoáy Xoắn Ốc",
            "skill2": "Địa Chấn Đại Lực",
        },
    },
    "23": {
        "name": "Chun-Li",
        "title": "Strongest Woman",
        "src": "sprite/Gemini_Generated_Image (9).png",
        "color": "#3b82f6",
        "accent": "#93c5fd",
        "archetype": "Liên Cước",
        "hp": 1020,
        "speed": 410,
        "power": 1.08,
        "skills": {
            "melee": "Võ Thuật Trung Hoa",
            "attack": "Bách Liệt Cước (Lightning)",
            "skill1": "Vòng Xoáy Bạch Hạc",
            "skill2": "Địa Chấn Đại Lực",
        },
    },
    "24": {
        "name": "Nami",
        "title": "Cat Burglar",
        "src": "sprite/Gemini_Generated_Image.png",
        "color": "#f97316",
        "accent": "#fde047",
        "archetype": "Hoa Tiêu",
        "hp": 940,
        "speed": 405,
        "power": 1.08,
        "ranged": True,
        "skills": {
            "melee": "Liên Hoàn Gậy Thời Tiết",
            "attack": "Sấm Sét Bầu Trời",
            "skill1": "Vòng Xoáy Cuồng Phong",
            "skill2": "Địa Chấn Lôi Điện",
        },
    },
    "25": {
        "name": "Nico Robin",
        "title": "Devil Child",
        "src": "sprite/Gemini_Generated_Image (10).png",
        "color": "#a855f7",
        "accent": "#f472b6",
        "archetype": "Khống Chế",
        "hp": 990,
        "speed": 385,
        "power": 1.09,
        "skills": {
            "melee": "Liên Hoàn Cước",
            "attack": "Ngàn Tay Hoa Nở",
            "skill1": "Vòng Xoáy Cánh Hoa",
            "skill2": "Địa Chấn Khổng Lồ",
        },
    },
    "26": {
        "name": "Sogeking (Usopp)",
        "title": "King of Snipers",
        "src": "sprite/Gemini_Generated_Image (11).png",
        "color": "#eab308",
        "accent": "#fb923c",
        "archetype": "Xạ Thủ",
        "hp": 930,
        "speed": 400,
        "power": 1.1,
        "ranged": True,
        "skills": {
            "melee": "Đấm Đá & Ná",
            "attack": "Bắn Tỉa Phượng Hoàng Lửa",
            "skill1": "Vòng Xoáy Búa Tạ",
            "skill2": "Địa Chấn Búa 10 Tấn",
        },
    },
    "27": {
        "name": "Franky",
        "title": "Cyborg Shipwright",
        "src": "sprite/Gemini_Generated_Image (12).png",
        "color": "#06b6d4",
        "accent": "#f97316",
        "archetype": "Cyborg",
        "hp": 1200,
        "speed": 335,
        "power": 1.14,
        "ranged": True,
        "skills": {
            "melee": "Đấm Sắt Siêu Đẳng",
            "attack": "Đại Pháo Hỏa Lực",
            "skill1": "Vòng Xoáy Phản Lực",
            "skill2": "Địa Chấn Đại Lực",
        },
    },
    "28": {
        "name": "Monkey D. Luffy",
        "title": "Straw Hat Captain",
        "src": "sprite/Gemini_Generated_Image (13).png",
        "color": "#ef4444",
        "accent": "#fde047",
        "archetype": "Đấu Sĩ",
        "hp": 1120,
        "speed": 405,
        "power": 1.14,
        "skills": {
            "melee": "Đấm Đá Liên Hoàn",
            "attack": "Liên Hoàn Súng Cao Su",
            "skill1": "Vòng Xoáy Cao Su",
            "skill2": "Địa Chấn Gear 3",
        },
    },
    "29": {
        "name": "Tony Tony Chopper",
        "title": "Cotton Candy Lover",
        "src": "sprite/Gemini_Generated_Image (14).png",
        "color": "#f472b6",
        "accent": "#38bdf8",
        "archetype": "Biến Hình",
        "hp": 1020,
        "speed": 415,
        "power": 1.05,
        "skills": {
            "melee": "Đấm Đá Liên Hoàn",
            "attack": "Đấm Hoa Anh Đào",
            "skill1": "Vòng Xoáy Biến Hình",
            "skill2": "Địa Chấn Heavy Point",
        },
    },
    "30": {
        "name": "Brook",
        "title": "Soul King",
        "src": "sprite/Gemini_Generated_Image (15).png",
        "color": "#38bdf8",
        "accent": "#a5f3fc",
        "archetype": "Kiếm Băng",
        "hp": 980,
        "speed": 425,
        "power": 1.08,
        "skills": {
            "melee": "Đấm Đá & Kiếm Pháp",
            "attack": "Pháp Trảm Băng Phong",
            "skill1": "Vòng Xoáy Khúc Nhạc",
            "skill2": "Địa Chấn Hàn Băng",
        },
    },
    "31": {
        "name": "Jinbe",
        "title": "Knight of the Sea",
        "src": "sprite/Gemini_Generated_Image (16).png",
        "color": "#0ea5e9",
        "accent": "#fb923c",
        "archetype": "Ngư Nhân",
        "hp": 1220,
        "speed": 345,
        "power": 1.14,
        "skills": {
            "melee": "Đấm Đá & Ngư Pháp",
            "attack": "Đấm Phá Sóng Ngầm",
            "skill1": "Vòng Xoáy Thủy Triều",
            "skill2": "Địa Chấn Hải Tượng",
        },
    },
    "32": {
        "name": "Yamato",
        "title": "Oni Princess",
        "src": "sprite/Gemini_Generated_Image (17).png",
        "color": "#818cf8",
        "accent": "#67e8f9",
        "archetype": "Băng Lôi",
        "hp": 1140,
        "speed": 395,
        "power": 1.14,
        "skills": {
            "melee": "Đấm Đá & Thiết Bổng",
            "attack": "Lôi Thần Bát Quái",
            "skill1": "Vòng Xoáy Băng Phong",
            "skill2": "Địa Chấn Đại Lực",
        },
    },
    "33": {
        "name": "Nữ Chiến Binh Sparta",
        "title": "Gladiator Maiden",
        "src": "sprite/Gemini_Generated_Image (18).png",
        "color": "#f43f5e",
        "accent": "#fbbf24",
        "archetype": "Đấu Sĩ",
        "hp": 1060,
        "speed": 395,
        "power": 1.09,
        "skills": {
            "melee": "Đấm Đá & Kiếm Pháp",
            "attack": "Liên Hoàn Kiếm Pháp",
            "skill1": "Vòng Xoáy Kiếm Khiên",
            "skill2": "Địa Chấn Đại Lực",
        },
    },
    "34": {
        "name": "Xạ Thủ Bong Bóng",
        "title": "Bubble Blaster",
        "src": "sprite/Gemini_Generated_Image (19).png",
        "color": "#06b6d4",
        "accent": "#f43f5e",
        "archetype": "Xạ Thủ",
        "hp": 960,
        "speed": 405,
        "power": 1.08,
        "ranged": True,
        "skills": {
            "melee": "Đấm Đá & Súng Pháo",
            "attack": "Đại Pháo Bong Bóng",
            "skill1": "Vòng Xoáy Phản Lực",
            "skill2": "Địa Chấn Tên Lửa",
        },
    },
    "35": {
        "name": "Pháp Sư Linh Hồn",
        "title": "Spirit Sorceress",
        "src": "sprite/Gemini_Generated_Image (20).png",
        "color": "#c084fc",
        "accent": "#60a5fa",
        "archetype": "Pháp Sư",
        "hp": 950,
        "speed": 395,
        "power": 1.1,
        "ranged": True,
        "skills": {
            "melee": "Đấm Đá & Thần Chú",
            "attack": "Linh Pháp Chưởng",
            "skill1": "Vòng Xoáy Linh Hồn",
            "skill2": "Địa Chấn Linh Lực",
        },
    },
    "36": {
        "name": "2B (YoRHa)",
        "title": "YoRHa No.2 Type B",
        "src": "sprite/Gemini_Generated_Image (21).png",
        "color": "#38bdf8",
        "accent": "#e2e8f0",
        "archetype": "Song Kiếm",
        "hp": 1060,
        "speed": 415,
        "power": 1.12,
        "skills": {
            "melee": "Đấm Đá & Song Kiếm",
            "attack": "Liên Hoàn Trảm Kích",
            "skill1": "Vòng Xoáy Kiếm Khí",
            "skill2": "Địa Chấn Đại Lực",
        },
    },
    "37": {
        "name": "2P (YoRHa)",
        "title": "YoRHa White Blade",
        "src": "sprite/Gemini_Generated_Image (22).png",
        "color": "#eab308",
        "accent": "#fef08a",
        "archetype": "Kiếm Thánh",
        "hp": 1080,
        "speed": 410,
        "power": 1.12,
        "skills": {
            "melee": "Đấm Đá & Song Kiếm",
            "attack": "Liên Hoàn Trảm Kích",
            "skill1": "Vòng Xoáy Kiếm Khí",
            "skill2": "Địa Chấn Đại Lực",
        },
    },
    "38": {
        "name": "Juri Han",
        "title": "Feng Shui Fighter",
        "src": "sprite/Gemini_Generated_Image (23).png",
        "color": "#d946ef",
        "accent": "#f0abfc",
        "archetype": "Liên Cước",
        "hp": 990,
        "speed": 425,
        "power": 1.1,
        "skills": {
            "melee": "Đấm Đá Liên Hoàn",
            "attack": "Liên Hoàn Cước Pháp",
            "skill1": "Vòng Xoáy Phong Hỏa",
            "skill2": "Địa Chấn Đại Lực",
        },
    },
    "39": {
        "name": "A2 (YoRHa)",
        "title": "YoRHa Type A No.2",
        "src": "sprite/Gemini_Generated_Image (24).png",
        "color": "#ef4444",
        "accent": "#fca5a5",
        "archetype": "Cuồng Kiếm",
        "hp": 1050,
        "speed": 420,
        "power": 1.15,
        "skills": {
            "melee": "Đấm Đá & Song Kiếm",
            "attack": "Liên Hoàn Trảm Kích",
            "skill1": "Vòng Xoáy Kiếm Khí",
            "skill2": "Địa Chấn Đại Lực",
        },
    },
    "40": {
        "name": "Black Cat",
        "title": "Master Thief",
        "src": "sprite/Gemini_Generated_Image (25).png",
        "color": "#94a3b8",
        "accent": "#c084fc",
        "archetype": "Áp Sát",
        "hp": 960,
        "speed": 430,
        "power": 1.08,
        "skills": {
            "melee": "Đấm Đá & Vuốt Mèo",
            "attack": "Liên Hoàn Vuốt Sắc",
            "skill1": "Vòng Xoáy Acrobat",
            "skill2": "Địa Chấn Đại Lực",
        },
    },
    "41": {
        "name": "Ada Wong",
        "title": "Crimson Spy",
        "src": "sprite/Gemini_Generated_Image (26).png",
        "color": "#ef4444",
        "accent": "#fda4af",
        "archetype": "Đặc Vụ",
        "hp": 960,
        "speed": 420,
        "power": 1.1,
        "ranged": True,
        "skills": {
            "melee": "Đấm Đá & Dao Găm",
            "attack": "Liên Hoàn Xả Súng",
            "skill1": "Vòng Xoáy Chiến Thuật",
            "skill2": "Địa Chấn Đại Lực",
        },
    },
    "42": {
        "name": "Claire Redfield",
        "title": "Survivor",
        "src": "sprite/Gemini_Generated_Image (27).png",
        "color": "#f43f5e",
        "accent": "#fdba74",
        "archetype": "Xạ Thủ",
        "hp": 1000,
        "speed": 400,
        "power": 1.09,
        "ranged": True,
        "skills": {
            "melee": "Đấm Đá & Dao Găm",
            "attack": "Liên Hoàn Xả Súng",
            "skill1": "Vòng Xoáy Chiến Thuật",
            "skill2": "Địa Chấn Đại Lực",
        },
    },
    "43": {
        "name": "Leon S. Kennedy",
        "title": "Raccoon Rookie",
        "src": "sprite/Gemini_Generated_Image (28).png",
        "color": "#f59e0b",
        "accent": "#93c5fd",
        "archetype": "Đặc Nhiệm",
        "hp": 1040,
        "speed": 405,
        "power": 1.12,
        "ranged": True,
        "skills": {
            "melee": "Đấm Đá & Dao Găm",
            "attack": "Liên Hoàn Xả Súng",
            "skill1": "Vòng Xoáy Chiến Thuật",
            "skill2": "Địa Chấn Đại Lực",
        },
    },
    "44": {
        "name": "Rebecca Chambers",
        "title": "S.T.A.R.S. Medic",
        "src": "sprite/Gemini_Generated_Image (30).png",
        "color": "#22c55e",
        "accent": "#86efac",
        "archetype": "Y Tế",
        "hp": 980,
        "speed": 405,
        "power": 1.06,
        "ranged": True,
        "skills": {
            "melee": "Đấm Đá & Dao Găm",
            "attack": "Liên Hoàn Xả Súng",
            "skill1": "Vòng Xoáy Chiến Thuật",
            "skill2": "Địa Chấn Đại Lực",
        },
    },
    "45": {
        "name": "Jill Valentine",
        "title": "Master of Unlocking",
        "src": "sprite/Gemini_Generated_Image (31).png",
        "color": "#3b82f6",
        "accent": "#7dd3fc",
        "archetype": "Đặc Nhiệm",
        "hp": 1020,
        "speed": 410,
        "power": 1.11,
        "ranged": True,
        "skills": {
            "melee": "Đấm Đá & Dao Găm",
            "attack": "Liên Hoàn Xả Súng",
            "skill1": "Vòng Xoáy Chiến Thuật",
            "skill2": "Địa Chấn Đại Lực",
        },
    },
}

BOSS_META = {
    "id": "boss_mahoraga",
    "name": "Mahoraga",
    "title": "Bát Ác Kiếm Thần Tướng",
    "src": "boss/Gemini_Generated_Image (1).png",
    "color": "#f59e0b",
    "accent": "#fef08a",
    "archetype": "BOSS TỐI THƯỢNG",
    "hp": 3200,
    "speed": 335,
    "power": 1.25,
    "scale": 1.35,
    "skills": {
        "melee": "Pháp Luân Trọng Kích",
        "attack": "Trảm Thần Kiếm",
        "skill1": "Vòng Xoáy Thích Ứng",
        "skill2": "Địa Chấn Thánh Kiếm",
    },
}


def slice_row_frames(alpha_band: np.ndarray, row_name: str):
    """Find (x0, x1) intervals for each frame in a horizontal row band."""
    h, _ = alpha_band.shape
    x_start = 545 if row_name == "idle" else 495
    sub = alpha_band[:, x_start:]
    full_cnt = (sub > 25).sum(axis=0)
    torso_cnt = (sub[int(h * 0.20) : int(h * 0.80)] > 25).sum(axis=0)

    col_has = full_cnt >= 3
    intervals = []
    in_f = False
    gap = 0
    s = 0
    for x, v in enumerate(col_has):
        if v:
            if not in_f:
                s = x
                in_f = True
            gap = 0
        else:
            if in_f:
                gap += 1
                if gap > 12:
                    end = x - gap + 1
                    if end - s > 25:
                        intervals.append((s, end))
                    in_f = False
    if in_f:
        end = len(col_has)
        if end - s > 25:
            intervals.append((s, end))

    final = []

    def split_if_wide(s_idx, e_idx):
        if e_idx - s_idx <= 345:
            final.append((x_start + s_idx, x_start + e_idx))
            return
        region = torso_cnt[s_idx + 110 : e_idx - 110]
        if len(region) == 0:
            final.append((x_start + s_idx, x_start + e_idx))
            return
        k = np.ones(7) / 7.0
        sm = np.convolve(region, k, mode="same")
        cut = s_idx + 110 + int(np.argmin(sm))
        if region[cut - (s_idx + 110)] < 0.38 * np.max(torso_cnt[s_idx:e_idx]):
            split_if_wide(s_idx, cut)
            split_if_wide(cut, e_idx)
        else:
            final.append((x_start + s_idx, x_start + e_idx))

    for s_idx, e_idx in intervals:
        split_if_wide(s_idx, e_idx)

    # Filter out accidental text fragments (short height < 75px)
    clean = []
    for x0, x1 in final:
        ys = np.where((alpha_band[:, x0:x1] > 25).any(axis=1))[0]
        if len(ys) > 0 and (ys[-1] - ys[0]) >= 75:
            clean.append((int(x0), int(x1), int(ys[0]), int(ys[-1] + 1)))
    return clean


def process_sheet(fid: str, src_path: str, base_meta: dict):
    im = Image.open(src_path).convert("RGBA")
    arr = np.array(im)
    alpha = arr[:, :, 3]

    rows_data = {}
    all_frames = []

    for row_name, y0, y1 in Y_BANDS:
        band = alpha[y0:y1]
        boxes = slice_row_frames(band, row_name)
        frame_list = []
        for x0, x1, ly0, ly1 in boxes:
            # Trim exact tight bounding box around opaque pixels
            sub_a = band[ly0:ly1, x0:x1]
            xs = np.where((sub_a > 20).any(axis=0))[0]
            ys = np.where((sub_a > 20).any(axis=1))[0]
            if len(xs) == 0 or len(ys) == 0:
                continue
            tx0 = x0 + int(xs[0])
            tx1 = x0 + int(xs[-1]) + 1
            ty0 = y0 + ly0 + int(ys[0])
            ty1 = y0 + ly0 + int(ys[-1]) + 1

            crop = im.crop((tx0, ty0, tx1, ty1))
            w, h = crop.size

            # Compute horizontal center of mass of the bottom 35% (feet/stance) for rock-solid anchor
            foot_a = np.array(crop)[int(h * 0.65) :, :, 3]
            if foot_a.sum() > 0:
                col_mass = foot_a.sum(axis=0)
                anchor_x = float(np.sum(np.arange(w) * col_mass) / np.sum(col_mass))
            else:
                anchor_x = w / 2.0
            anchor_y = float(h)

            frame_entry = {
                "row": row_name,
                "img": crop,
                "w": w,
                "h": h,
                "anchorX": round(anchor_x, 1),
                "anchorY": round(anchor_y, 1),
            }
            frame_list.append(frame_entry)
            all_frames.append(frame_entry)
        rows_data[row_name] = frame_list

    # Pack all frames into a single compact atlas PNG (row-by-row shelf packing, max width 2048)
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

    out_png = os.path.join(OUT_DIR, f"{fid}.png")
    atlas.save(out_png, optimize=True)

    # Build JSON metadata
    anims = {}
    for row_name, flist in rows_data.items():
        anims[row_name] = [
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

    meta = dict(base_meta)
    meta.pop("src", None)
    meta["id"] = fid
    meta["atlas"] = f"assets/fighters/{fid}.png"
    meta["animations"] = anims
    return meta


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    roster = []
    for fid in sorted(FIGHTER_META.keys()):
        info = FIGHTER_META[fid]
        src_rel = info.get("src", os.path.join("sprite", fid, "Gemini_Generated_Image (1).png"))
        src_path = os.path.join(ROOT, src_rel)
        print(f"Processing fighter {fid} ({info['name']})...")
        meta = process_sheet(fid, src_path, info)
        counts = {k: len(v) for k, v in meta["animations"].items()}
        print(f"  -> frames: {counts}")
        roster.append(meta)

    roster_path = os.path.join(OUT_DIR, "roster.json")
    with open(roster_path, "w", encoding="utf-8") as f:
        json.dump(roster, f, ensure_ascii=False, indent=2)
    print(f"Done! Saved {len(roster)} fighters to {roster_path}")

    # Extract Boss
    boss_src = os.path.join(ROOT, BOSS_META["src"])
    if os.path.exists(boss_src):
        print(f"Processing BOSS ({BOSS_META['name']})...")
        boss_data = process_sheet(BOSS_META["id"], boss_src, BOSS_META)
        counts = {k: len(v) for k, v in boss_data["animations"].items()}
        print(f"  -> boss frames: {counts}")
        boss_path = os.path.join(OUT_DIR, "boss.json")
        with open(boss_path, "w", encoding="utf-8") as f:
            json.dump(boss_data, f, ensure_ascii=False, indent=2)
        print(f"Saved boss to {boss_path}")


if __name__ == "__main__":
    main()
