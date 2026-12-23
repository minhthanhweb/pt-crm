#!/usr/bin/env bash
# Dựng sẵn CSS Tailwind (thay cho cdn.tailwindcss.com chạy trong trình duyệt) rồi nhúng vào index.html
# giữa 2 dấu <!--TW-CSS--> ... <!--/TW-CSS-->. Chạy lại mỗi khi sửa index.html.
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
printf '@tailwind base;\n@tailwind components;\n@tailwind utilities;\n' > "$tmp/in.css"
npx -y tailwindcss@3.4.19 -i "$tmp/in.css" -o "$tmp/tw.css" --content ./index.html --minify >/dev/null 2>&1
python3 - "$tmp/tw.css" <<'PY'
import sys,re
css=open(sys.argv[1]).read()
p='index.html'; s=open(p).read()
new='<!--TW-CSS--><style id="twcss">'+css+'</style><!--/TW-CSS-->'
s2,n=re.subn(r'<!--TW-CSS-->.*?<!--/TW-CSS-->',lambda m:new,s,flags=re.S)
assert n==1,'không thấy dấu TW-CSS'
open(p,'w').write(s2); print('CSS',len(css),'bytes')
PY
rm -rf "$tmp"
./tools/build-icons.sh   # icon rút gọn: quét lại icon đang dùng
