#!/data/data/com.termux/files/usr/bin/bash

set -e

REPO="https://github.com/yassein186/PRIME-BOT.git"
DIR="$HOME/PRIME-BOT"

echo "👑 PRIME BOT INSTALLER"
echo "Preparing PRIME..."

pkg update -y
pkg install -y nodejs ffmpeg git

if [ -d "$DIR" ]; then
  echo "PRIME folder already exists: $DIR"
  echo "Please rename or move it before installing."
  exit 1
fi

git clone "$REPO" "$DIR"
cd "$DIR"

npm install

mkdir -p auth_maalesh tmp

echo "✅ PRIME installed successfully!"
echo "Run: cd ~/PRIME-BOT && npm start"
