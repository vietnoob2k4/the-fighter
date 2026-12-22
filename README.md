# Multiverse Brawl — Đại Chiến Đa Vũ Trụ

Game đối kháng 2D 60 FPS trên trình duyệt sử dụng HTML5 Canvas và máy chủ Node.js tích hợp sẵn (không cần cài đặt thư viện ngoài).

## Tính năng nổi bật

- **23 nhân vật đa vũ trụ + 1 Boss tối thượng**: Hắc Kiếm Sĩ, Chiến Binh Sparta, Pháp Sư Ma Thuật, Kiếm Sĩ Tinh Linh, Four Arms, Mordecai, Gumball & Darwin, Doraemon, Sanji, Trafalgar Law, Jotaro & Star Platinum, Ryomen Sukuna, Satoru Gojo, Roronoa Zoro, Genos, DIO & The World, Vegeta, Son Goku, Nobara Kugisaki, Android 18, Mai Shiranui, Cammy White, Chun-Li và **Boss Mahoraga**.
- **7 chế độ chơi**:
  - **2P Local PvP**: 2 người chơi đối kháng trực tiếp trên cùng bàn phím.
  - **1P vs AI**: Đấu với máy gồm 4 mức độ (**Dễ / Thường / Khó / Siêu Khó**).
  - **VS LAN**: Đấu qua Wi-Fi / mạng nội bộ thông qua WebSocket Room tích hợp trong `server.js`.
  - **VS Online**: Hỗ trợ **P2P trực tiếp (WebRTC DataChannel)** bằng mã Offer/Answer hoặc kết nối qua **WebSocket Server**.
  - **Battle Royale (4 / 6 / 8 đấu sĩ)**:
    - *Chết 1 Lần (Sinh Tồn)*: Xếp hạng theo thời gian sống sót lâu nhất.
    - *Vô Hạn Mạng*: Hồi sinh liên tục đến cuối giờ, xếp hạng theo số mạng chết ít nhất.
    - Hỗ trợ bật thêm `+ P2 Local` chơi cùng bàn phím.
  - **Đánh Boss (Mahoraga)**: Hỗ trợ **1P Solo**, **2P Cùng Máy (Co-op)** và thêm **Đồng đội AI (`+0` / `+1` / `+2 AI`)**; Boss có Super Armor khi tung chiêu và trạng thái Cuồng Nộ dưới 50% HP.
  - **Luyện Tập**: Hồi HP và năng lượng vô hạn để tập combo.
- **Tùy chỉnh trận đấu**: Độ khó AI, hệ số **Máu tối đa** (`0.5x` – `3x`), bật/tắt **Hồi máu** (`+25 HP/s`), **Thời gian tối đa** (`60s` / `90s` / `120s` / `180s` / `∞`) và 3 đấu trường đa tầng.

---

## Yêu cầu & Khởi chạy

- **Yêu cầu**: `Node.js >= 18` (không cần `npm install`).

### Chạy bằng Runner theo hệ điều hành
- **Windows**: Nhấp đúp file `run-windows.bat`
- **Linux**: Chạy `./run-linux.sh`
- **macOS**: Nhấp đúp `run-mac.command` (hoặc chạy `./run-mac.command`)

### Chạy bằng dòng lệnh
```bash
npm start
# hoặc
node server.js
```

Sau khi khởi động, mở trình duyệt tại **`http://localhost:8123`**.  
Nếu chơi **VS LAN**, server sẽ tự in địa chỉ IP mạng nội bộ (ví dụ `http://192.168.1.x:8123`) để máy khác cùng Wi-Fi truy cập.

---

## Điều khiển

| Hành động | Player 1 | Player 2 |
|---|---|---|
| Di chuyển trái / phải | `A` / `D` | `←` / `→` |
| Nhảy (tối đa 2 lần) | `W` | `↑` |
| Đỡ đòn / Tụt bậc | `S` | `↓` |
| Lướt né (Dash) | `Left Shift` | `Right Shift` hoặc `/` |
| Đánh thường (Combo) | `F` | `K` hoặc `Numpad 1` |
| Tuyệt chiêu | `G` | `L` hoặc `Numpad 2` |
| Kỹ năng Xoáy (35 ⚡) | `H` | `U` hoặc `Numpad 3` |
| Kỹ năng Địa chấn (65 ⚡) | `J` | `I` hoặc `Numpad 4` |
| Tạm dừng | `ESC` | `ESC` |

> Trong chế độ **VS LAN / VS Online** (máy Client), người chơi có thể dùng cả bộ phím của P1 (`WASD + FGHJ`) hoặc P2 (`Mũi tên + KLUI`).

---

## Cấu trúc dự án

```text
the-fighter/
├── index.html              # Giao diện menu, lobby, chọn tướng và HUD
├── styles.css              # Giao diện & hiệu ứng CSS
├── server.js               # HTTP + WebSocket server (LAN & Signaling)
├── package.json            # Cấu hình Node.js (npm start / npm run dev)
├── run-windows.bat         # Runner cho Windows
├── run-linux.sh            # Runner cho Linux
├── run-mac.command         # Runner cho macOS
├── src/
│   ├── game.js             # Vòng lặp game, camera, các chế độ chơi & đồng bộ mạng
│   ├── fighter.js          # Máy trạng thái đấu sĩ, hitbox/hurtbox, AI & Boss
│   ├── arenas.js           # 3 đấu trường & nền parallax
│   ├── vfx.js              # Hiệu ứng hạt, sóng xung kích, chém & chữ sát thương
│   ├── audio.js            # Âm thanh tổng hợp bằng Web Audio API
│   └── net.js              # Kết nối WebSocket & WebRTC DataChannel
├── assets/fighters/        # Atlas sprite đã đóng gói + roster.json + boss.json
└── scripts/
    └── extract_sprites.py  # Script Python tách & đóng gói sprite sheet gốc
```
