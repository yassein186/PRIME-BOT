#!/data/data/com.termux/files/usr/bin/bash

set -e

REPO="https://github.com/yassein186/PRIME-BOT.git"
DIR="$HOME/PRIME-BOT"

echo "👑 PRIME BOT INSTALLER"
echo "Preparing PRIME..."

pkg update -y
pkg install -y nodejs ffmpeg git

if [ -d "$DIR/.git" ]; then
  echo "Existing PRIME installation found!"
  cd "$DIR"
  git pull --ff-only
elif [ -e "$DIR" ]; then
  echo "Error: Folder exists but is not a Git repository."
  exit 1
else
  git clone "$REPO" "$DIR"
  cd "$DIR"
fi

npm install
mkdir -p auth_maalesh tmp

echo "✅ PRIME is ready!"
echo "Run: cd ~/PRIME-BOT && npm start"
