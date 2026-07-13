#!/bin/sh
# NIGHTFALL SURVIVAL — 정적 컴파일 검증
# UnityEngine 스텁(DevTools/Stubs)과 함께 게임 스크립트 전체를 mcs로 컴파일한다.
# 스텁은 검증 전용이며 Unity 프로젝트에 포함되지 않는다. (요구: mono-mcs)
set -e
cd "$(dirname "$0")/.."
OUT="${TMPDIR:-/tmp}/nightfall_check.dll"
FILES="${TMPDIR:-/tmp}/nightfall_files.rsp"
find Assets/Scripts -name '*.cs' | sort > "$FILES"
find DevTools/Stubs -name '*.cs' | sort >> "$FILES"
mcs -target:library -nowarn:0414,0219,0169,0649 -out:"$OUT" @"$FILES"
echo "OK: compile clean ($(wc -l < "$FILES") files)"
