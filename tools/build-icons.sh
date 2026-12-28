#!/usr/bin/env bash
# Icon Font Awesome: chỉ giữ những icon app đang dùng (cả bộ nặng ~200KB, phần đang dùng ~25KB).
# Tự quét mọi chữ "fa-..." trong các file .html / .js ở thư mục gốc rồi sinh ra icons.css, icons-solid.woff2, icons-regular.woff2.
# tools/build-css.sh tự gọi file này, nên thêm icon mới chỉ cần chạy build-css.sh như thường lệ. Đừng sửa tay 3 file sinh ra.
# Cần: node, python3 (tự cài fonttools + brotli nếu thiếu).
set -euo pipefail
cd "$(dirname "$0")/.."
FA=6.5.1
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
python3 -c 'import fontTools, brotli' 2>/dev/null || python3 -m pip install -q fonttools brotli
npm pack --silent --pack-destination "$tmp" "@fortawesome/fontawesome-free@$FA" >/dev/null
tar -xzf "$tmp"/*.tgz -C "$tmp"
python3 - "$tmp/package" <<'PY'
import glob, io, json, re, sys
from fontTools import subset
from fontTools.ttLib import TTFont

fa = sys.argv[1]
text = ''.join(open(f, encoding='utf8').read() for f in glob.glob('*.html') + glob.glob('*.js'))
words = set(re.findall(r'\bfa-([a-z0-9]+(?:-[a-z0-9]+)*)', text))
# tên icon ghép trong mẫu: fa-${khoa ? 'lock' : 'lock-open'}
for expr in re.findall(r'fa-\$\{([^}]*)\}', text): words |= set(re.findall(r'''['"]([a-z0-9-]+)['"]''', expr))
assert 'brands' not in words, 'fa-brands chưa được hỗ trợ: thêm font brands vào tools/build-icons.sh'
meta = json.load(open(fa + '/metadata/icon-families.json'))
alias = {a: n for n, m in meta.items() for a in (m.get('aliases') or {}).get('names') or []}
used = {w: meta[alias.get(w, w)] for w in sorted(words) if alias.get(w, w) in meta}

# CSS gốc: giữ mọi quy tắc chung (cỡ chữ, xoay, căn ô...), chỉ bỏ dòng mã của icon không dùng
css = open(fa + '/css/fontawesome.css', encoding='utf8').read()
def keep(m):
    names = re.findall(r'\.fa-([a-z0-9-]+)::before', m.group(0))
    on = [n for n in names if n in used]
    return ''.join('.fa-%s::before { content: "%s"; }\n' % (n, re.search(r'content:\s*"([^"]+)"', m.group(0)).group(1)) for n in on)
css = re.sub(r'(?:\.fa-[a-z0-9-]+::before\s*,\s*)*\.fa-[a-z0-9-]+::before\s*\{\s*content:\s*"[^"]+";?\s*\}\s*', keep, css)
codes = {int(m['unicode'], 16) for m in used.values()}

for style, weight in (('solid', 900), ('regular', 400)):
    font = TTFont(glob.glob(f'{fa}/webfonts/fa-{style}-{weight}.woff2')[0])
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = []; o.notdef_outline = True
    s = subset.Subsetter(o); s.populate(unicodes=codes); s.subset(font); font.flavor = 'woff2'
    b = io.BytesIO(); font.save(b); open(f'icons-{style}.woff2', 'wb').write(b.getvalue())
    css += f'''
@font-face {{ font-family: 'Font Awesome 6 Free'; font-style: normal; font-weight: {weight}; font-display: block; src: url(icons-{style}.woff2) format('woff2'); }}
.fa-{style} {{ font-family: 'Font Awesome 6 Free'; font-weight: {weight}; }}
'''
    print(f'icons-{style}.woff2', len(b.getvalue()), 'bytes')
note = '/* Tự sinh bởi tools/build-icons.sh, đừng sửa tay. */\n'
open('icons.css', 'w', encoding='utf8').write(note + css)
print('icons.css', len(css), 'bytes,', len(used), 'icon')
PY
