#!/data/data/com.termux/files/usr/bin/bash

set -e

echo "👑 Updating PRIME..."

git pull --ff-only
npm install

echo "✅ PRIME updated successfully!"
