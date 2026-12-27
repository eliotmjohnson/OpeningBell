#!/bin/sh
# Stamps a version onto a copy of the site. Usage: stamp.sh <folder> <version>
set -eu
sed -i.bak -E "s#(src|href)=\"((js|css)/[^\"?]+)\"#\1=\"\2?v=$2\"#" "$1/index.html"
sed -i.bak "s/VERSION = 'dev', CACHE/VERSION = '$2', CACHE/" "$1/sw.js"
rm "$1/index.html.bak" "$1/sw.js.bak"
grep -q "VERSION = '$2'" "$1/sw.js"
