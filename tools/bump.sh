#!/bin/bash
# New web version: writes ?v= in app/index.html and app/version.txt together (newver.js compares them). Use: tools/bump.sh 20261220w
set -e
[[ "$1" =~ ^[0-9]{8}[a-z]+$ ]] || { echo "Version like 20261220w"; exit 1; }
cd "$(dirname "$0")/../app"
sed -i -E "s/\?v=[0-9]{8}[a-z]+\"/?v=$1\"/g" index.html
echo "$1" > version.txt
grep -oE '\?v=[0-9]{8}[a-z]+"' index.html | sort | uniq -c
