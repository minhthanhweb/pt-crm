/* =====================================================================
   GHI NHANH > TĂNG TẠ: HLV ghi tạ bằng giao diện giống mục Tập luyện > Từng buổi của trang khách (client.html).
   Chỉ chạy ở chế độ Ghi nhanh; renderProgression (index.html) gọi QK.head + QK.render. Đơn giản / Đầy đủ vẫn dùng bảng cũ.
   - Plan: shareWorkoutList(khách), đúng dữ liệu trang khách nhận. Số kg: clientWeights theo tuần đang xem, ghi bằng progUpdateWeight như bảng cũ.
   - Reps, buổi đã xong, cảm nhận HLV ghi: khách.ql['ngày T2 của tuần'] = { r: { id bài: { set: reps } }, done: { id buổi: giờ xong }, fb: { id buổi: { e: 1-4, note } } }, giữ 4 tuần như số tạ.
     Khách tự ghi reps / bấm hoàn thành trên link riêng thì cũng hiện ở đây.
   - Chọn buổi dùng chung progDayPick: 0 = Cả plan (chỉ để xem), n = buổi n.
   Kiểu dáng: ghi-nhanh-ta.css.
   ===================================================================== */
window.QK = (function () {
const svg = (w, sw, d) => '<svg width="' + w + '" height="' + w + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + sw + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
const I_CHECK = svg(20, 3.2, '<path d="m5 12.5 4.5 4.5L19 7.5"/>');
const I_WAND = svg(15, 2.4, '<path d="m4 20 11-11M13 7l4 4"/><path d="M18 2.5v4M16 4.5h4M7 3v3M5.5 4.5h3M20 14v3M18.5 15.5h3"/>');
const I_PLAY = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2Z"/></svg>';
const FEEL = ['', 'Nhẹ', 'Vừa sức', 'Nặng', 'Quá sức'], DOW = ['CN|Sun', 'T2|Mon', 'T3|Tue', 'T4|Wed', 'T5|Thu', 'T6|Fri', 'T7|Sat'];
const rhT = (s) => esc(s.split('|')[document.documentElement.lang === 'en' ? 1 : 0]); /* ô hẹp: chữ ngắn 'Việt|English', không qua lang-en.js */
const kgN = (v) => { const m = String(v == null ? '' : v).replace(',', '.').match(/^\s*(\d+(\.\d+)?)/); return m ? parseFloat(m[1]) : null; };
const kgS = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
const $q = (q) => document.querySelector('#tab4 ' + q);
let L = [], cid = '', vw = 1, minW = 1, sel = '', segFrom = '', auto = false; /* L: các buổi của khách đang chọn; vw: tuần đang xem; sel: id buổi đang mở; auto: app tự chọn buổi, tới khi HLV bấm vào bảng */

/* ---- Số liệu ---- */
const cli = () => appState.clients.find((c) => c.id === cid);
const mon = (w) => localYMD(progWkMon(w == null ? vw : w, cid));
const qlOf = (w) => ((cli() || {}).ql || {})[mon(w)] || {};
function qlEdit() { /* sổ của tuần đang xem để ghi; bỏ luôn tuần đã quá 4 tuần */
    const c = cli(), q = c.ql || (c.ql = {}), old = mon(minW), k = mon();
    Object.keys(q).forEach((d) => { if (d < old) delete q[d]; });
    const o = q[k] || (q[k] = {}); ['r', 'done', 'fb'].forEach((x) => { if (!o[x]) o[x] = {}; }); return o;
}
const cur = () => L.find((d) => d.id === sel) || L[0];
const exOf = (id) => { for (const d of L) { const e = d.ex.find((x) => x.id === id); if (e) return e; } return null; };
const sets = (e) => e.x ? 0 : e.s; /* x = bài giãn, giữ: không ghi kg */
const kgAt = (id, sn, w) => String((appState.clientWeights[cid + '_' + id + '_s' + sn] || {})[w] || '').trim();
const impAt = (id, sn, w) => { const i = ((ckShares()[cid] || {}).imp || {})[w + '|' + id + '|' + sn]; return i && i.v === kgAt(id, sn, w) ? i : null; }; /* số khách tự ghi, HLV chưa sửa */
const val = (id, sn) => kgAt(id, sn, vw);
/* Reps của 1 set: HLV ghi, không có thì số khách ghi */
function reps(c, w, id, sn) { const o = ((c && c.ql || {})[localYMD(progWkMon(+w, c && c.id))] || {}).r; if (o && o[id] && o[id][sn]) return String(o[id][sn]); return ''; }
function repAt(id, sn, w) { const r = reps(cli(), w, id, sn); if (r) return r; const i = impAt(id, sn, w); return i && i.r ? String(i.r) : ''; }
/* Lần trước: tuần gần nhất có số của bài này; bài trùng tên ở buổi khác cũng tính (kể cả tuần này); không có nữa thì sổ nhớ tạ cũ */
function last(e, sn) {
    const nm = normVN(e.n).trim(), tw = nm ? L.flatMap((d) => d.ex).filter((o) => o.id !== e.id && !(e.f && !o.f) && normVN(o.n).trim() === nm) : [];
    for (let w = vw; w >= minW; w--) for (const o of (w < vw ? [e] : []).concat(tw)) { const v = kgAt(o.id, sn, w); if (v) return { v, r: repAt(o.id, sn, w) }; }
    const h = cid && woHist(cid, { id: e.id, name: e.n, fr: e.f, nw: e.x }); return h && h.d < mon() && h.v[sn] ? { v: String(h.v[sn]), r: '' } : null;
}
/* Buổi khách tự bấm hoàn thành trong tuần đang xem: { at, e, note } */
function cliDone(d) {
    const a = mon(), b = localYMD(ckAddDays(progWkMon(vw, cid), 6)); let out = null;
    if (ckShares()[cid]) ckDocsOf(cid).forEach((x) => { const k = x.day >= a && x.day <= b && x.logs && x.logs.wk; if (k && k.done && k.done[d.id] && !(out && out.at > k.done[d.id])) out = Object.assign({ at: k.done[d.id] }, (k.fb || {})[d.id]); });
    return out;
}
const doneOf = (d) => { const q = qlOf(); return q.done && q.done[d.id] ? Object.assign({ at: q.done[d.id], own: 1 }, (q.fb || {})[d.id]) : cliDone(d); };
const exDone = (e) => { if (e.x) return false; for (let i = 1; i <= sets(e); i++) if (!val(e.id, i)) return false; return true; };
const fin = (d) => !!doneOf(d) || (d.ex.some((e) => !e.x) && d.ex.every((e) => e.x || exDone(e))); /* đã xong: bấm hoàn thành hoặc ghi đủ mọi set */
function count(d) {
    let done = 0, all = 0, vol = 0, up = 0;
    d.ex.forEach((e) => { let better = false;
        for (let i = 1; i <= sets(e); i++) { all++; const v = val(e.id, i); if (!v) continue; done++;
            const k = kgN(v), l = last(e, i), lk = l ? kgN(l.v) : null; vol += (k || 0) * (parseInt(repAt(e.id, i, vw), 10) || parseInt(e.r, 10) || 0);
            if (k != null && lk != null && k > lk) better = true; }
        if (better) up++; });
    return { done, all, vol, up };
}
/* Buổi nên tập tiếp: đứng sau buổi xong gần nhất, hết thì quay lại buổi bỏ qua. Xong cả tuần thì null */
function next() {
    let at = -1, t = -1; L.forEach((d, i) => { if (!fin(d)) return; const x = (doneOf(d) || {}).at || 0; if (x >= t) { t = x; at = i; } });
    return L.slice(at + 1).concat(L.slice(0, at + 1)).find((d) => !fin(d)) || null;
}

/* ---- Vẽ ---- */
const name = (d) => 'Buổi ' + d.no + (d.ca ? ' · Ca ' + d.ca : '');
const seg = (act, opts, v) => { const at = opts.findIndex((o) => o[0] === v), f = segFrom && segFrom.a === act && segFrom.at !== at ? segFrom.at * 100 + '%' : ''; if (f) segFrom = '';
    return '<div class="seg' + (f ? ' slide' : '') + '" style="--n:' + opts.length + ';--to:' + at * 100 + '%' + (f ? ';--from:' + f : '') + '"><i aria-hidden="true"></i>' + opts.map((o, i) => '<button type="button" data-qa="' + act + '" data-v="' + esc(o[0]) + '" data-from="' + at + '" aria-pressed="' + (i === at) + '" class="' + (i === at ? 'on' : '') + '">' + o[1] + '</button>').join('') + '</div>'; };
function barHtml() {
    const c0 = cur(), nx = next(), nos = [...new Set(L.map((d) => d.no))];
    return nos.length < 2 ? '' : nos.map((no) => {
        const G = L.filter((d) => d.no === no), on = G.includes(c0), dd = G.map(fin), c = G.map(count), n = dd.filter(Boolean).length;
        const set = c.reduce((t, x) => t + x.done, 0), at = Math.max(0, ...G.map((d) => (doneOf(d) || {}).at || 0)), open = on ? c0 : G[dd.indexOf(false)] || G[0];
        const st = n === G.length ? '✓ ' + (at ? rhT(localYMD(new Date(at)) === localYMD(new Date()) ? 'Nay|Today' : DOW[new Date(at).getDay()]) : rhT('Đủ|Done')) : n ? n + '/' + G.length + rhT(' ca| shifts') : set ? set + '/' + c.reduce((t, x) => t + x.all, 0) + rhT(' set| sets') : G.reduce((t, d) => t + d.ex.length, 0) + rhT(' bài| ex.');
        return '<button type="button" class="wk-d' + (on ? ' on' : '') + (!on && G.includes(nx) ? ' next' : '') + '" data-qa="day" data-v="' + esc(open.id) + '" aria-pressed="' + on + '"><b data-no-tr>' + rhT('Buổi|Day') + ' ' + no + '</b><span>' + esc(open.t) + '</span><em data-no-tr class="' + (n === G.length ? 'dn' : '') + '">' + st + '</em><u aria-hidden="true">' +
            G.map((d, i) => '<i style="--p:' + (dd[i] ? 100 : c[i].all ? Math.round(c[i].done / c[i].all * 100) : 0) + '%"></i>').join('') + '</u></button>';
    }).join('');
}
function caHtml() { const d = cur(), G = L.filter((x) => x.no === d.no); return G.length < 2 ? '' : seg('ca', G.map((x, i) => [x.id, 'Ca ' + (x.ca || i + 1) + (fin(x) ? ' ✓' : '')]), d.id); }
function headHtml(d) {
    const c = count(d), pct = c.all ? Math.round(c.done / c.all * 100) : 0;
    return '<div class="row"><div style="min-width:0"><div class="h2" style="font-size:18px;overflow-wrap:anywhere">' + esc(d.t) + '</div><div class="note">' + d.ex.length + ' bài · ' + c.all + ' set</div></div><div class="eaten" style="white-space:nowrap">' + c.done + '<small> / ' + c.all + ' set</small></div></div><div class="bar"><i style="width:' + pct + '%"></i></div>';
}
const meta = (e) => (e.x ? Number(e.s) || 1 : sets(e)) + ' set × ' + (e.r || '?') + (/s$/.test(e.r || '') ? '' : ' reps') + (e.rir ? ' · ' + e.rir : '') + (e.rest ? ' · nghỉ ' + e.rest : '');
function prevHtml(e, sn) {
    const l = last(e, sn), v = kgN(val(e.id, sn)); if (!l) return '';
    const p = kgN(l.v), df = p != null && v != null ? Math.round((v - p) * 100) / 100 : 0;
    return '<span data-no-tr>' + esc(p != null ? kgS(p) + ' kg' : l.v) + (l.r ? ' ×' + esc(l.r) : '') + '</span>' + (df ? '<em class="' + (df > 0 ? 'up' : 'dn') + '">' + (df > 0 ? '+' : '−') + kgS(Math.abs(df)) + ' kg</em>' : '');
}
const snHtml = (e, sn) => { const i = impAt(e.id, sn, vw); return sn + (i ? '<i class="fa-solid fa-mobile-screen" title="Khách tự ghi"></i>' : ''); };
/* Mốc của bánh xe chọn nhanh: số trong ô > lần trước > set trên. Không có mốc hoặc ghi chữ (BW) thì ẩn nút */
function refOf(e, sn) {
    const v = val(e.id, sn); if (v) return kgN(v) == null ? null : { kg: kgN(v), t: 'Đang điền' };
    const l = last(e, sn); if (l) return kgN(l.v) == null ? null : { kg: kgN(l.v), t: 'Lần trước', r: l.r };
    for (let i = sn - 1; i > 0; i--) { const u = kgN(val(e.id, i)); if (u != null) return { kg: u, t: 'Set trước', r: repAt(e.id, i, vw) }; }
    return null;
}
function rowHtml(e, sn) {
    const v = val(e.id, sn), l = last(e, sn), txt = l && kgN(l.v) == null, a = ' data-id="' + esc(e.id) + '" data-sn="' + sn + '"';
    return '<div class="wt-g' + (v ? ' on' : '') + '" data-row="' + esc(e.id) + '|' + sn + '"><div class="wt-s">' + snHtml(e, sn) + '</div><div class="wt-p">' + prevHtml(e, sn) + '</div>' +
        '<div class="wt-k"><input data-qk="w"' + a + ' type="text" inputmode="' + (txt ? 'text' : 'decimal') + '" maxlength="12" enterkeyhint="done" autocomplete="off" aria-label="Số kg set ' + sn + '" placeholder="' + (l ? esc(kgN(l.v) != null ? kgS(kgN(l.v)) : l.v) : '') + '" value="' + esc(v.replace('.', ',')) + '"><button type="button" class="wt-pk" data-qa="pick"' + a + ' aria-label="Chọn nhanh số kg và reps, set ' + sn + '"' + (refOf(e, sn) ? '' : ' hidden') + '>' + I_WAND + '</button></div>' +
        '<input data-qk="r"' + a + ' type="text" inputmode="numeric" maxlength="4" enterkeyhint="done" autocomplete="off" aria-label="Số reps set ' + sn + '" placeholder="' + esc(String(e.r || '').slice(0, 6)) + '" value="' + esc(repAt(e.id, sn, vw)) + '">' +
        '<button type="button" class="wt-ok" data-qa="ok"' + a + ' aria-pressed="' + !!v + '" aria-label="Xong set ' + sn + '">' + I_CHECK + '</button></div>';
}
function exHtml(e, k) {
    const n = sets(e), all = Array.from({ length: n }, (_, i) => i + 1), vid = /^https?:\/\//i.test(e.v || '') ? e.v : '';
    return '<div class="wt-ex' + (exDone(e) ? ' done' : '') + '"><div class="wt-top"><div class="wt-code" data-no-tr>' + code(e, k) + '</div><div class="wt-n"><span data-no-tr>' + esc(e.n) + '</span><div class="wt-m">' + esc(meta(e)) + '</div></div>' +
        (vid ? '<a class="wt-vid" href="' + esc(vid) + '" target="_blank" rel="noopener" aria-label="Xem video hướng dẫn">' + I_PLAY + 'Video</a>' : '') + '</div>' +
        (e.note ? '<div class="wt-note"><b>HLV dặn:</b> <span>' + esc(e.note) + '</span></div>' : '') +
        (e.x ? '' : (e.f && !all.some((i) => last(e, i)) ? '<div class="note">Làm mới, ghi lại từ đầu</div>' : '') +
            '<div class="wt-g hd"><span>Set</span><span>Lần trước</span><span>Kg</span><span>Reps</span><span>Xong</span></div>' + all.map((i) => rowHtml(e, i)).join('') +
            (all.some((i) => val(e.id, i) || last(e, i)) ? '' : '<button type="button" class="wt-bw" data-qa="bw" data-id="' + esc(e.id) + '">Bài này không dùng tạ</button>')) + '</div>';
}
function endHtml(d) {
    const at = doneOf(d), fb = (qlOf().fb || {})[d.id] || {};
    if (!at) return '<div class="h2">Buổi tập thấy thế nào?</div><div class="pills">' + [1, 2, 3, 4].map((n) => '<button type="button" data-qa="feel" data-v="' + n + '" class="' + (fb.e === n ? 'on' : '') + '">' + FEEL[n] + '</button>').join('') + '</div><div class="field"><label class="lbl" for="qkNote">Ghi chú buổi tập</label><textarea id="qkNote" data-qk="note" maxlength="400" placeholder="Ví dụ: set cuối hơi đuối, vai phải hơi đau…">' + esc(fb.note || '') + '</textarea></div><button type="button" class="btn block" data-qa="done">Hoàn thành buổi tập</button><div class="msg" id="qkMsg"></div>';
    const c = count(d), nx = next();
    return '<div class="row" style="justify-content:flex-start;gap:12px"><div style="width:44px;height:44px;border-radius:50%;background:var(--acc2);color:var(--on2);display:flex;align-items:center;justify-content:center;flex:none">' + I_CHECK + '</div><div><div class="h2" style="font-size:17px">Đã xong buổi tập!</div><div class="note">' + (at.own ? 'Đã lưu lúc ' : 'Khách ghi lúc ') + new Date(at.at).toTimeString().slice(0, 5) + '</div></div></div>' +
        '<div class="wt-sum"><div><b>' + c.done + '/' + c.all + '</b>Set đã ghi</div><div><b>' + Math.round(c.vol).toLocaleString('vi-VN') + '</b>Tổng kg đã nâng</div><div><b>' + c.up + '</b>Bài tăng tạ</div></div>' +
        (at.e || at.note ? '<div class="log">' + (at.e ? '<b>' + FEEL[at.e] + '</b>' : '') + (at.e && at.note ? ' · ' : '') + (at.note ? '<span data-no-tr>' + esc(at.note) + '</span>' : '') + '</div>' : '') +
        (nx ? '<button type="button" class="btn block" data-qa="go" data-v="' + esc(nx.id) + '">Tiếp theo: ' + name(nx) + '</button>' : '') +
        (at.own ? '<button type="button" class="btn ghost" data-qa="edit">Sửa cảm nhận, ghi chú</button>' : '');
}
/* Cả plan: mọi buổi trên 1 trang, chỉ để xem. Mỗi buổi 1 bảng; cột Nghỉ, Video chỉ có khi buổi đó có dữ liệu */
const setsN = (d) => d.ex.reduce((t, e) => t + sets(e), 0), code = (e, i) => esc(String(e.c || '').trim().slice(0, 3) || i + 1);
function allHtml() {
    return '<div class="card"><div class="h2" style="font-size:18px">Toàn bộ plan tập</div><div class="wt-sum"><div><b>' + L.length + '</b>Số buổi</div><div><b>' + L.reduce((t, d) => t + d.ex.length, 0) + '</b>Số bài</div><div><b>' + L.reduce((t, d) => t + setsN(d), 0) + '</b>Số set</div></div>' +
        (L.length > 1 ? '<div class="wa-ix">' + L.map((d) => '<button type="button" data-qa="jump" data-v="' + esc(d.id) + '"><span><small>' + name(d) + '</small><b>' + esc(d.t) + '</b></span><em data-no-tr>' + d.ex.length + rhT(' bài| ex.') + '</em><em data-no-tr>' + setsN(d) + rhT(' set| sets') + '</em><em aria-hidden="true">›</em></button>').join('') + '</div>' : '') +
        '</div><div class="qk-x">' + L.map(tblHtml).join('') + '</div>';
}
function tblHtml(d) {
    const link = (e) => /^https?:\/\//i.test(e.v || '') ? e.v : '', rest = d.ex.some((e) => e.rest), vid = d.ex.some(link), at = (doneOf(d) || {}).at;
    return '<div class="card wa-s" data-day="' + esc(d.id) + '"><div class="row wa-h" style="align-items:flex-start"><div style="min-width:0"><div class="note" style="font-weight:700">' + name(d) + '</div><div class="h2" style="font-size:17px;overflow-wrap:anywhere">' + esc(d.t) + '</div><div class="note">' + d.ex.length + ' bài · ' + setsN(d) + ' set</div></div>' + (fin(d) ? '<span class="ml-now" data-no-tr>✓ ' + (at ? progDM(new Date(at)) : rhT('Đủ|Done')) + '</span>' : '') + '</div>' +
        '<table class="wa-t"><thead data-no-tr><tr><th class="i">#</th><th class="n">' + rhT('Bài tập|Exercise') + '</th><th class="s">' + rhT('Set|Sets') + '</th><th class="r">Reps</th>' + (rest ? '<th class="z">' + rhT('Nghỉ|Rest') + '</th>' : '') + (vid ? '<th class="v">Video</th>' : '') + '</tr></thead>' +
        d.ex.map((e, i) => '<tbody><tr><td class="i" data-no-tr>' + code(e, i) + '</td><td class="n" data-no-tr>' + esc(e.n) + '</td><td class="s">' + (e.x ? Number(e.s) || 1 : sets(e)) + '</td><td class="r"><span>' + esc(e.r || '?') + '</span>' + (e.rir ? '<small>' + esc(e.rir) + '</small>' : '') + '</td>' + (rest ? '<td class="z">' + esc(e.rest || '–') + '</td>' : '') +
            (vid ? '<td class="v">' + (link(e) ? '<a class="wt-vid" href="' + esc(link(e)) + '" target="_blank" rel="noopener" aria-label="Xem video hướng dẫn">' + I_PLAY + '</a>' : '') + '</td>' : '') + '</tr>' +
            (e.note ? '<tr class="nt"><td></td><td colspan="' + (3 + rest + vid) + '"><b>HLV dặn:</b> <span>' + esc(e.note) + '</span></td></tr>' : '') + '</tbody>').join('') + '</table></div>';
}
/* Thanh gạt Từng buổi | Cả plan */
function head(box) { box.innerHTML = '<div class="qk" style="flex:1">' + seg('view', [['', 'Từng buổi'], ['1', 'Cả plan']], progDayPick ? '' : '1') + '</div>'; box.classList.remove('hidden'); }
/* Trả về false khi chưa có plan */
function render(wrap) {
    const wk = progWk(), fresh = cid !== selectedProgOwnerId, first = !cid; cid = selectedProgOwnerId; vw = wk.viewingWeek; minW = Math.max(1, wk.currentWeek - 3);
    L = shareWorkoutList(cid); if (!L.length) return false;
    /* vừa đổi khách: mở sẵn buổi đang ghi dở, không có thì buổi nên tập tiếp. Vừa mở app thì giữ buổi đang xem lần trước.
       Số khách ghi tải về sau vài giây nên còn chọn lại tới khi HLV bấm vào bảng (auto) */
    if (fresh) { sel = ''; auto = !first || progDayPick === 1; }
    if (auto && progDayPick) { const c = L.filter((d) => !fin(d) && count(d).done).pop() || next(); if (c) { sel = c.id; progDayPick = c.no; } }
    if (progDayPick) if (cur().no !== progDayPick || !L.some((d) => d.id === sel)) sel = (L.find((d) => d.no === progDayPick && !fin(d)) || L.find((d) => d.no === progDayPick) || L[0]).id;
    if (!progDayPick) { wrap.innerHTML = '<div class="qk"><div class="qk-b">' + allHtml() + '</div></div>'; return true; }
    const d = cur(), nos = new Set(L.map((x) => x.no)).size, cols = nos > 6 ? Math.ceil(nos / 2) : Math.max(nos, 3); progDayPick = d.no;
    wrap.innerHTML = '<div class="qk"><div class="qk-b"><div class="wk-ds' + (cols === 6 ? ' n6' : '') + '" id="qkBar" style="--c:' + cols + '">' + barHtml() + '</div><div id="qkCa">' + caHtml() + '</div><div class="card" id="qkHead">' + headHtml(d) + '</div><div class="qk-x">' + d.ex.map(exHtml).join('') +
        '</div><div class="card" id="qkEnd">' + endHtml(d) + '</div><div class="note" style="text-align:center">Số tạ tự lưu và vào thẳng bảng Tăng tạ.</div></div></div>';
    return true;
}
const redraw = () => { const y = scrollY; renderProgression(); scrollTo(0, y); };
/* Chỉ vẽ lại đúng dòng vừa ghi, để bàn phím không bị đóng */
function paint(id, sn) {
    const e = exOf(id), d = cur(), row = [...document.querySelectorAll('#tab4 [data-row]')].find((x) => x.dataset.row === id + '|' + sn); if (!e) return;
    if (row) {
        const v = val(id, sn); row.classList.toggle('on', !!v); row.querySelector('.wt-p').innerHTML = prevHtml(e, sn); row.querySelector('.wt-s').innerHTML = snHtml(e, sn); row.querySelector('.wt-ok').setAttribute('aria-pressed', !!v);
        [['w', v.replace('.', ',')], ['r', repAt(id, sn, vw)]].forEach(([k, t]) => { const i = row.querySelector('[data-qk="' + k + '"]'); if (i !== document.activeElement || k === 'w') i.value = t; });
        const card = row.closest('.wt-ex'), bw = card.querySelector('.wt-bw'); card.classList.toggle('done', exDone(e)); if (bw && v) bw.remove();
        card.querySelectorAll('.wt-pk').forEach((b) => { b.hidden = !refOf(e, +b.dataset.sn); });
    }
    $q('#qkHead').innerHTML = headHtml(d); $q('#qkBar').innerHTML = barHtml(); if (doneOf(d)) $q('#qkEnd').innerHTML = endHtml(d);
}

/* ---- Ghi ---- */
function setRep(id, sn, r) { const R = qlEdit().r, o = R[id] || (R[id] = {}); if (r) o[sn] = r; else delete o[sn]; if (!Object.keys(o).length) delete R[id]; }
/* Ghi 1 set. Lần đầu có số: điền reps theo plan (nếu plan là 1 con số) và chạy giờ nghỉ. r: reps chọn từ bánh xe */
function put(id, sn, v, r) {
    const e = exOf(id); if (!e) return; const had = val(id, sn), k = kgN(v); v = String(v).trim().slice(0, 12);
    if (k != null && /^[\d.,\s]+(kg)?$/i.test(v)) v = String(Math.min(999, Math.round(k * 100) / 100));
    if (r) setRep(id, sn, r); else if (!v) setRep(id, sn, ''); else if (!had && !repAt(id, sn, vw) && /^\d+$/.test(String(e.r).trim())) setRep(id, sn, String(e.r).trim());
    progUpdateWeight(id, vw, sn, v); if (v && !had && vw === progWk().currentWeek) restStart(e.rest); paint(id, sn);
}
let chg = { k: '', at: 0 };
document.addEventListener('change', (ev) => {
    const el = ev.target, k = el.dataset && el.dataset.qk; if (!k || k === 'note') return; auto = false; const id = el.dataset.id, sn = +el.dataset.sn;
    if (k === 'r') { const keep = repAt(id, sn, vw), r = el.value.replace(/\D/g, '').slice(0, 3); if (r !== keep) { setRep(id, sn, r); taSnap(cid); saveState(); } return paint(id, sn); }
    chg = { k: id + '|' + sn, at: Date.now() }; put(id, sn, el.value);
});
document.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && !ev.isComposing && ev.target.dataset && /^[wr]$/.test(ev.target.dataset.qk || '')) ev.target.blur(); });
let noteT = 0;
document.addEventListener('input', (ev) => { if (ev.target.id !== 'qkNote') return; const q = qlEdit().fb, id = cur().id; (q[id] || (q[id] = {})).note = ev.target.value.trim(); clearTimeout(noteT); noteT = setTimeout(saveState, 600); });
document.addEventListener('click', (ev) => {
    const b = ev.target.closest && ev.target.closest('#tab4 [data-qa]'); if (!b) return; auto = false;
    const a = b.dataset.qa, v = b.dataset.v, id = b.dataset.id, sn = +b.dataset.sn, d = cur();
    if (b.dataset.from) segFrom = { a, at: +b.dataset.from };
    if (a === 'view') return progPickDay(v ? 0 : (d && d.no) || 1);
    if (a === 'day' || a === 'ca' || a === 'go') { sel = v; progDayPick = cur().no; redraw(); selSave(); if (a === 'go') $q('#qkHead').scrollIntoView({ block: 'center' }); return; }
    if (a === 'jump') { const c = [...document.querySelectorAll('#tab4 .wa-s')].find((x) => x.dataset.day === v); if (c) c.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' }); return; }
    if (a === 'pick') return pick(id, sn, b);
    if (a === 'bw') return put(id, 1, 'BW');
    if (a === 'ok') {
        const e = exOf(id); restBeep.unlock();
        if (chg.k === id + '|' + sn && Date.now() - chg.at < 600) return; /* vừa gõ số rồi bấm ✓: ô đã được ghi lúc rời ô nhập */
        if (val(id, sn)) return put(id, sn, ''); /* bấm lại = bỏ ghi set này */
        const l = last(e, sn), up = sn > 1 ? val(id, sn - 1) : ''; if (l || up) return put(id, sn, l ? l.v : up); /* ô trống: lấy lần trước, chưa có thì lấy set vừa ghi */
        return pick(id, sn, b, true); /* bài chưa có số nào: mở bánh xe chọn, không bật bàn phím */
    }
    const q = qlEdit();
    if (a === 'feel') { const f = q.fb[d.id] || (q.fb[d.id] = {}); f.e = f.e === +v ? 0 : +v; b.parentElement.querySelectorAll('button').forEach((x) => x.classList.toggle('on', +x.dataset.v === f.e)); return saveState(); }
    if (a === 'done') {
        if (!count(d).done) { const m = $q('#qkMsg'); m.className = 'msg err'; m.textContent = 'Ghi ít nhất 1 set trước khi hoàn thành.'; return; }
        q.done[d.id] = Date.now(); restStop();
    }
    if (a === 'edit') delete q.done[d.id];
    saveState(); redraw(); $q('#qkEnd').scrollIntoView({ block: 'center' });
});

/* ---- Chọn nhanh: bánh xe kg + số lẻ + reps, chạm ngoài = chốt (giống trang khách) ---- */
function pick(id, sn, btn, fresh) { /* fresh: chưa có mốc, bắt đầu từ 20 kg (thanh đòn), chạm ra ngoài khi chưa chọn gì thì không ghi */
    const e = exOf(id); if (document.activeElement) document.activeElement.blur(); /* số đang gõ dở được lưu trước */
    const ref = e && (refOf(e, sn) || (fresh && { kg: 20, t: 'Chọn số kg', n: 1 })); if (!ref) return;
    const IH = 44, FR = [0, .25, .5, .75], base = Math.floor(ref.kg), lo = Math.max(0, base - (ref.n ? 20 : 10)), seq = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
    const sec = /s$/i.test(String(e.r || '').trim()), rp = parseInt(repAt(id, sn, vw) || ref.r || e.r, 10); /* bài tính giây thì không có cột reps */
    const cols = [{ a: seq(lo, base + (ref.n ? 180 : 10)), f: (k) => k + '<small> kg</small>', at: base - lo }, { a: FR, f: (k) => '+' + kgS(k), at: Math.round((ref.kg - base) * 4) % 4 }];
    if (!sec) { const a = seq(1, Math.max(30, (rp || 0) + 5)); cols.push({ a, f: (k) => k + '<small> reps</small>', at: (rp > 0 ? rp : 10) - 1 }); }
    const at = btn.getBoundingClientRect(), w = Math.min(innerWidth - 16, sec ? 250 : 330), h = 280, clamp = (v, m) => Math.max(8, Math.min(m, v));
    const ov = document.createElement('div'); ov.className = 'qk qp-ov';
    ov.innerHTML = '<div class="qp" role="dialog" aria-label="Chọn nhanh" style="width:' + w + 'px;left:' + clamp(at.left + at.width / 2 - w / 2, innerWidth - w - 8) + 'px;top:' + clamp(at.top + at.height / 2 - h / 2, innerHeight - h - 8) + 'px">' +
        '<div class="qp-cap"><span>' + ref.t + (ref.n ? '' : ' <b>' + kgS(ref.kg) + '</b>') + '</span><span class="qp-d"></span></div>' +
        '<div class="qp-body' + (sec ? ' two' : '') + '"><i class="qp-hl"></i>' + cols.map((c) => '<div class="qp-l" data-no-tr>' + c.a.map((k) => '<div>' + c.f(k) + '</div>').join('') + '</div>').join('') + '</div></div>';
    document.body.appendChild(ov);
    const d = ov.querySelector('.qp-d'), kg = () => cols[0].a[cols[0].at] + FR[cols[1].at];
    let moved = false;
    const cap = () => { if (ref.n) return; const x = Math.round((kg() - ref.kg) * 100) / 100; d.textContent = x ? (x > 0 ? '+' : '−') + kgS(Math.abs(x)) + ' kg' : ref.t === 'Lần trước' ? '= lần trước' : ''; d.className = 'qp-d' + (x > 0 ? ' up' : x < 0 ? ' dn' : ''); };
    const close = (save) => {
        if (ov.classList.contains('out')) return; ov.classList.add('out'); setTimeout(() => ov.remove(), 200); document.removeEventListener('keydown', key);
        if (!save) return;
        restBeep.unlock(); put(id, sn, String(kg()), sec ? '' : String(cols[2].a[cols[2].at]));
    };
    const key = (ev) => { if (ev.key === 'Escape') close(false); if (ev.key === 'Enter') { ev.preventDefault(); close(true); } };
    ov.querySelectorAll('.qp-l').forEach((list, ci) => {
        const c = cols[ci], items = [...list.children], to = (i) => list.scrollTo({ top: Math.max(0, Math.min(items.length - 1, i)) * IH, behavior: 'smooth' });
        const paint = () => { const p = list.scrollTop / IH, k = Math.max(0, Math.min(items.length - 1, Math.round(p)));
            items.forEach((el, i) => { const q = i - p; if (Math.abs(q) > 4) return; el.style.transform = 'rotateX(' + -q * 20 + 'deg) scale(' + (1 - Math.min(1, Math.abs(q) / 3) * .12) + ')'; el.style.opacity = 1 - Math.min(1, Math.abs(q) / 3) * .7; });
            if (k !== c.at) { c.at = k; moved = true; if (navigator.vibrate) navigator.vibrate(4); cap(); } };
        list.scrollTop = c.at * IH; paint();
        list.addEventListener('scroll', () => requestAnimationFrame(paint), { passive: true });
        /* bấm số đang nằm giữa = chốt và đóng; bấm số khác thì cuộn tới số đó */
        let drag = false, acc = 0;
        list.addEventListener('click', (ev) => { const i = items.indexOf(ev.target.closest('.qp-l>div')); if (i < 0 || drag) return; if (i === c.at) close(true); else to(i); });
        /* chuột: mỗi nấc lăn = 1 số, hoặc nhấn giữ kéo */
        list.addEventListener('wheel', (ev) => { ev.preventDefault(); acc += ev.deltaMode ? ev.deltaY * 50 : ev.deltaY; if (Math.abs(acc) >= 50) { to(c.at + Math.sign(acc)); acc = 0; } }, { passive: false });
        list.addEventListener('mousedown', (ev) => { const y = ev.clientY, st = list.scrollTop; ev.preventDefault(); drag = false; list.style.scrollSnapType = 'none';
            const mv = (m) => { if (Math.abs(m.clientY - y) > 4) drag = true; if (drag) list.scrollTop = st - (m.clientY - y); };
            const up = () => { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); if (drag) to(Math.round(list.scrollTop / IH)); setTimeout(() => { list.style.scrollSnapType = ''; }, 300); };
            document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up); });
    });
    cap(); document.addEventListener('keydown', key);
    ov.addEventListener('click', (ev) => { if (ev.target === ov) close(!ref.n || moved); }); /* chạm ra ngoài = chốt, giống app HLV */
    ['touchstart', 'touchmove', 'touchend', 'pointerdown'].forEach((n) => ov.addEventListener(n, (ev) => ev.stopPropagation(), { passive: true })); /* không kéo theo thao tác vuốt chuyển mục của trang */
}

/* ---- Đồng hồ nghỉ giữa set (giống trang khách): đếm theo giờ thật, để yên 5 giây thì gọn thành hình tròn ---- */
let REST = null;
const TB_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7.5 4.9v14.2a1 1 0 0 0 1.5.86l11.6-7.1a1 1 0 0 0 0-1.72L9 4.04a1 1 0 0 0-1.5.86Z"/></svg>';
const TB_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4.5" width="4.2" height="15" rx="1.4"/><rect x="13.8" y="4.5" width="4.2" height="15" rx="1.4"/></svg>';
const TB_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
const TB_IC = '<svg class="tb-ic" viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M15 3.5h10M20 4v4M32 9.5l2.6 2.6" stroke="#4a9bff" stroke-width="4" stroke-linecap="round"/><circle cx="20" cy="23" r="14" fill="rgba(74,155,255,.12)" stroke="#a9d0ff" stroke-width="2"/><path d="M20 14.5V22" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/></svg>';
function restSec(t) {
    const s = String(t || '').toLowerCase(), n = (s.match(/\d+(?:[.,]\d+)?/g) || []).map((x) => parseFloat(x.replace(',', '.')));
    if (!n.length) return 0;
    if (/\d\s*[:]\s*\d/.test(s)) return n[0] * 60 + n[1];
    const x = n[n.length - 1]; return Math.min(900, Math.round(/ph|min|m\b|'/.test(s) || x <= 10 ? x * 60 : x));
}
const restBeep = { ctx: null,
    unlock() { try { if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)(); if (this.ctx.state === 'suspended') this.ctx.resume(); } catch (e) {} },
    play() { try { const c = this.ctx; if (!c) return; [0, 0.25].forEach((t) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(0.2, c.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + t + 0.2); o.connect(g); g.connect(c.destination); o.start(c.currentTime + t); o.stop(c.currentTime + t + 0.21); }); } catch (e) {} } };
function restStart(t) {
    const s = restSec(t); if (!s) return; restStop();
    const el = document.createElement('div'); el.className = 'qk wt-tm'; el.setAttribute('role', 'timer');
    el.innerHTML = '<i></i><em class="rg"></em>' + TB_IC + '<div class="t"><span>' + 'Nghỉ giữa set' + '</span><b></b></div><button class="tb tb-s" data-rt="-15">−15</button><button class="tb tb-s" data-rt="15">+15</button><button class="tb tb-p" data-rt="p" aria-label="Dừng">' + TB_PAUSE + '</button><button class="tb tb-x" data-rt="x" aria-label="Bỏ qua">' + TB_X + '</button>';
    el.addEventListener('click', (ev) => { const b = ev.target.closest('[data-rt]'); if (!b || !REST) return; if (b.dataset.rt === 'x') return restStop(); if (b.dataset.rt === 'p') return restPause(b); if (REST.left != null) REST.left = Math.max(1000, REST.left + b.dataset.rt * 1000); REST.end += b.dataset.rt * 1000; REST.all = Math.max(REST.all, restLeft() / 1000); restTick(); });
    /* nằm ngay trên menu đáy; màn ngang thì né menu bên trái / phải */
    const n = document.getElementById('appNav'), m = n && n.getBoundingClientRect();
    if (m && m.width > m.height) el.style.setProperty('--tb', Math.max(12, innerHeight - m.top + 8) + 'px'); else if (m && m.width) el.style[m.left < innerWidth / 2 ? 'left' : 'right'] = (m.left < innerWidth / 2 ? m.right : innerWidth - m.left) + 12 + 'px';
    document.body.appendChild(el);
    REST = { el, end: Date.now() + s * 1000, all: s, iv: setInterval(restTick, 250) }; restTick(); restMiniInit(el);
}
/* ---- Đồng hồ nghỉ thu gọn thành hình tròn: kéo thanh đi, hoặc để yên 5 giây. Chạm hình tròn = mở thanh ngay tại chỗ đó, kéo = đổi chỗ (tự nép vào mép gần nhất).
   Nhớ trên máy (pt_crm_qk_rest): r = nép bên phải, y = vị trí dọc 0..1, m = đã tự kéo gọn thì set sau hiện sẵn hình tròn. */
const RM_W = 68, RM_IDLE = 5000;
let restPos = { r: 0, y: 1, m: 0 }; try { restPos = Object.assign(restPos, JSON.parse(localStorage.getItem('pt_crm_qk_rest') || '{}')); } catch (e) {}
const restKeep = () => { try { localStorage.setItem('pt_crm_qk_rest', JSON.stringify(restPos)); } catch (e) {} };
function restPut(el, x, y) { el.style.setProperty('--rx', x + 'px'); el.style.setProperty('--ry', y + 'px'); }
/* Chỗ đậu: nép mép, tránh menu */
function restDock(el) {
    const cs = getComputedStyle(document.documentElement), sf = (k) => parseFloat(cs.getPropertyValue(k)) || 0, W = document.documentElement.clientWidth, H = innerHeight, top = H > 500 ? 60 : 8;
    let x = restPos.r ? W - RM_W - 10 - sf('--sar') : 10 + sf('--sal'), y = top + Math.max(0, Math.min(1, restPos.y)) * (H - RM_W - 12 - top);
    const hit = (q) => { const n = document.querySelector(q), b = n && n.getBoundingClientRect(); return b && b.width && x < b.right + 6 && x + RM_W > b.left - 6 && y < b.bottom + 6 && y + RM_W > b.top - 6 ? b : null; };
    const nav = hit('#appNav'); if (nav) { if (nav.width > nav.height) y = nav.top - RM_W - 8; else x = nav.left > W / 2 ? nav.left - RM_W - 8 : nav.right + 8; }
    restPut(el, x, y);
    /* thanh mở ra: trải từ chính chỗ hình tròn vào phía trong */
    const w = Math.min(440, W - 24), l = Math.max(12, Math.min(W - 12 - w, restPos.r ? x + RM_W - w : x)), n = document.querySelector('#appNav'), m = n && n.getBoundingClientRect();
    const de = m && m.width > m.height && l < m.right && l + w > m.left && y < m.bottom + 6 && y + RM_W > m.top - 6; /* thanh dài đè menu đáy thì nằm ngay trên menu */
    el.style.setProperty('--rw', w + 'px'); el.style.setProperty('--rl', l + 'px'); el.style.setProperty('--rt', (de ? m.top - RM_W - 8 : y + 2) + 'px'); el.classList.toggle('fr', !!restPos.r);
}
function restMini(on) {
    const el = REST && REST.el; if (!el) return; clearTimeout(REST.idle);
    el.classList.toggle('mini', on); el.tabIndex = on ? 0 : -1; el.setAttribute('aria-label', on ? 'Mở đồng hồ nghỉ' : restName());
    if (on) { el.classList.remove('at'); restDock(el); } else restIdle();
}
/* Hình tròn <-> thanh dài liền một khối: lúc chạy luôn vẽ dạng thanh, khung co giãn, số giờ trượt theo, các nút hiện / ẩn dần. on = thu lại */
function restMorph(on) {
    const el = REST && REST.el; if (!el || REST.stop) return;
    if (!el.animate || matchMedia('(prefers-reduced-motion:reduce)').matches) { if (!on) el.classList.add('at'); return restMini(on); }
    const b = el.querySelector('b'), t = el.querySelector('.t');
    el.classList.remove('new');
    if (on) restDock(el); else { el.classList.add('at'); restMini(false); }
    const A = { x: parseFloat(el.style.getPropertyValue('--rx')), y: parseFloat(el.style.getPropertyValue('--ry')), w: RM_W, h: RM_W, r: RM_W / 2 }; /* hình tròn */
    const z = el.getBoundingClientRect(), q = b.getBoundingClientRect(), B = { x: z.left, y: z.top, w: z.width, h: z.height, r: 18 }, right = !!restPos.r;
    const cx = q.left + q.width / 2, cy = q.top + q.height / 2, sc = 18 / parseFloat(getComputedStyle(b).fontSize), mix = (a, c, k) => a + (c - a) * k;
    t.style.width = t.offsetWidth + 'px'; el.classList.add('mv'); el.classList.toggle('fr', right);
    const KEY = ['left', 'top', 'right', 'bottom', 'width', 'height', 'border-radius'], set = (k, v) => el.style.setProperty(k, v, 'important');
    const draw = (k) => { /* k: 0 = tròn, 1 = thanh */
        const x = mix(A.x, B.x, k), y = mix(A.y, B.y, k), w = mix(A.w, B.w, k), h = mix(A.h, B.h, k);
        set('left', x + 'px'); set('top', y + 'px'); set('right', 'auto'); set('bottom', 'auto'); set('width', w + 'px'); set('height', h + 'px'); set('border-radius', mix(A.r, B.r, k) + 'px');
        const sx = right ? x + w - B.x - B.w : x - B.x, sy = y + h / 2 - B.y - B.h / 2; /* phần khung đã tự dời */
        b.style.transform = 'translate(' + (mix(A.x + A.w / 2, cx, k) - cx - sx) + 'px,' + (mix(A.y + A.h / 2, cy, k) - cy - sy) + 'px) scale(' + mix(sc, 1, k) + ')';
        el.style.setProperty('--bo', Math.max(0, Math.min(1, right ? (k - .8) / .2 : (k - .45) / .5))); el.style.setProperty('--ro', Math.max(0, 1 - k * 4));
    };
    const ms = on ? 340 : 440, t0 = performance.now(), me = REST; let raf = 0;
    const stop = REST.stop = () => { cancelAnimationFrame(raf); me.stop = null; KEY.forEach((k) => el.style.removeProperty(k)); b.style.transform = t.style.width = ''; el.classList.remove('mv'); if (on) restMini(true); };
    const step = (now) => { if (REST !== me) return; const p = Math.max(0, Math.min(1, (now - t0) / ms)); if (p >= 1) return stop();
        const e = on ? (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2) : 1 - Math.pow(1 - p, 3); draw(on ? 1 - e : e); raf = requestAnimationFrame(step); };
    draw(on ? 1 : 0); raf = requestAnimationFrame(step);
}
function restIdle() { const me = REST; clearTimeout(me.idle); me.idle = setTimeout(() => { if (REST === me && !me.over && !me.drag) restMorph(true); }, RM_IDLE); }
function restMiniInit(el) {
    let p = null, moved = false, dragEnd = 0;
    el.addEventListener('pointerdown', (e) => { if (e.button) return; const b = el.getBoundingClientRect(), mini = el.classList.contains('mini'); moved = false; p = { x: e.clientX, y: e.clientY, dx: mini ? e.clientX - b.left : RM_W / 2, dy: mini ? e.clientY - b.top : RM_W / 2 };
        addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); });
    const move = (e) => { /* nghe trên window: kéo nhanh ra khỏi thanh vẫn theo ngón tay / chuột */
        if (!p || !REST || REST.el !== el) return;
        if (!moved) { if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < 10) return; moved = REST.drag = true; if (REST.stop) REST.stop(); clearTimeout(REST.idle); el.classList.remove('new'); el.classList.add('mini', 'drag'); }
        restPut(el, Math.max(0, Math.min(innerWidth - RM_W, e.clientX - p.dx)), Math.max(0, Math.min(innerHeight - RM_W, e.clientY - p.dy)));
    };
    const up = () => {
        removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
        if (!p) return; p = null; if (!moved || !REST || REST.el !== el) return;
        const b = el.getBoundingClientRect(), top = innerHeight > 500 ? 60 : 8; el.classList.remove('drag'); REST.drag = false;
        restPos = { r: b.left + RM_W / 2 > innerWidth / 2 ? 1 : 0, y: Math.max(0, Math.min(1, (b.top - top) / (innerHeight - RM_W - 12 - top))), m: 1 }; restKeep(); restMini(true); dragEnd = Date.now();
    };
    /* bắt trước các nút: vừa kéo xong thì không tính là bấm; đang tròn thì chạm = mở (hết giờ rồi thì chạm = đóng) */
    const open = () => { if (REST && REST.over) return restStop(); restMorph(false); };
    el.addEventListener('click', (e) => { if (Date.now() - dragEnd < 350) { dragEnd = 0; e.stopPropagation(); return; } if (REST && REST.stop && !(e.target.closest('[data-rt]') && +el.style.getPropertyValue('--bo') > .5)) { e.stopPropagation(); return; } if (el.classList.contains('mini')) { e.stopPropagation(); open(); } else if (REST && !REST.over) { if (e.target.closest('.t')) { restPos.m = 1; restKeep(); restMorph(true); } else restIdle(); } }, true); /* bấm vào số giờ = thu lại */
    el.addEventListener('keydown', (e) => { if (e.target === el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (el.classList.contains('mini')) open(); } });
    restMini(!!restPos.m); el.classList.add('new');
}
addEventListener('resize', () => { if (REST && REST.el.matches('.mini,.at')) restDock(REST.el); });
/* Dừng: giữ nguyên số giây còn lại (REST.left, ms); Tiếp: đếm tiếp từ đó */
const restName = () => 'Nghỉ giữa set';
const restLeft = () => REST.left != null ? REST.left : REST.end - Date.now();
function restPause(b) {
    if (REST.left == null) REST.left = Math.max(1000, REST.end - Date.now()); else { REST.end = Date.now() + REST.left; REST.left = null; }
    const on = REST.left != null; REST.el.classList.toggle('pause', on); b.innerHTML = on ? TB_PLAY : TB_PAUSE; b.setAttribute('aria-label', on ? 'Tiếp' : 'Dừng');
    REST.el.querySelector('span').textContent = on ? 'Đang dừng' : restName(); restTick();
}
function restTick() {
    if (!REST || REST.over) return; const left = Math.max(0, Math.ceil(restLeft() / 1000));
    REST.el.querySelector('b').textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
    REST.el.querySelector('i').style.transform = 'scaleX(' + Math.min(1, left / REST.all) + ')'; REST.el.style.setProperty('--p', Math.min(1, left / REST.all));
    if (left) return;
    REST.over = true; clearInterval(REST.iv); REST.el.classList.add('end'); REST.el.querySelector('span').textContent = 'Hết giờ nghỉ, vào set tiếp!';
    REST.el.querySelectorAll('[data-rt]:not([data-rt="x"])').forEach((b) => b.remove()); REST.el.querySelector('[data-rt]').setAttribute('aria-label', 'Đóng');
    restBuzz(); restBeep.play(); const me = REST; setTimeout(() => { if (REST === me) restStop(); }, 6000);
}
/* Rung lúc hết giờ: Android rung 3 nhịp dài. iPhone không cho web rung, chỉ có tiếng "tách" nhẹ của nút gạt hệ thống (có máy bỏ qua), nên vẫn cần tiếng bíp */
function restBuzz() {
    if (navigator.vibrate) return navigator.vibrate([400, 150, 400, 150, 600]);
    if (!/iPhone|iPad|iPod/.test(navigator.userAgent)) return;
    [0, 120, 240, 600, 720, 840].forEach((t) => setTimeout(() => { const l = document.createElement('label'); l.style.display = 'none'; l.innerHTML = '<input type="checkbox" switch>'; document.head.appendChild(l); l.click(); l.remove(); }, t));
}
function restStop() { if (!REST) return; clearInterval(REST.iv); clearTimeout(REST.idle); const el = REST.el; REST = null; el.classList.add('bye'); setTimeout(() => el.remove(), 180); }

/* busy: đang gõ hoặc đang mở bánh xe thì đừng vẽ lại bảng */
return { head, render, reps, busy: () => !!document.querySelector('.qp-ov') || !!(document.activeElement && document.activeElement.dataset && document.activeElement.dataset.qk) };
})();
