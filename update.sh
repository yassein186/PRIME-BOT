#!/data/data/com.termux/files/usr/bin/bash

set -e
cd "$(dirname "$0")"

echo "👑 Updating PRIME..."
git pull --ff-only
npm install

echo "✅ PRIME updated successfully!"
