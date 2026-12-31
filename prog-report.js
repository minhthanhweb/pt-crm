/* =========================================================================
   TĂNG TẠ: báo cáo PDF gửi khách (index.html tải file này khi bấm "Gửi cho khách" ở mục Tăng tạ)
   - PTReport.open(cid): bảng chọn nội dung (chỉ bảng ghi tạ | chỉ biểu đồ | cả hai), xem trước, gửi / lưu file.
   - Số liệu tạ lấy đúng tuần đang xem + 2 tuần trước. Cân nặng, số đo lấy từ check-in của khách,
     tuần cũ hơn lấy từ bản tóm tắt client.ta (bảng So sánh plan).
   - Cả báo cáo là 1 trang dài liền mạch (không chia trang A4): vẽ lên canvas rồi gói thành PDF bằng RHPdf.pack (rehab-pdf.js).
   - Chữ viết dạng 'Việt|English'.
   ========================================================================= */
(function () {
    'use strict';
    const W = 595, M = 36, IW = W - 2 * M, MAX_WK = 12, MAX_PX = 16e6; /* iPhone chỉ vẽ được canvas tới ~16,7 triệu điểm */
    const FF = "'Be Vietnam Pro', 'Segoe UI', Roboto, Arial, sans-serif";
    const C = { ink: '#111827', mute: '#6B7280', line: '#E5E7EB', soft: '#F7F8F9', acc: '#047857', tint: '#ECFDF5' };
    const en = () => appLang() === 'en';
    const T = (s) => { const a = s.split('|'); return en() && a[1] ? a[1] : a[0]; };
    const MEAS_EN = { 'Ngực': 'Chest', 'Eo': 'Waist', 'Mông': 'Hips', 'Bụng': 'Abdomen', 'Bắp tay': 'Upper arm', 'Đùi': 'Thigh' };
    const num = (v) => { const s = String(Math.round(v * 10) / 10); return en() ? s : s.replace('.', ','); };
    const signed = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + num(Math.abs(v));

    /* ---------- Số liệu ---------- */
    /* Mỗi chỉ số: các điểm { t: ngày T2 của tuần, v }, mỗi tuần lấy lần đo mới nhất (cân nặng: trung bình tuần), tối đa MAX_WK tuần tới tuần đang xem */
    function bodyData(cid, lastMon) {
        const c = appState.clients.find(x => x.id === cid) || {}, docs = ckDocsOf(cid), wk = {};
        const put = (mon, key, v) => { if (v == null || !isFinite(v) || v <= 0 || mon > lastMon) return; (wk[mon] = wk[mon] || {})[key] = v; };
        Object.entries((c.ta && c.ta.w) || {}).forEach(([mon, R]) => { put(mon, 'weight', R.b); Object.entries(R.m || {}).forEach(([L, v]) => put(mon, 'm:' + L, Number(v))); });
        const keys = ckProgMetrics(cid, docs, MAX_WK).filter(m => m.kind === 'week').map(m => m.key);
        Object.values(wk).forEach(o => Object.keys(o).forEach(k => { if (!keys.includes(k)) keys.push(k); }));
        docs.slice().reverse().forEach(d => { const mon = localYMD(ckWeekStart(d.day)); keys.forEach(k => put(mon, k, ckVal(d, k))); }); /* cũ trước, mới đè lên */
        ckWeeksW(docs).forEach(w => put(w.mon, 'weight', w.avg));
        const mons = Object.keys(wk).sort().slice(-MAX_WK);
        const series = (k) => mons.filter(t => wk[t][k] != null).map(t => ({ t, v: wk[t][k] }));
        const start = clientStartWeight(c), cut = Object.keys(wk).length > MAX_WK;
        return {
            weight: series('weight'), start, showStart: start != null && !cut,
            meas: keys.filter(k => k.startsWith('m:')).map(k => ({ name: k.slice(2), pts: series(k) })).filter(m => m.pts.length)
        };
    }
    function tableData(cid) {
        const wk = progWkOf(cid), vw = wk.viewingWeek, minW = Math.max(1, wk.currentWeek - 3), weeks = [vw - 2, vw - 1, vw];
        const pl = getWpPlan(cid), sh = wpShowShifts(pl), days = [];
        const cell = (ex, w) => {
            if (w < minW) return '–';
            const a = Array.from({ length: progSetCount(ex) }, (_, k) => String(appState.clientWeights[`${cid}_${ex.id}_s${k + 1}`]?.[String(w)] || '').trim());
            while (a.length && !a[a.length - 1]) a.pop();
            return a.length ? a.map(v => v || '–').join(' · ') : '–';
        };
        const add = (title, list) => { days.push( /* buổi chưa có bài vẫn ghi tên, để số buổi khớp với plan */{ title, rows: list.map(ex => ({ code: ex.code || '', name: ex.name || '', dose: `${ex.sets || '–'} × ${ex.reps || '–'}`, rir: ex.rir || '–', rest: ex.rest || '–', kg: weeks.map(w => cell(ex, w)) })) }); };
        pl.days.forEach((d, i) => {
            const no = T('Buổi|Day') + ' ' + (i + 1), ten = d.dayTitle ? ': ' + d.dayTitle : '';
            add(no + (sh ? ' (' + T('ca|shift') + ' 1)' : '') + ten, progList(wpGetExList(d, 1)));
            if (sh && d.hasShift2) add(no + ' (' + T('ca|shift') + ' 2)' + ten, progList(wpGetExList(d, 2)));
        });
        return { days, heads: weeks.map(w => w < 1 ? '–' : progWkShort(w, cid)), no: dlWkNo(vw, cid), from: progWkMon(vw, cid) };
    }

    /* ---------- Vẽ ---------- */
    /* Gọi 2 lần: lần đầu (h = 0) để đo chiều dài, lần sau vẽ thật đúng chiều dài đó */
    function draw(cid, kind, h = 0) { /* kind: 'table' | 'only' (chỉ biểu đồ) | 'charts' (cả hai) */
        const c = appState.clients.find(x => x.id === cid) || {}, tb = tableData(cid), cv = document.createElement('canvas');
        let x, y;
        const font = (size, w) => { x.font = `${w} ${size}px ${FF}`; };
        const put = (s, px, py, size, w, color, align) => { font(size, w); x.fillStyle = color; x.textAlign = align || 'left'; x.fillText(s, px, py); x.textAlign = 'left'; };
        const wrap = (s, w, size, weight) => { font(size, weight); const out = []; let l = ''; String(s).split(/\s+/).forEach(t => { if (l && x.measureText(l + ' ' + t).width > w) { out.push(l); l = t; } else l = l ? l + ' ' + t : t; }); out.push(l); return out; };
        const rect = (px, py, w, h, r, fill, stroke) => { x.beginPath(); x.roundRect(px, py, w, h, r); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = .8; x.stroke(); } };
        const S = h ? Math.min(2.5, Math.sqrt(MAX_PX / (W * h))) : 1;
        cv.width = Math.round(W * S); cv.height = Math.max(1, Math.round(h * S)); x = cv.getContext('2d'); x.scale(S, S); x.fillStyle = '#fff'; x.fillRect(0, 0, W, h); x.lineJoin = x.lineCap = 'round'; y = M;
        const dm = (t) => { const p = t.split('-'); return p[2] + '/' + p[1]; };

        /* Đường gấp khúc gọn: trục ngang theo thời gian thật, tuần không đo thì nối thẳng qua */
        function line(pts, px, py, w, h, o) {
            const vs = pts.map(p => p.v), t0 = +ymdParse(pts[0].t), t1 = +ymdParse(pts[pts.length - 1].t);
            let lo = Math.min(...vs), hi = Math.max(...vs); const pad = Math.max((hi - lo) * .2, o.unit === 'kg' ? .5 : 1), step = ckNice((hi - lo + pad) / 3);
            if (o.grid) { lo = Math.floor((lo - pad / 2) / step) * step; hi = Math.ceil((hi + pad / 2) / step) * step; } else { lo -= pad; hi += pad; } /* có lưới: mốc trục là số tròn */
            const X = p => pts.length < 2 ? px + w / 2 : px + (+ymdParse(p.t) - t0) / (t1 - t0) * w, Y = v => py + h - (v - lo) / (hi - lo) * h;
            if (o.grid) for (let v = lo; v <= hi + 1e-9; v += step) { const gy = Y(v); x.fillStyle = C.line; x.fillRect(px - 8, gy, w + 16, .6); put(num(v), px - 14, gy + 2.8, 7.5, 500, C.mute, 'right'); }
            else { x.fillStyle = C.line; x.fillRect(px - 6, py + h, w + 12, .6); }
            if (pts.length > 1) {
                const path = () => { x.beginPath(); pts.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](X(p), Y(p.v))); };
                const g = x.createLinearGradient(0, py, 0, py + h); g.addColorStop(0, 'rgba(4,120,87,.16)'); g.addColorStop(1, 'rgba(4,120,87,0)');
                path(); x.lineTo(X(pts[pts.length - 1]), py + h); x.lineTo(X(pts[0]), py + h); x.closePath(); x.fillStyle = g; x.fill();
                path(); x.strokeStyle = C.acc; x.lineWidth = o.grid ? 2 : 1.6; x.stroke();
            }
            const every = Math.ceil(pts.length / (o.grid ? 8 : 2)), last = pts.length - 1;
            pts.forEach((p, i) => {
                const end = i === last, r = o.grid ? 3 : 2.4; x.beginPath(); x.arc(X(p), Y(p.v), r, 0, 7); x.fillStyle = end ? C.acc : '#fff'; x.fill(); x.strokeStyle = C.acc; x.lineWidth = 1.4; x.stroke();
                const show = o.grid ? (end || (i % every === 0 && last - i >= every / 2)) : (i === 0 || end); if (!show) return;
                if (o.grid || pts.length > 1) { /* viền trắng quanh số để đường kẻ không đè lên chữ */
                    const size = o.grid ? 8.5 : 8; font(size, 800); x.textAlign = 'center'; x.strokeStyle = '#fff'; x.lineWidth = 3; x.strokeText(num(p.v), X(p), Y(p.v) - 7);
                    put(num(p.v), X(p), Y(p.v) - 7, size, 800, end ? C.acc : C.ink, 'center');
                }
                put(p.lab || dm(p.t), X(p), py + h + 12, 7.5, 500, C.mute, 'center');
            });
        }
        function chartsBlock() {
            const D = bodyData(cid, localYMD(tb.from));
            if (D.weight.length) {
                const h = 158, cur = D.weight[D.weight.length - 1].v, base = D.start != null ? D.start : D.weight[0].v, pts = D.weight.slice();
                if (D.showStart) { const a = ymdParse(pts[0].t); a.setDate(a.getDate() - 7); pts.unshift({ t: localYMD(a), v: D.start, lab: T('Ban đầu|Start') }); }
                rect(M, y, IW, h, 10, '#fff', C.line);
                put(T('Cân nặng|Body weight'), M + 16, y + 24, 10.5, 800, C.ink);
                put(num(cur), M + 16, y + 66, 30, 800, C.ink); font(30, 800); const nw = x.measureText(num(cur)).width; put('kg', M + 20 + nw, y + 66, 11, 700, C.mute);
                if (pts.length > 1) { put(signed(cur - base) + ' kg', M + 16, y + 88, 11.5, 800, C.acc); put(T('so với ban đầu|since the start'), M + 16, y + 102, 8.5, 500, C.mute); }
                line(pts, M + 184, y + 26, IW - 210, h - 54, { grid: true, unit: 'kg' });
                y += h + 10;
            }
            const n = D.meas.length, cols = n <= 3 ? n : n === 4 ? 2 : 3, gap = 10;
            if (n) {
                const cw = (IW - gap * (cols - 1)) / cols, ch = 104, y0 = y;
                D.meas.forEach((m, i) => {
                    const cx = M + (i % cols) * (cw + gap), cy = y0 + Math.floor(i / cols) * (ch + gap), cur = m.pts[m.pts.length - 1].v, wide = cw > 200, side = wide ? 92 : 0;
                    rect(cx, cy, cw, ch, 10, '#fff', C.line);
                    put((en() && MEAS_EN[m.name]) || m.name, cx + 12, cy + 19, 9.5, 800, C.ink);
                    put(num(cur), cx + 12, cy + (wide ? 50 : 38), wide ? 20 : 15, 800, C.ink); font(wide ? 20 : 15, 800); const vw = x.measureText(num(cur)).width; put('cm', cx + 15 + vw, cy + (wide ? 50 : 38), 8.5, 700, C.mute);
                    if (m.pts.length > 1) wide ? put(signed(cur - m.pts[0].v) + ' cm', cx + 12, cy + 68, 9.5, 800, C.acc) : put(signed(cur - m.pts[0].v) + ' cm', cx + cw - 12, cy + 19, 9, 800, C.acc, 'right');
                    if (m.pts.length > 1) line(m.pts, cx + side + 24, cy + (wide ? 28 : 58), cw - side - 48, wide ? 52 : 24, { unit: 'cm' });
                    else put(T('Mới đo 1 lần|Measured once') + ' (' + dm(m.pts[0].t) + ')', wide ? cx + cw - 12 : cx + 12, cy + ch - 14, 8, 500, C.mute, wide ? 'right' : 'left');
                });
                y = y0 + Math.ceil(n / cols) * (ch + gap);
            }
            y += 8;
        }

        /* Bảng ghi tạ: [chữ đầu cột, vị trí, rộng, canh] */
        const kw = 72, k0 = M + IW - 3 * kw, cName = M + 26, wName = k0 - 126 - cName;
        function dayHead(d) {
            put(d.title, M, y + 12, 12, 800, C.ink); y += 20;
            rect(M, y, IW, 20, 5, C.soft); rect(k0 + 2 * kw, y, kw, 20, 5, C.tint);
            const h = (s, px, al, col) => put(s, px, y + 13, 8, 700, col || C.mute, al || 'center');
            h(T('Bài tập|Exercise'), cName, 'left'); h('Set × Rep', k0 - 101); h('RIR', k0 - 58); h(T('Nghỉ|Rest'), k0 - 20);
            tb.heads.forEach((s, i) => h(i === 2 ? s + ' (kg)' : s, k0 + kw * i + kw / 2, 'center', i === 2 ? C.acc : C.mute)); y += 20;
        }
        function dayTable(d) {
            const rows = d.rows.map(r => { const n = wrap(r.name, wName, 9, 600), k = r.kg.map((s, i) => wrap(s, kw - 8, 8.5, i === 2 ? 800 : 500)); return { r, n, k, h: Math.max(n.length, ...k.map(a => a.length)) * 12 + 9 }; });
            if (!rows.length) { put(d.title, M, y + 12, 12, 800, C.ink); put(T('Chưa có bài tập|No exercises yet'), M, y + 29, 9, 500, C.mute); y += 48; return; }
            dayHead(d);
            rows.forEach((q, i) => {
                x.fillStyle = C.tint; x.fillRect(k0 + 2 * kw, y, kw, q.h);
                const mid = (nl) => y + q.h / 2 - (nl - 1) * 6 + 3;
                put(q.r.code, M + 12, mid(1), 9, 800, C.acc, 'center');
                q.n.forEach((s, j) => put(s, cName, mid(q.n.length) + j * 12, 9, 600, C.ink));
                put(q.r.dose, k0 - 101, mid(1), 8.5, 600, C.ink, 'center'); put(String(q.r.rir), k0 - 58, mid(1), 8.5, 500, C.mute, 'center'); put(String(q.r.rest), k0 - 20, mid(1), 8.5, 500, C.mute, 'center');
                q.k.forEach((a, w) => a.forEach((s, j) => put(s, k0 + kw * w + kw / 2, mid(a.length) + j * 12, 8.5, w === 2 ? 800 : 500, w === 2 && s !== '–' ? C.ink : C.mute, 'center')));
                y += q.h; if (i < rows.length - 1) { x.fillStyle = C.line; x.fillRect(M, y, IW, .6); }
            });
            y += 18;
        }

        const end = ckAddDays(tb.from, 6), range = progDM(tb.from) + ' – ' + progDM(end) + '/' + end.getFullYear();
        put(T('BÁO CÁO TIẾN ĐỘ TẬP LUYỆN|TRAINING PROGRESS REPORT'), M, y + 9, 8.5, 800, C.acc);
        const nm = wrap(c.name || '', IW - 170, 21, 800); nm.forEach((s, i) => put(s, M, y + 34 + i * 25, 21, 800, C.ink));
        put(tb.no ? T('Tuần|Week') + ' ' + tb.no : T('Tuần tập|Training week'), W - M, y + 20, 13, 800, C.ink, 'right'); put(range, W - M, y + 35, 9.5, 500, C.mute, 'right');
        y += 46 + (nm.length - 1) * 25; x.fillStyle = C.ink; x.fillRect(M, y, IW, 1.2); y += 16;
        if (kind !== 'table') chartsBlock();
        if (kind !== 'only') tb.days.forEach(dayTable);
        if (kind !== 'only' && !tb.days.length) { put(T('Khách chưa có plan tập.|This client has no workout plan yet.'), M, y + 14, 10.5, 500, C.mute); y += 32; }
        y += M - 18;
        if (!h) return draw(cid, kind, Math.ceil(y));
        return { pages: [{ c: cv, links: [], h }], no: tb.no, from: tb.from };
    }

    /* ---------- Bảng chọn + xem trước ---------- */
    const V = { cid: '', kind: 'charts', has: true, file: null, pages: null, err: false, run: 0 };
    const kindNow = () => V.has ? V.kind : 'table'; /* khách chưa có số đo thì chỉ gửi được bảng ghi tạ */
    const box = () => document.getElementById('progRpModal');
    function canSend() { try { return !!V.file && !window.PT_SAVE && matchMedia('(pointer: coarse)').matches && !!navigator.canShare && navigator.canShare({ files: [V.file] }); } catch (e) { return false; } }
    async function make() {
        const run = ++V.run; V.file = V.pages = null; V.err = false; foot();
        try {
            await Promise.all([500, 600, 700, 800].map(w => document.fonts.load(w + ' 12px "Be Vietnam Pro"', 'Tăng tạ ế ợ').catch(() => {})));
            const d = draw(V.cid, kindNow()), c = appState.clients.find(x => x.id === V.cid) || {}, o = RHPdf.pack(d.pages, T('Báo cáo tiến độ|Progress report') + ' - ' + (c.name || ''));
            if (run !== V.run) return;
            const nm = normVN(c.name || '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'khach';
            V.file = new File([o.blob], `${kindNow() === 'only' ? T('Bieu_do_tien_do|Progress_charts') : T('Bao_cao_tang_ta|Progress_report')}_${nm}_${T('Tuan|Week')}_${d.no || progDM(d.from).replace('/', '-')}.pdf`, { type: 'application/pdf' }); V.pages = o.pages;
        } catch (e) { if (run !== V.run) return; console.warn('PTReport', e); V.err = true; }
        foot();
    }
    function foot() {
        const m = box(); if (!m) return; const send = canSend(), b = 'w-full py-2.5 rounded-xl text-sm font-extrabold cursor-pointer ';
        m.querySelector('.rp-pages').innerHTML = V.err ? `<p>${T('Chưa tạo được file. Đóng rồi mở lại để thử lần nữa.|Could not create the file. Close and try again.')}</p>`
            : V.pages ? `<img src="${V.pages[0]}" alt="${T('Xem trước báo cáo|Report preview')}">` : `<p>${T('Đang tạo file...|Creating the file...')}</p>`;
        m.querySelector('.rp-foot').innerHTML = (send ? `<button type="button" onclick="PTReport.send()" class="${b}bg-emerald-600 hover:bg-emerald-700 text-white"><i class="fa-solid fa-paper-plane mr-1.5"></i>${T('Gửi qua Zalo, Messenger...|Send via your apps')}</button>` : '')
            + `<button type="button" onclick="PTReport.save()" ${V.file ? '' : 'disabled style="opacity:.5"'} class="${b}${send ? 'bg-white text-slate-700 border border-slate-300' : 'bg-emerald-600 hover:bg-emerald-700 text-white'}"><i class="fa-solid fa-download mr-1.5"></i>${T('Lưu file PDF|Save PDF')}</button>`;
    }
    window.PTReport = {
        open(cid) {
            const c = appState.clients.find(x => x.id === cid); if (!c) { showToast(T('Chưa có khách để gửi.|No client to send to.'), 'error'); return; }
            const D = bodyData(cid, localYMD(progWkMon(progWkOf(cid).viewingWeek, cid)));
            V.cid = cid; V.has = !!(D.weight.length || D.meas.length); V.kind = ['table', 'only'].find(k => k === safeGet('pt_crm_prog_rp')) || 'charts';
            const old = box(); if (old) old.remove();
            const row = (v, ic, t, sub, off) => `<label class="xl-opt" ${off ? 'style="opacity:.55;cursor:default"' : ''}><input type="radio" name="progRp" ${v === kindNow() ? 'checked' : ''} ${off ? 'disabled' : ''} onchange="PTReport.pick('${v}')"><span class="xl-box"><i class="fa-solid fa-check"></i></span><span class="xl-ic"><i class="fa-solid ${ic}"></i></span><span class="flex-1 min-w-0"><b>${t}</b><small>${sub}</small></span></label>`;
            const none = T('Khách chưa có cân nặng, số đo từ check-in|No weight or measurements from check-ins yet');
            const m = document.createElement('div'); m.id = 'progRpModal'; m.className = 'xl-modal';
            m.innerHTML = `<div class="xl-card rp-card" role="dialog" aria-label="${T('Gửi báo cáo cho khách|Send a report to the client')}">
                <div class="flex items-center justify-between gap-2 mb-1"><div class="text-sm font-extrabold min-w-0 truncate"><i class="fa-solid fa-share-nodes text-emerald-600 mr-1.5"></i>${T('Gửi báo cáo|Send report')}: ${esc(c.name)}</div><button type="button" onclick="PTReport.close()" aria-label="${T('Đóng|Close')}" class="w-8 h-8 shrink-0 rounded-full hover:bg-slate-100 cursor-pointer"><i class="fa-solid fa-xmark"></i></button></div>
                ${row('table', 'fa-table-cells', T('Chỉ bảng ghi tạ|Weight log only'), T('3 tuần gần nhất, từng buổi|Last 3 weeks, by session'))}
                ${row('only', 'fa-chart-line', T('Chỉ biểu đồ|Charts only'), V.has ? T('Cân nặng + số đo các vòng|Body weight + measurements') : none, !V.has)}
                ${row('charts', 'fa-layer-group', T('Bảng ghi tạ + biểu đồ|Weight log + charts'), V.has ? T('Biểu đồ ở trên, bảng ghi tạ ở dưới|Charts on top, weight log below') : none, !V.has)}
                <div class="rp-pages"></div><div class="rp-foot"></div></div>`;
            m.addEventListener('click', (e) => { if (e.target === m) PTReport.close(); });
            document.body.appendChild(m); make();
        },
        pick(v) { V.kind = v; safeSet('pt_crm_prog_rp', v); make(); },
        send() { navigator.share({ files: [V.file] }).catch(e => { if (!e || e.name !== 'AbortError') PTReport.save(); }); },
        save() {
            if (!V.file) return;
            if (window.PT_SAVE) { window.PT_SAVE(V.file, V.pages); return; } /* bản giả lập: đưa file sang ngăn Báo cáo */
            const a = document.createElement('a'); a.href = URL.createObjectURL(V.file); a.download = V.file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
            showToast(T('Đã lưu file PDF vào máy|PDF saved to your device'));
        },
        close() { V.run++; const m = box(); if (m) { m.classList.add('xl-out'); setTimeout(() => m.remove(), 220); } }
    };
})();
