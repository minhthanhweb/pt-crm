/* =========================================================================
   ẢNH TIẾN ĐỘ TRƯỚC / SAU (dùng chung cho app HLV index.html và trang khách client.html)
   - Ảnh nằm trong Firestore (gói miễn phí 1 GB, khoảng 6.000 ảnh, dùng chung với dữ liệu app). Xem khối "Kho ảnh" bên dưới.
     Check-in của ngày giữ đường dẫn ảnh trong logs.photos để HLV được báo có ảnh mới.
   - PTPhotos.ON = false: ẩn toàn bộ tính năng. Rules phải có khối photos / photoData thì mới gửi được ảnh
     (đã Publish 22/12/2026; dự án Firebase khác: Quản lý người dùng → Sao chép Rules).
   - Chữ mới: nhớ thêm dòng dịch vào lang-en.js.
   ========================================================================= */
(function () {
    'use strict';
    const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
    const SLOTS = [['front', 'Mặt trước'], ['side', 'Bên trái'], ['right', 'Bên phải'], ['back', 'Mặt sau']];   /* 'side' là tên cũ của bên trái, giữ nguyên để ảnh đã gửi vẫn xem được */
    const MAX_EDGE = 1280, MAX_BYTES = 150 * 1024;
    const DAY_MS = 864e5;

    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const slotName = (k) => (SLOTS.find((s) => s[0] === k) || ['', ''])[1];
    const dateOf = (day) => { const p = day.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); };
    function dayLabel(day) {
        const p = day.split('-');
        return p[2] + '/' + p[1] + (+p[0] === new Date().getFullYear() ? '' : '/' + p[0]);
    }
    const kg = (n) => (Math.round(n * 10) / 10).toFixed(1).replace('.', ',') + ' kg';

    /* ---------- Kho ảnh (Firestore) ----------
       Mỗi ảnh 2 tài liệu: shares/{mã}/photos/{tên} chỉ để liệt kê (rất nhẹ), shares/{mã}/photoData/{tên} chứa ảnh.
       Trong app, ảnh gọi bằng đường dẫn progress/{mã}/{tên}.jpg: sau này chuyển sang Firebase Storage chỉ phải sửa khối này. */
    const WAIT = 25000;       /* Firestore mất mạng thì chờ mãi không báo lỗi, nên tự đặt hạn */
    const urls = new Map();   // đường dẫn ảnh -> Promise<địa chỉ xem ảnh>
    const fire = () => import(SDK);
    const inTime = (p) => {
        let t;
        return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(Object.assign(new Error('timeout'), { code: 'unavailable' })), WAIT); })]).finally(() => clearTimeout(t));
    };
    function refs(m, path) {
        const p = path.split('/'), id = p[2].replace(/\.jpg$/, '');
        return { info: m.doc(PTPhotos.db, 'shares', p[1], 'photos', id), data: m.doc(PTPhotos.db, 'shares', p[1], 'photoData', id) };
    }
    /* Rules trên Firebase chỉ nhận tên góc front | side | back. Ảnh bên phải lưu là "side" với chữ r trước mốc giờ
       (side_r + 8 ký tự), nhờ vậy thêm góc này không phải Publish lại Rules. */
    const fileSlot = (slot, at) => (slot === 'right' ? 'side_r' : slot + '_') + at.toString(36);
    async function upload(token, day, slot, blob) {
        if (navigator.onLine === false) throw Object.assign(new Error('offline'), { code: 'unavailable' });
        const m = await fire(), at = Date.now();
        const path = 'progress/' + token + '/' + day + '_' + fileSlot(slot, at) + '.jpg';
        const r = refs(m, path), b = m.writeBatch(PTPhotos.db);
        b.set(r.info, { at });
        b.set(r.data, { jpg: m.Bytes.fromUint8Array(new Uint8Array(await blob.arrayBuffer())) });
        await inTime(b.commit());
        urls.set(path, Promise.resolve(URL.createObjectURL(blob)));
        return path;
    }
    async function read(path) {
        const m = await fire(), d = await inTime(m.getDocFromServer(refs(m, path).data));
        if (!d.exists()) throw Object.assign(new Error('not found'), { code: 'not-found' });
        return URL.createObjectURL(new Blob([d.data().jpg.toUint8Array()], { type: 'image/jpeg' }));
    }
    function url(path) {
        if (!urls.has(path)) { const p = read(path); urls.set(path, p); p.catch(() => urls.delete(path)); }
        return urls.get(path);
    }
    async function remove(path) {
        const m = await fire(), r = refs(m, path), b = m.writeBatch(PTPhotos.db);
        b.delete(r.info); b.delete(r.data);
        await inTime(b.commit());
        urls.delete(path);
    }
    /* Mọi ảnh của các link (link cũ + mới), gom theo ngày, cũ nhất trước: [{ day, shots: { front: path, ... } }] */
    async function list(tokens) {
        const m = await fire();
        const all = await inTime(Promise.all(tokens.map((t) => m.getDocsFromServer(m.collection(PTPhotos.db, 'shares', t, 'photos')))));
        return group([].concat(...all.map((r, i) => r.docs.map((d) => 'progress/' + tokens[i] + '/' + d.id + '.jpg'))));
    }
    function group(paths) {
        const days = {}, stamp = {};
        paths.forEach((path) => {
            const x = /\/(\d{4}-\d{2}-\d{2})_(front|side|back)_(r(?=[a-z0-9]{8}\.))?([a-z0-9]+)\.jpg$/.exec(path); if (!x) return;
            const slot = x[3] ? 'right' : x[2], key = x[1] + slot, at = parseInt(x[4], 36);
            if (stamp[key] >= at) return;   /* cùng ngày cùng góc: lấy ảnh gửi sau cùng */
            stamp[key] = at; (days[x[1]] = days[x[1]] || {})[slot] = path;
        });
        return Object.keys(days).sort().map((day) => ({ day, shots: days[day] }));
    }
    function errText(e) {
        const c = (e && e.code) || '';
        if (c === 'permission-denied') return 'Chưa có quyền xem ảnh. HLV cần cập nhật Rules, hoặc link đã tắt.';
        if (c === 'resource-exhausted') return 'Hôm nay đã hết lượt miễn phí của Firebase. Mai thử lại nhé.';
        return 'Không tải được ảnh. Kiểm tra mạng rồi thử lại.';
    }

    /* ---------- Nén ảnh: cạnh dài tối đa 1280px, khoảng 150 KB. Vẽ lại qua canvas nên thông tin GPS trong ảnh gốc bị bỏ ---------- */
    async function compress(file) {
        const src = URL.createObjectURL(file);
        try {
            const img = new Image(); img.src = src;
            await img.decode();
            let edge = MAX_EDGE, best = null;
            for (let round = 0; round < 3; round++) {
                const k = Math.min(1, edge / Math.max(img.naturalWidth, img.naturalHeight));
                const cv = document.createElement('canvas');
                cv.width = Math.max(1, Math.round(img.naturalWidth * k)); cv.height = Math.max(1, Math.round(img.naturalHeight * k));
                const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
                g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, cv.width, cv.height);
                for (const q of [0.82, 0.72, 0.62, 0.52]) {
                    best = await new Promise((ok) => cv.toBlob(ok, 'image/jpeg', q));
                    if (best && best.size <= MAX_BYTES) return best;
                }
                edge = Math.round(edge * 0.8);
            }
            if (!best) throw new Error('compress');
            return best;
        } finally { URL.revokeObjectURL(src); }
    }

    /* ---------- Ảnh trong trang: <img data-pp="đường dẫn"> tự tải khi cuộn tới ---------- */
    function load(img) {
        const path = img.dataset.pp;
        img.classList.remove('pp-err'); img.classList.add('pp-wait');
        const fail = () => { if (img.dataset.pp !== path) return; img.classList.remove('pp-wait'); img.classList.add('pp-err'); };
        img.onload = () => img.classList.remove('pp-wait');
        img.onerror = fail;
        url(path).then((u) => { if (img.dataset.pp === path) img.src = u; }, fail);
    }
    const seen = 'IntersectionObserver' in window ? new IntersectionObserver((list) => list.forEach((x) => { if (x.isIntersecting) { seen.unobserve(x.target); load(x.target); } }), { rootMargin: '200px' }) : null;
    function fill(root) { (root || document).querySelectorAll('img[data-pp]:not([src])').forEach((i) => (seen ? seen.observe(i) : load(i))); }
    function thumb(path, alt) { return '<img class="pp-img pp-wait" data-pp="' + esc(path) + '" alt="' + esc(alt || '') + '" aria-label="' + esc(alt || '') + '" draggable="false">'; }

    /* ---------- Màn so ảnh trước / sau ----------
       open({ title, items, weight(day) -> số | null | Promise, a, b, slot, onDelete(path) -> Promise, onClose }) */
    let V = null;
    const has = (day, slot) => { const x = V.items.find((i) => i.day === day); return x && x.shots[slot]; };
    const daysOf = (slot) => V.items.filter((i) => i.shots[slot]).map((i) => i.day);

    function open(opt) {
        close();
        V = Object.assign({ mode: 'side', cut: 50, armed: '' }, opt);
        const el = document.createElement('div');
        el.className = 'pp-ov'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Ảnh trước và sau');
        document.body.appendChild(el); V.el = el;
        el.tabIndex = -1; el.focus();
        document.documentElement.classList.add('pp-lock');
        el.addEventListener('click', onClick); el.addEventListener('change', onPick); el.addEventListener('pointerdown', onDrag);
        const last = V.items[V.items.length - 1];
        const day = V.b || (last && last.day);
        const x = V.items.find((i) => i.day === day);
        setSlot(V.slot || (x && (SLOTS.find((s) => x.shots[s[0]]) || [])[0]) || 'front', day);
        paint();
    }
    function close() {
        if (!V) return;
        const v = V; V = null;
        v.el.remove(); document.documentElement.classList.remove('pp-lock');
        if (v.onClose) v.onClose();
    }
    /* Đổi góc chụp: giữ ngày đang xem nếu ngày đó có góc này, không thì lấy ảnh đầu và ảnh cuối */
    function setSlot(slot, wantB) {
        V.slot = slot; V.zoom = null;
        const d = daysOf(slot); wantB = wantB || V.b;
        V.b = d.includes(wantB) ? wantB : d[d.length - 1];
        const before = d.filter((x) => x < V.b);
        V.a = d.includes(V.a) && V.a !== V.b ? V.a : (before.length ? d[0] : d.find((x) => x !== V.b));
        if (V.a > V.b) { const t = V.a; V.a = V.b; V.b = t; }
        V.armed = '';
    }

    function pane(day, side) {
        const name = side === 'a' ? 'Trước' : 'Sau';
        if (!day) return '<div class="pp-pane"><div class="pp-none">Cần thêm một lần chụp góc này để so.</div></div>';
        return '<div class="pp-pane"><span class="pp-tag">' + name + '</span>' + thumb(has(day, V.slot), name + ' ' + dayLabel(day)) + '</div>';
    }
    function picker(day, side) {
        if (!day) return '<div class="pp-pick"></div>';
        const days = daysOf(V.slot), path = has(day, V.slot);
        return '<div class="pp-pick"><label><span>' + (side === 'a' ? 'Trước' : 'Sau') + '</span><select data-side="' + side + '" aria-label="' + (side === 'a' ? 'Chọn ngày ảnh trước' : 'Chọn ngày ảnh sau') + '">' +
            days.map((d) => '<option value="' + d + '"' + (d === day ? ' selected' : '') + '>' + dayLabel(d) + '</option>').join('') + '</select></label><b class="pp-kg" data-kg="' + side + '"></b>' +
            (V.onDelete ? '<button type="button" class="pp-del" data-pp-act="del" data-path="' + esc(path) + '">' + (V.armed === path ? 'Bấm lần nữa để xóa hẳn' : 'Xóa ảnh') + '</button>' : '') + '</div>';
    }
    function paint() {
        const two = V.a && V.b, slide = V.mode === 'slide' && two;
        const seg = (m, t) => '<button type="button" data-pp-act="mode" data-v="' + m + '" class="' + ((slide ? 'slide' : 'side') === m ? 'on' : '') + '"' + (two ? '' : ' disabled') + '>' + t + '</button>';
        let h = '<div class="pp-top"><button type="button" class="pp-x" data-pp-act="close" aria-label="Đóng">×</button><div class="pp-title">' + esc(V.title || '') + '</div></div>';
        h += '<div class="pp-stage">';
        if (!V.b) h += '<div class="pp-none">Chưa có ảnh nào.</div>';
        else if (slide) h += '<div class="pp-slide" style="--cut:' + V.cut + '%">' + thumb(has(V.a, V.slot), 'Trước') + '<div class="pp-over">' + thumb(has(V.b, V.slot), 'Sau') + '</div><span class="pp-tag">Trước</span><span class="pp-tag pp-r">Sau</span><i class="pp-bar" role="slider" tabindex="0" aria-label="Kéo để so" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(V.cut) + '"></i></div>';
        else h += '<div class="pp-duo">' + pane(V.a, 'a') + pane(V.b, 'b') + '</div>';
        h += '</div><div class="pp-ctl"><div class="pp-seg" data-seg="mode" style="--n:2"><i class="pp-pill"></i>' + seg('side', 'Cạnh nhau') + seg('slide', 'Kéo để so') + '</div>';
        h += '<div class="pp-seg pp-angles" data-seg="slot" style="--n:' + SLOTS.length + '"><i class="pp-pill"></i>' + SLOTS.map((s) => '<button type="button" data-pp-act="slot" data-v="' + s[0] + '" class="' + (V.slot === s[0] ? 'on' : '') + '"' + (daysOf(s[0]).length ? '' : ' disabled') + '>' + s[1] + '</button>').join('') + '</div>';
        if (V.b) h += '<div class="pp-picks">' + picker(V.a, 'a') + picker(V.b, 'b') + '</div>';
        h += '<div class="pp-sum"></div></div>';
        V.el.innerHTML = h;
        V.el.querySelectorAll('.pp-seg').forEach(pillPlace);
        zoomShow(false);
        fill(V.el); paintSum();
    }
    /* ---------- Thanh chọn có ô trắng: chạm để chọn, hoặc giữ rồi kéo ngang, thả ra là chọn ô gần nhất ----------
       --n = số ô, --i = vị trí ô trắng (số lẻ khi đang kéo). V.pill nhớ vị trí cũ để ô trắng trượt tới chỗ mới sau khi vẽ lại. */
    const segBtns = (box) => [...box.querySelectorAll('button')];
    function pillPlace(box) {
        const k = box.dataset.seg, pill = box.querySelector('.pp-pill'), bs = segBtns(box), i = Math.max(0, bs.findIndex((b) => b.classList.contains('on')));
        const old = (V.pill = V.pill || {})[k];
        pill.classList.toggle('off', !!bs[i].disabled);
        if (old != null && old !== i) { pill.style.setProperty('--i', old); void pill.offsetWidth; }
        pill.classList.add('go'); pill.style.setProperty('--i', i); V.pill[k] = i;
    }
    let segEnd = 0;   /* vừa kéo xong: bỏ cú click mà trình duyệt bắn kèm */
    function segDrag(box, e) {
        const bs = segBtns(box); if (e.button || bs.filter((b) => !b.disabled).length < 2) return;
        const v = V, k = box.dataset.seg, pill = box.querySelector('.pp-pill'), from = V.pill[k], x0 = e.clientX, id = e.pointerId;
        const step = bs[1].offsetLeft - bs[0].offsetLeft, left = box.getBoundingClientRect().left + bs[0].offsetLeft;
        const at = (x) => (x - left - bs[0].offsetWidth / 2) / step;   /* ngón tay đang ở ô thứ mấy */
        const grab = Math.abs(at(x0) - from) <= 0.5 ? at(x0) - from : 0;   /* nắm trúng ô trắng thì giữ nguyên chỗ nắm */
        let pos = from, pick = from, on = false;
        const near = () => bs.reduce((m, b, i) => (!b.disabled && (m < 0 || Math.abs(i - pos) < Math.abs(m - pos)) ? i : m), -1);
        const move = (x) => {
            if (x.pointerId !== id) return;
            if (!on) { if (Math.abs(x.clientX - x0) < 6) return; on = true; pill.classList.remove('go'); box.classList.add('drag'); }
            pos = Math.max(0, Math.min(bs.length - 1, at(x.clientX) - grab)); pill.style.setProperty('--i', pos);
            const n = near(); if (n === pick) return;
            pick = n; bs.forEach((b, i) => b.classList.toggle('on', i === n)); if (navigator.vibrate) navigator.vibrate(8);
        };
        const end = (x) => {
            if (x.pointerId !== id) return;
            removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end);
            if (V !== v || !box.isConnected) return;
            if (!on) {   /* chỉ chạm: chọn luôn lúc nhấc tay, vì chạm ngay sau khi kéo thì trình duyệt hay nuốt mất click */
                const b = x.type === 'pointerup' && e.target.closest('button'); if (!b || b.disabled) return;
                segEnd = Date.now(); return choose(k, b.dataset.v);
            }
            segEnd = Date.now(); box.classList.remove('drag');
            if (x.type === 'pointercancel') pick = from;
            v.pill[k] = pos;
            if (pick === from) { bs.forEach((b, i) => b.classList.toggle('on', i === from)); return pillPlace(box); }
            choose(k, bs[pick].dataset.v);
        };
        addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
    }
    function choose(k, val) { if (k === 'mode') { V.mode = val; V.zoom = null; } else setSlot(val); paint(); }
    async function paintSum() {
        const v = V, a = V.a, b = V.b; if (!b) return;
        const w = async (d) => { try { return d && v.weight ? await v.weight(d) : null; } catch (e) { return null; } };
        const [wa, wb] = await Promise.all([w(a), w(b)]);
        if (V !== v || V.a !== a || V.b !== b) return;
        const put = (s, n) => { const e = v.el.querySelector('[data-kg="' + s + '"]'); if (e) e.textContent = n == null ? '' : kg(n); };
        put('a', wa); put('b', wb);
        const box = v.el.querySelector('.pp-sum'); if (!box || !a) return;
        const days = Math.round((dateOf(b) - dateOf(a)) / DAY_MS), df = wa != null && wb != null ? wb - wa : null;
        box.innerHTML = '<span>Cách nhau ' + days + ' ngày</span>' + (df == null ? '' : '<b>' + (df > 0 ? '+' : df < 0 ? '−' : '') + kg(Math.abs(df)) + '</b>');
    }
    function onPick(e) {
        const s = e.target.closest('select[data-side]'); if (!s || !V) return;
        V[s.dataset.side] = s.value;
        if (V.a && V.a > V.b) { const t = V.a; V.a = V.b; V.b = t; }   /* bên trái luôn là ảnh cũ hơn */
        V.armed = ''; paint();
    }
    async function onClick(e) {
        const b = e.target.closest('[data-pp-act]'); if (!b || !V || b.disabled || (b.closest('.pp-seg') && Date.now() - segEnd < 80)) return;
        const act = b.dataset.ppAct;
        if (act === 'close') return close();
        if (act === 'mode' || act === 'slot') return choose(act, b.dataset.v);
        if (act === 'del') {
            const path = b.dataset.path, v = V;
            if (V.armed !== path) { V.armed = path; return paint(); }
            b.disabled = true; b.textContent = 'Đang xóa…';
            try { await v.onDelete(path); } catch (err) { if (V === v) { v.armed = ''; paint(); v.el.querySelector('.pp-sum').innerHTML = '<span class="pp-bad">Chưa xóa được ảnh. Kiểm tra mạng rồi thử lại.</span>'; } return; }
            if (V !== v) return;
            v.items = v.items.map((i) => ({ day: i.day, shots: Object.fromEntries(Object.entries(i.shots).filter((s) => s[1] !== path)) })).filter((i) => Object.keys(i.shots).length);
            if (!v.items.length) return close();
            const s = daysOf(v.slot).length ? v.slot : SLOTS.find((x) => daysOf(x[0]).length)[0];
            setSlot(s); paint();
        }
    }
    function onDrag(e) {
        const sg = V && e.target.closest('.pp-seg'); if (sg) return segDrag(sg, e);
        const box = V && e.target.closest('.pp-slide, .pp-pane'); if (!box || e.button || !e.isPrimary) return;
        if (tapTwice(box, e)) return;
        const bar = box.querySelector('.pp-bar');
        if (V.zoom && !(bar && Math.abs(e.clientX - bar.getBoundingClientRect().left) < 28)) return zoomPan(box, e);
        if (!bar) return;
        e.preventDefault();
        const move = (x) => { const r = box.getBoundingClientRect(); setCut((x.clientX - r.left) / r.width * 100); };
        const end = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); };
        move(e); addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
    }
    /* ---------- Phóng to: chạm / nhấp đúp vào ảnh để phóng đúng chỗ đó, lần nữa thì về cỡ cũ. Đang phóng thì kéo để xem chỗ khác.
       Ảnh trước và ảnh sau luôn phóng cùng chỗ để so. V.zoom = { k: số lần, x, y: độ dời } | null ---------- */
    const ZOOM = 2.5;
    let tap = null;
    function tapTwice(box, e) {
        const t = tap, now = Date.now();
        if (t && t.box === box && !t.moved && now - t.at < 350 && Math.hypot(e.clientX - t.x, e.clientY - t.y) < 30) {
            tap = null; e.preventDefault();
            if (t.cut !== V.cut && box.matches('.pp-slide')) setCut(t.cut);   /* lần chạm đầu đã kéo vạch so theo: trả về chỗ cũ */
            zoomToggle(box, e); return true;
        }
        const me = tap = { box, x: e.clientX, y: e.clientY, at: now, cut: V.cut, moved: false };
        const move = (x) => { if (Math.hypot(x.clientX - me.x, x.clientY - me.y) > 10) me.moved = true; };
        const end = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); };
        addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
        return false;
    }
    function zoomToggle(box, e) {
        if (V.zoom) V.zoom = null;
        else {
            const r = box.getBoundingClientRect();
            if (![...box.querySelectorAll('img')].some((i) => i.naturalWidth)) return;
            V.zoom = zoomFit(box, { k: ZOOM, x: (e.clientX - r.left) * (1 - ZOOM), y: (e.clientY - r.top) * (1 - ZOOM) });
        }
        zoomShow(true);
    }
    /* Không cho kéo ảnh ra khỏi khung; chiều nào ảnh nhỏ hơn khung thì để giữa */
    function zoomFit(box, z) {
        const i = [...box.querySelectorAll('img')].find((m) => m.naturalWidth), W = box.clientWidth, H = box.clientHeight; if (!i) return z;
        const f = Math.min(W / i.naturalWidth, H / i.naturalHeight);
        const lim = (v, full, img) => { const gap = (full - img) / 2; return z.k * img <= full ? full * (1 - z.k) / 2 : Math.max(full - z.k * (gap + img), Math.min(-z.k * gap, v)); };
        return { k: z.k, x: lim(z.x, W, i.naturalWidth * f), y: lim(z.y, H, i.naturalHeight * f) };
    }
    function zoomShow(smooth) {
        const st = V.el.querySelector('.pp-stage'), z = V.zoom;
        st.classList.toggle('zoom', !!z); st.classList.toggle('glide', smooth);
        st.querySelectorAll('.pp-img').forEach((i) => { i.style.transform = z ? 'translate(' + z.x + 'px,' + z.y + 'px) scale(' + z.k + ')' : ''; });
    }
    function zoomPan(box, e) {
        e.preventDefault();
        const v = V, z = V.zoom, x0 = e.clientX, y0 = e.clientY, id = e.pointerId;
        const move = (x) => { if (x.pointerId !== id || V !== v || !V.zoom) return; V.zoom = zoomFit(box, { k: z.k, x: z.x + x.clientX - x0, y: z.y + x.clientY - y0 }); zoomShow(false); };
        const end = (x) => { if (x.pointerId !== id) return; removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); };
        addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
    }
    addEventListener('resize', () => { if (V && V.zoom) { V.zoom = null; zoomShow(false); } });   /* xoay máy: về cỡ cũ */
    function setCut(n) {
        const box = V && V.el.querySelector('.pp-slide'); if (!box) return;
        V.cut = Math.max(0, Math.min(100, n)); box.style.setProperty('--cut', V.cut + '%');
        box.querySelector('.pp-bar').setAttribute('aria-valuenow', Math.round(V.cut));
    }
    document.addEventListener('keydown', (e) => {
        if (!V) return;
        if (e.key === 'Escape') { e.stopPropagation(); close(); }
        else if (e.target.classList.contains('pp-bar') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); setCut(V.cut + (e.key === 'ArrowLeft' ? -5 : 5)); }
    });

    const css = `
.pp-img{display:block;width:100%;height:100%;object-fit:cover;-webkit-user-drag:none}
.pp-img:not([src]){visibility:visible;color:transparent}
.pp-wait{background:linear-gradient(100deg,rgba(148,163,184,.18) 30%,rgba(148,163,184,.34) 50%,rgba(148,163,184,.18) 70%) 0 0/300% 100%;animation:ppWait 1.4s linear infinite}
.pp-err{background:rgba(148,163,184,.25)}
@keyframes ppWait{from{background-position:100% 0}to{background-position:0 0}}
.pp-lock,.pp-lock body{overflow:hidden}
.pp-ov{position:fixed;inset:0;z-index:9990;display:flex;flex-direction:column;background:#0b0d10;color:#f4f5f6;font-family:inherit;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);animation:ppIn .2s ease both}
@keyframes ppIn{from{opacity:0}}
.pp-ov:focus{outline:none}
.pp-ov button,.pp-ov select{font:inherit;color:inherit;cursor:pointer}
.pp-ov button:focus-visible,.pp-ov select:focus-visible,.pp-bar:focus-visible{outline:2px solid #fff;outline-offset:2px}
.pp-top{display:flex;align-items:center;gap:8px;padding:8px 12px 8px 6px;flex:none}
.pp-x{width:44px;height:44px;border:0;background:none;font-size:28px!important;line-height:1}
.pp-title{font-size:16px;font-weight:800;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pp-stage{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:0 8px}
.pp-duo{display:grid;grid-template-columns:1fr 1fr;gap:4px;width:100%;height:100%;max-width:1100px}
.pp-pane{position:relative;min-width:0;min-height:0;overflow:hidden;border-radius:6px;background:#15181d;display:flex;align-items:center;justify-content:center}
.pp-ov .pp-img{object-fit:contain;position:absolute;inset:0}
.pp-stage .pp-img{transform-origin:0 0}.pp-stage.glide .pp-img{transition:transform .24s cubic-bezier(.3,.9,.3,1)}
.pp-pane{touch-action:manipulation;cursor:zoom-in;user-select:none;-webkit-user-select:none}
.pp-stage.zoom .pp-pane,.pp-stage.zoom .pp-slide{touch-action:none;cursor:grab}
.pp-tag{pointer-events:none;position:absolute;z-index:2;top:8px;left:8px;padding:4px 10px;border-radius:6px;background:rgba(0,0,0,.62);font-size:12px;font-weight:700}
.pp-tag.pp-r{left:auto;right:8px}
.pp-none{padding:24px;text-align:center;font-size:14px;line-height:1.5;color:#a9b0b9;max-width:260px}
.pp-slide{position:relative;height:100%;aspect-ratio:3/4;max-width:100%;overflow:hidden;border-radius:6px;background:#15181d;touch-action:none;cursor:ew-resize}
.pp-over{position:absolute;inset:0;background:#15181d;clip-path:inset(0 0 0 var(--cut))}
.pp-bar{position:absolute;z-index:3;top:0;bottom:0;left:var(--cut);width:2px;margin-left:-1px;background:#fff}
.pp-bar::after{content:"";position:absolute;top:50%;left:50%;width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:50%;box-shadow:0 2px 10px rgba(0,0,0,.4);background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40' fill='none' stroke='%23111' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M16 14l-6 6 6 6M24 14l6 6-6 6'/%3E%3C/svg%3E") center/40px}
.pp-ctl{flex:none;display:flex;flex-direction:column;gap:8px;padding:10px 12px 12px;width:100%;max-width:560px;margin:0 auto}
.pp-seg{position:relative;display:flex;gap:4px;padding:4px;border-radius:12px;background:#1c2026;touch-action:pan-y;user-select:none;-webkit-user-select:none}
.pp-pill{position:absolute;top:4px;bottom:4px;left:4px;width:calc((100% - 8px - (var(--n) - 1)*4px)/var(--n));border-radius:9px;background:#f4f5f6;transform:translateX(calc(var(--i,0)*(100% + 4px)))}
.pp-pill.go{transition:transform .24s cubic-bezier(.3,.9,.3,1)}
.pp-pill.off{opacity:.35}
.pp-seg.drag{cursor:grabbing}
.pp-seg button{position:relative;flex:1 1 0;min-width:0;-webkit-tap-highlight-color:transparent;touch-action:pan-y;transition:color .15s;min-height:40px;border:0;border-radius:9px;background:none;font-size:13px;font-weight:700;color:#b6bdc6}
.pp-seg button.on{color:#0b0d10}
.pp-angles button{padding:0 2px;white-space:nowrap}
.pp-seg button:disabled{opacity:.35;cursor:default}
.pp-picks{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.pp-pick{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:4px 8px;min-width:0}
.pp-pick label{grid-column:1/-1;display:flex;align-items:center;gap:8px;min-width:0;font-size:12px;color:#a9b0b9}
.pp-ov .pp-pick select{flex:1;min-width:0;height:44px;padding:0 10px;border:1px solid #39404a;border-radius:10px;background:#1c2026;color:#f4f5f6;font-size:15px;font-weight:700}
.pp-pick label span{display:none}
.pp-kg{font-size:14px;font-variant-numeric:tabular-nums;white-space:nowrap}
.pp-del{grid-column:2;justify-self:end;text-align:right;min-height:32px;padding:0;border:0;background:none;font-size:12px!important;font-weight:600;color:#ff9aa5!important}
.pp-sum{display:flex;justify-content:center;gap:12px;min-height:22px;font-size:14px;color:#c9ced5}
.pp-sum b{color:#fff;font-variant-numeric:tabular-nums}
.pp-bad{color:#ff9aa5}
@media (orientation:landscape) and (max-height:600px){
.pp-ov{display:grid;grid-template-columns:minmax(0,1fr) 300px;grid-template-rows:auto minmax(0,1fr)}
.pp-top{grid-column:2}.pp-stage{grid-column:1;grid-row:1/3;padding:8px}.pp-ctl{grid-column:2;overflow-y:auto;padding-top:0}}
@media (prefers-reduced-motion:reduce){.pp-ov,.pp-wait{animation:none}.pp-pill.go,.pp-stage.glide .pp-img{transition:none}}`;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

    const PTPhotos = window.PTPhotos = {
        ON: true,
        db: null,   /* Firestore, trang nạp module gán vào */
        SLOTS, slotName, dayLabel, upload, url, remove, list, group, errText, compress, thumb, fill, open, close,
        isOpen: () => !!V
    };
})();
