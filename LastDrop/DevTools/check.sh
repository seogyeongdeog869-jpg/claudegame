#!/bin/sh
# LAST DROP — 정적 컴파일 검증 (UnityEngine 스텁 + mcs)
set -e
cd "$(dirname "$0")/.."
OUT="${TMPDIR:-/tmp}/lastdrop_check.dll"
FILES="${TMPDIR:-/tmp}/lastdrop_files.rsp"
find Assets/Scripts -name '*.cs' | sort > "$FILES"
find DevTools/Stubs -name '*.cs' | sort >> "$FILES"
mcs -target:library -nowarn:0414,0219,0169,0649 -out:"$OUT" @"$FILES"
echo "OK: compile clean ($(wc -l < "$FILES") files)"
