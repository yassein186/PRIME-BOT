#!/data/data/com.termux/files/usr/bin/bash

set -e

REPO="https://github.com/yassein186/PRIME-BOT.git"
DIR="$HOME/PRIME-BOT"

clear

echo "===================================="
echo "             PRIME BOT"
echo "        BY YASSEIN HUSSEIN"
echo "===================================="
echo ""
echo "[+] Welcome to PRIME INSTALLER"
echo "[+] Preparing your environment..."
echo ""

pkg update -y
pkg install -y nodejs ffmpeg git

if [ -d "$DIR/.git" ]; then
  echo "[+] Existing PRIME installation found."
  cd "$DIR"
  git pull --ff-only
elif [ -e "$DIR" ]; then
  echo "[!] Error: Target folder exists but is not a Git repository."
  exit 1
else
  echo "[+] Downloading PRIME BOT..."
  git clone "$REPO" "$DIR"
  cd "$DIR"
fi

echo ""
echo "[+] Installing dependencies..."
npm install

echo "[+] Preparing bot directories..."
mkdir -p auth_maalesh tmp

echo ""
echo "===================================="
echo "       PRIME INSTALLED SUCCESSFULLY"
echo "===================================="
echo ""
echo "To start PRIME, run:"
echo "cd ~/PRIME-BOT && npm start"
echo ""
echo "Follow the pairing instructions to connect WhatsApp."
echo ""
echo "          POWERED BY PRIME"
echo "===================================="
