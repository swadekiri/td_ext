#!/bin/bash

echo "🧹 Cleaning up old builds..."
rm -f byuh-ai-chrome.zip byuh-ai-firefox.zip

echo "🚀 Building Chrome & Edge version..."
# Copy the Chrome manifest to be the active manifest
cp manifest.chrome.json manifest.json
# Zip everything, but exclude the script itself, the alternate manifests, and old zips
zip -r -q byuh-ai-chrome.zip . -x "build.sh" "manifest.chrome.json" "manifest.firefox.json" "*.zip"

echo "🦊 Building Firefox version..."
# Copy the Firefox manifest to be the active manifest
cp manifest.firefox.json manifest.json
zip -r -q byuh-ai-firefox.zip . -x "build.sh" "manifest.chrome.json" "manifest.firefox.json" "*.zip"

echo "✅ Done! Your extension is packaged for all 3 browsers."