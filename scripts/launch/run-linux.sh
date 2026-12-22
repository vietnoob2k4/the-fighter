#!/usr/bin/env bash
set -e
cd "$(dirname "$0")/../.."

if ! command -v node >/dev/null 2>&1; then
  echo "[LỖI] Không tìm thấy Node.js!"
  echo "Vui lòng cài đặt Node.js (>= 18) tại: https://nodejs.org/"
  exit 1
fi

echo "Đang khởi động Multiverse Brawl Server..."
if command -v xdg-open >/dev/null 2>&1; then
  (sleep 1 && xdg-open "http://localhost:8123" >/dev/null 2>&1) &
fi

exec node server/server.js
