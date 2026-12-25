#!/bin/sh
# Several stills, then one contact sheet:  sh look.sh sheet cols width "shot times" "shot times" ... -- extra options
dir=$(dirname "$0"); sheet=$1; cols=$2; wide=$3; shift 3; list=""; opts=""; seen=0
for a in "$@"; do if [ "$a" = "--" ]; then seen=1; elif [ $seen = 1 ]; then opts="$opts $a"; else list="$list
$a"; fi; done
echo "$list" | while read -r shot times; do [ -n "$shot" ] && node "$dir/shoot.mjs" still $shot ${times:-0} $opts; done | tee "$dir/out/tmp/$sheet.txt" | grep -v "^E:\|^[A-Z]:.*stills" 
pics=$(grep "stills" "$dir/out/tmp/$sheet.txt")
"${FILM_PYTHON:-/c/Users/Victus/AppData/Local/Programs/Python/Python313/python.exe}" "$dir/sheet.py" "$dir/out/stills/_$sheet.jpg" $cols $wide $pics
