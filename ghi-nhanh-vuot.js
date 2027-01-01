/* Ghi nhanh: vuốt trái / phải trên trang để đổi mục (Khách | Lịch | Tăng tạ | Check-in), giống trang khách.
   Lúc vuốt có 2 trang cùng lúc: #qsOld là bản chụp trang cũ (chỉ để nhìn), trang thật đã đổi sang mục mới và trượt vào theo ngón tay.
   Thả tay giữa chừng thì đổi trang thật về mục cũ, đúng chỗ đang xem.
   p: 0 = còn ở mục cũ, 1 = đã sang mục mới. Hai mục đều ở đầu trang thì phần trên (ô chọn khách) đứng yên, không thì cả trang cùng trượt (all).
   qsOpen: dựng 2 trang · qsPaint: vẽ theo p · qsDrop: thả tay, chạy nốt · qsDone: dọn.
   Kiểu dáng: các lớp .qs-* trong ghi-nhanh-ta.css */
(function () {
const H = document.documentElement, $ = (q) => document.querySelector(q);
const off = () => matchMedia('(prefers-reduced-motion:reduce)').matches; /* máy tắt hiệu ứng: vuốt xong mới đổi mục, không trượt */
const tabs = () => [...document.querySelectorAll('#appNav .tab-btn')].filter((b) => getComputedStyle(b).display !== 'none').map((b) => b.id.slice(4));
const curTab = () => ($('main > .tab-panel:not(.hidden)') || {}).id;
let G = null;

/* Bản chụp trang đang xem, đặt đúng chỗ đang cuộn */
function snap(panel, all) {
    const box = document.createElement('div'), pg = document.createElement('div'), hd = $('#appHeader'), bs = getComputedStyle(document.body);
    box.id = 'qsOld'; box.setAttribute('aria-hidden', 'true'); box.inert = true;
    pg.style.cssText = 'top:' + -scrollY + 'px;width:' + H.clientWidth + 'px;padding:0 ' + bs.paddingRight + ' 0 ' + bs.paddingLeft;
    let top = document.createElement('div'); top.style.cssText = 'flex:none;height:' + hd.offsetHeight + 'px';
    if (all && getComputedStyle(hd).position !== 'sticky') { top = hd.cloneNode(true); const n = top.querySelector('#appNav'); if (n) n.remove(); }
    pg.append(top);
    for (let e = hd.nextElementSibling; e; e = e.nextElementSibling) {
        if (e.tagName !== 'MAIN') { if (e.offsetHeight && getComputedStyle(e).position !== 'fixed') pg.append(e.cloneNode(true)); continue; }
        const m = e.cloneNode(false);
        [...e.children].forEach((x) => { const c = x.cloneNode(!x.classList.contains('hidden')); if (!all && x !== panel) c.style.visibility = 'hidden'; m.append(c); });
        pg.append(m);
        /* số đang hiện trong ô nhập không nằm trong mã trang nên phải chép riêng; bỏ name để ô chọn 1 trong nhiều của trang thật không bị tắt */
        const live = [...e.children].filter((x) => !x.classList.contains('hidden')).flatMap((x) => [...x.querySelectorAll('input,select,textarea')]);
        m.querySelectorAll('input,select,textarea').forEach((c, i) => { const s = live[i]; if (!s) return; c.removeAttribute('name'); if (s.type === 'checkbox' || s.type === 'radio') c.checked = s.checked; else if (s.type !== 'file') c.value = s.value; });
        break;
    }
    pg.querySelectorAll('iframe,video,script').forEach((x) => x.remove());
    box.append(pg); return box;
}
/* Đổi mục của trang thật mà chưa tính là đã sang: chưa ghi lịch sử quay lại, chưa tô menu, chưa đánh dấu đã xem check-in */
function peek(v) { switchTab.back = switchTab.peek = true; try { switchTab(v); } finally { switchTab.back = switchTab.peek = false; } }
function qsOpen(v, dir) {
    qsDone(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); /* số đang gõ dở được lưu trước khi đổi mục */
    const from = curTab(), y = scrollY, to = tabScrollY[v] || 0, all = y > 4 || to > 4, old = snap(document.getElementById(from), all);
    G = { from, v, dir, y, all, p: 0, ok: false, rel: false, old };
    H.classList.add('qs-on', 'qs-noan'); H.classList.toggle('qs-all', all);
    peek(v); scrollTo(0, to); document.body.append(old); qsPaint();
}
function qsPaint() {
    const g = G, w = innerWidth; H.style.setProperty('--qs-x', g.dir * (1 - g.p) * w + 'px'); H.style.setProperty('--qs-o', -g.dir * g.p * w + 'px');
    g.old.style.opacity = 1 - .5 * g.p;
    if (g.rel) return;
    const th = $('#navThumb'), a = $('#btn-' + g.from), b = $('#btn-' + g.v); if (!th || !a || !b) return; /* ô sáng trên menu đi theo tay */
    const mid = (k) => a[k] + (b[k] - a[k]) * g.p; th.classList.add('qs-th'); th.style.transform = 'translate(' + mid('offsetLeft') + 'px,' + mid('offsetTop') + 'px)';
}
function qsDrop(ok, sp) { /* sp: tốc độ ngón tay (px/ms), vuốt nhanh thì chạy nốt nhanh */
    const g = G, ms = Math.round(Math.max(200, Math.min(380, sp ? (ok ? 1 - g.p : g.p) * innerWidth / sp * 1.8 : 380)));
    g.rel = true; g.ok = ok; const th = $('#navThumb'); if (th) { void th.offsetWidth; th.classList.remove('qs-th'); }
    H.style.setProperty('--qs-t', ms + 'ms'); H.classList.add('qs-run'); void document.body.offsetWidth;
    if (ok) { if (navigator.vibrate) navigator.vibrate(6); navPush(); navHist = navHist.filter((t) => t !== g.from); navHist.push(g.from); navMark(g.v); } else navThumbUpdate(true);
    g.p = +ok; qsPaint(); g.t = setTimeout(qsDone, ms + 30);
}
function qsDone() {
    const g = G; if (!g) return; G = null; clearTimeout(g.t);
    if (!g.ok) { peek(g.from); scrollTo(0, g.y); navThumbUpdate(false); }
    else { if (g.from === 'tab7') ckSeenSnap = {}; if (g.v === 'tab7') { renderCheckins(); if (window.notifyAsk) notifyAsk(); } }
    g.old.remove(); H.classList.remove('qs-on', 'qs-all', 'qs-run'); ['--qs-x', '--qs-o', '--qs-t'].forEach((k) => H.style.removeProperty(k));
    const th = $('#navThumb'); if (th) th.classList.remove('qs-th');
}
/* Hết mục: trang chỉ nhích nhẹ theo tay rồi về */
function rub(x) { H.classList.add('qs-on'); H.classList.toggle('qs-run', x == null); H.style.setProperty('--qs-x', (x || 0) + 'px'); if (x == null) setTimeout(() => { if (!G && !s) { H.classList.remove('qs-on', 'qs-run'); H.style.removeProperty('--qs-x'); } }, 340); }

let s = null;
document.addEventListener('touchstart', (e) => {
    s = null; if (typeof uiWork === 'undefined' || !uiWork) return; qsDone();
    const t = e.touches[0], el = e.target, main = el.closest && el.closest('main');
    /* bỏ qua: 2 ngón, mép màn (vuốt quay lại của máy), ô nhập, thanh gạt, biểu đồ */
    if (!main || e.touches.length > 1 || t.clientX < 24 || t.clientX > innerWidth - 24 || el.closest('input,textarea,select,.lq-seg,.seg,.wk-chart,canvas')) return;
    for (let n = el; n && n !== main; n = n.parentElement) if (n.scrollWidth > n.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(n).overflowX)) return; /* khung tự cuộn ngang, vd bảng lịch tuần */
    s = { x: t.clientX, y: t.clientY, lx: t.clientX, lt: e.timeStamp, v: 0 };
    hook(el, true);
}, { passive: true });
/* Chỗ vừa chạm có thể bị vẽ lại lúc đổi mục, khi đó cử chỉ không còn báo lên document: nghe thêm ngay tại chỗ chạm. Mỗi cử chỉ chỉ xử lý 1 lần (seen) */
let held = null, seen = null;
function hook(el, on) {
    if (held) { held.removeEventListener('touchmove', move); held.removeEventListener('touchend', end); held.removeEventListener('touchcancel', end); } held = on ? el : null;
    if (on) { el.addEventListener('touchmove', move, { passive: false }); el.addEventListener('touchend', end); el.addEventListener('touchcancel', end); }
}
function move(e) {
    if (!s || seen === e) return; seen = e; const t = e.touches[0], dx = t.clientX - s.x, ax = Math.abs(dx), ay = Math.abs(t.clientY - s.y);
    if (!s.on) {
        if (e.touches.length > 1 || (ay > 10 && ay * 1.5 > ax)) { s = null; return; }
        if (ax < 10 || ax < 1.5 * ay) return;
        const T = tabs(); s.on = true; s.dir = dx < 0 ? 1 : -1; s.x0 = t.clientX; s.to = T[T.indexOf(curTab()) + s.dir];
        if (s.to && !off()) qsOpen(s.to, s.dir);
    }
    if (e.cancelable) e.preventDefault();
    const dt = e.timeStamp - s.lt; if (dt > 0) { s.v = .5 * s.v + .5 * (t.clientX - s.lx) / dt; s.lx = t.clientX; s.lt = e.timeStamp; }
    const go = Math.max(0, (s.x0 - t.clientX) * s.dir); if (off()) return;
    if (!s.to) return rub(-s.dir * 60 * (1 - Math.exp(-go / 180)));
    if (G && !G.rel) { G.p = Math.min(1, go / innerWidth); qsPaint(); }
}
function end(e) {
    hook(null, false); const q = s; s = null; if (!q || !q.on) return;
    if (off()) { if (e.type === 'touchend' && q.to && (q.x - q.lx) * q.dir > 60) navGo(q.to); return; }
    if (!q.to) return rub(null);
    if (!G || G.rel) return; const v = e.timeStamp - q.lt > 90 ? 0 : -q.v * q.dir; /* kéo quá 1/3 màn hoặc gẩy nhanh là sang; gẩy ngược lại thì thôi */
    qsDrop(e.type === 'touchend' && (v > .25 || (G.p > .33 && v > -.25)), Math.abs(v));
}
document.addEventListener('touchmove', move, { passive: false }); document.addEventListener('touchend', end, { passive: true }); document.addEventListener('touchcancel', end, { passive: true });
window.qsDone = qsDone; /* switchTab gọi khi đổi mục bằng cách khác lúc đang trượt dở */
})();
