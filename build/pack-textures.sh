#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
for asset in assets/models/*/*.png assets/textures/ui/{council,decrees}.png; do
 convert "$asset" -quality 91 -define webp:method=4 "${asset%.png}.webp"
done
