#!/data/data/com.termux/files/usr/bin/bash

set -e
cd "$(dirname "$0")"

echo "===================================="
echo "          PRIME UPDATER"
echo "===================================="
echo "[+] Downloading updates..."
git pull --ff-only

echo "[+] Installing dependencies..."
npm install

echo ""
echo "[✓] PRIME updated successfully!"
echo "===================================="
