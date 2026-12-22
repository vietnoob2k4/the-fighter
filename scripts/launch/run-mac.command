#!/usr/bin/env bash
set -e
cd "$(dirname "$0")/../.."

if ! command -v node >/dev/null 2>&1; then
  echo "[LỖI] Không tìm thấy Node.js!"
  echo "Vui lòng cài đặt Node.js (>= 18) tại: https://nodejs.org/"
  read -p "Nhấn Enter để thoát..."
  exit 1
fi

echo "Đang khởi động Multiverse Brawl Server..."
(sleep 1 && open "http://localhost:8123" >/dev/null 2>&1) &

exec node server/server.js
