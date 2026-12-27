#!/bin/bash
# ./all.sh "<tên cảnh...>" "vi en" "doc ngang"  (STILL=1700 để xuất ảnh kiểm tra)
for s in $1; do for l in $2; do for h in $3; do echo "$s $l $h"; done; done; done | xargs -P 4 -L 1 timeout 900 node rec.cjs 2>&1
