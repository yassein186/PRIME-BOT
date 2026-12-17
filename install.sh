#!/data/data/com.termux/files/usr/bin/bash

set -e

echo "👑 PRIME BOT INSTALLER"
echo "Preparing PRIME..."

pkg update -y
pkg install -y nodejs ffmpeg git

npm install

mkdir -p auth_maalesh tmp

echo "✅ PRIME is ready!"
echo "Run the bot using: npm start"
