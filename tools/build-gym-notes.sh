#!/usr/bin/env bash
# Ô Ghi chú của bài thêm từ mục Giãn cơ / Chấn thương do tập luyện là tên tiếng Việt. File này chép các tên đó sang bảng dịch
# trong lang-en.js (giữa 2 dòng GYM-NOTES) để app và trang khách bản English không còn chữ Việt.
# Chạy lại sau khi thêm / đổi tên bài trong gym-data.js hoặc rehab-data.js. Đừng sửa tay đoạn sinh ra. Cần: node.
set -euo pipefail
cd "$(dirname "$0")/.."
node <<'JS'
const fs = require('fs'); global.window = {};
require(process.cwd() + '/rehab-data.js'); require(process.cwd() + '/gym-data.js');
const EX = window.RH_DATA.EX, G = window.GYM_DATA, each = new Set(G.EACH.split(' ')), out = {};
const put = (n, side) => { const [vi, en] = n.split('|'); out[vi + (side ? ', mỗi bên' : '')] = en + (side ? ', each side' : ''); };
const ex = (c, side) => put(EX[c][0], side === undefined ? each.has(c) : side);
const st = c => { const s = G.ST[c]; s[3][0] === '@' ? ex(s[3].slice(1), !!s[2]) : put(s[3], !!s[2]); };
Object.keys(G.ST).forEach(st);
G.PAIN.forEach(p => (p.pre + ' ' + p.end).split(' ').forEach(x => { const c = x.split(':')[0]; c.startsWith('s.') ? st(c.slice(2)) : ex(c); }));
let s = fs.readFileSync('lang-en.js', 'utf8'); const A = '        /* GYM-NOTES */\n', B = '        /* /GYM-NOTES */\n';
if (!s.includes(A)) throw new Error('Thiếu dòng đánh dấu GYM-NOTES trong lang-en.js');
const q = t => "'" + t.replace(/'/g, "\\'") + "'", a = s.indexOf(A) + A.length, b = s.indexOf(B);
const rest = s.slice(0, a) + s.slice(b), rows = Object.keys(out).filter(k => !rest.includes('\n        ' + q(k) + ': '));
fs.writeFileSync('lang-en.js', s.slice(0, a) + rows.map(k => '        ' + q(k) + ': ' + q(out[k]) + ',\n').join('') + s.slice(b));
console.log(rows.length + ' dòng ghi chú');
JS
