/* =========================================================================
   VIDEO HƯỚNG DẪN TỪNG MỤC
   Mở bằng: nút "Xem video" trong từng mục hoặc nút Video ở bảng chọn Hướng dẫn (tour.js). Chỉ tải khi bấm (tourVideo trong index.html).
   - Video: video/<id>_<vi|en>.mp4, quay từ app thật. Phụ đề + mốc giờ: video/moc.json. Cả hai do bộ quay sinh ra, đừng sửa tay.
   - Thêm video: quay xong thì thêm 1 dòng vào LIST. tab = mục, cv = trang con ở chế độ Đơn giản (mở từ trang con nào thì phát video của trang đó).
   ========================================================================= */
(function () {
    'use strict';
    const LIST = [
        { id: 'khach', tab: 'tab1', cv: 'form', vi: 'Thêm khách mới', en: 'Add a new client' },
        { id: 'meal', tab: 'tab2', cv: 'menu', vi: 'Lên thực đơn', en: 'Build a meal plan' },
        { id: 'mon', tab: 'tab2', cv: 'food', vi: 'Thêm món ăn', en: 'Add a food' },
        { id: 'plan', tab: 'tab3', cv: 'plan', vi: 'Tự động xếp plan', en: 'Auto-build a plan' },
        { id: 'bai', tab: 'tab3', cv: 'lib', vi: 'Tìm bài tập', en: 'Find exercises' },
        { id: 'phuchoi', tab: 'tab3', cv: 'rehab', vi: 'Plan sau chấn thương', en: 'Post-injury plan' },
        { id: 'gian', tab: 'tab3', cv: 'stretch', vi: 'Giãn cơ', en: 'Stretching' },
        { id: 'lich', tab: 'tab5', vi: 'Xếp lịch, điểm danh', en: 'Schedule and attendance' },
        { id: 'ta', tab: 'tab4', vi: 'Ghi mức tạ', en: 'Log weights' },
        { id: 'checkin', tab: 'tab7', vi: 'Nhận check-in', en: 'Client check-ins' },
        { id: 'thu', tab: 'tab6', vi: 'Ghi tiền khách đóng', en: 'Record payments' },
        { id: 'thuvien', tab: 'tab8', vi: 'Tìm nhanh mọi phần', en: 'Find any part' }
    ];
    const TEXT = {
        vi: { play: 'Phát', pause: 'Dừng', speed: 'Tốc độ', close: 'Đóng', again: 'Xem lại', next: 'Video tiếp theo', guide: 'Làm thử trên app', load: 'Đang tải video', err: 'Chưa tải được video. Kiểm tra mạng rồi bấm phát lại.' },
        en: { play: 'Play', pause: 'Pause', speed: 'Speed', close: 'Close', again: 'Watch again', next: 'Next video', guide: 'Try it in the app', load: 'Loading video', err: 'The video did not load. Check your connection, then press play.' }
    };
    const CSS = `
        #tvOv { z-index: 9980; display: flex; align-items: center; justify-content: center; padding: 12px; background: rgba(0,0,0,.72); overscroll-behavior: contain; }
        #tvOv .tv-card { display: flex; flex-direction: column; box-sizing: border-box; width: min(420px, 100%); max-height: 100%; overflow-y: auto; border-radius: 20px; background: #0d0d0d; color: #fff; border: 1px solid #333; }
        #tvOv button { border: 0; background: transparent; color: inherit; font: inherit; font-weight: 700; cursor: pointer; }
        #tvOv button:focus-visible { outline: 2px solid #ffb000; outline-offset: -2px; }
        #tvOv .tv-top { display: flex; align-items: center; gap: 8px; padding: 6px 6px 6px 16px; }
        #tvOv h3 { flex: 1; min-width: 0; margin: 0; font-size: 17px; line-height: 1.25; font-weight: 800; }
        #tvOv .tv-top button { min-height: 44px; padding: 0 12px; font-size: 14px; color: #c9c9c9; }
        #tvOv .tv-chips { display: flex; gap: 6px; padding: 0 12px 10px; overflow-x: auto; scrollbar-width: none; }
        #tvOv .tv-chips button { flex: none; min-height: 38px; padding: 0 12px; border-radius: 10px; background: #262626; font-size: 13px; }
        #tvOv .tv-chips button.on { background: #fff; color: #111; }
        #tvOv .tv-scr { position: relative; flex: none; width: min(100%, calc((100dvh - 300px) * .6964)); min-width: 170px; aspect-ratio: 390 / 560; margin: 0 auto; background: #000; cursor: pointer; overflow: hidden; }
        #tvOv video { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
        #tvOv .tv-big { position: absolute; left: 0; right: 0; bottom: 12%; margin: auto; width: 68px; height: 68px; border-radius: 50%; background: #ffb000; color: #111; display: flex; align-items: center; justify-content: center; font-size: 24px; pointer-events: none; }
        #tvOv.on .tv-big, #tvOv.wait .tv-big, #tvOv.done .tv-big { display: none; }
        #tvOv .tv-load { position: absolute; inset: 0; display: none; align-items: center; justify-content: center; font-size: 14px; font-weight: 700; color: #c9c9c9; }
        #tvOv.wait .tv-load { display: flex; }
        #tvOv .tv-cap { flex: none; display: flex; align-items: center; justify-content: center; box-sizing: border-box; min-height: 68px; padding: 8px 16px 2px; text-align: center; text-wrap: balance; font-size: 17px; line-height: 1.4; font-weight: 700; }
        #tvOv .tv-ctl { display: flex; align-items: center; gap: 4px; padding: 0 8px; }
        #tvOv .tv-ctl > button { flex: none; width: 44px; height: 44px; font-size: 15px; }
        #tvOv .tv-seg { flex: 1; min-width: 0; display: flex; gap: 3px; }
        #tvOv .tv-seg button { min-width: 0; height: 44px; padding: 0; }
        #tvOv .tv-seg i { display: block; width: 100%; height: 5px; border-radius: 3px; background: #444; overflow: hidden; }
        #tvOv .tv-seg u { display: block; width: 0; height: 100%; background: #ffb000; }
        #tvOv .tv-ft { display: flex; gap: 8px; padding: 2px 12px 12px; }
        #tvOv .tv-ft button { flex: 1; min-height: 44px; border-radius: 12px; background: #262626; font-size: 14px; }
        #tvOv.done .tv-ft button[data-v=guide] { background: #fff; color: #111; }
        @media (max-height: 480px) and (orientation: landscape) {
            #tvOv .tv-chips { min-height: 48px; }
            #tvOv .tv-card { display: grid; width: min(760px, 100%); grid-template-columns: auto minmax(0, 1fr); grid-template-rows: auto auto 1fr auto auto; }
            #tvOv .tv-scr { grid-row: 1 / -1; width: auto; min-width: 0; height: calc(100dvh - 26px); }
            #tvOv .tv-top, #tvOv .tv-chips, #tvOv .tv-cap, #tvOv .tv-ctl, #tvOv .tv-ft { grid-column: 2; }
        }`;

    const lang = appLang(), T = TEXT[lang], blobs = {};
    let marks = null, ov = null, v = null, cur = null, caps = [], dur = 1, run = 0, step = -1, want = false, speed = 1;
    const q = (s) => ov.querySelector(s);
    const icon = (n) => '<i class="fa-solid fa-' + n + '" aria-hidden="true"></i>';
    const endOf = (i) => i + 1 < caps.length ? caps[i + 1][0] : dur;
    const get = (url) => fetch(url).then((r) => { if (!r.ok) throw new Error(url); return r; });

    function build() {
        if (!document.getElementById('tvCss')) { const st = document.createElement('style'); st.id = 'tvCss'; st.textContent = CSS; document.head.appendChild(st); }
        ov = document.createElement('div'); ov.id = 'tvOv';
        ov.className = 'fixed inset-0';   /* báo cho app biết đang có lớp phủ (như tour.js) */
        ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.tabIndex = -1;
        ov.innerHTML = '<div class="tv-card"><div class="tv-top"><h3></h3><button type="button" data-v="close">' + T.close + '</button></div><div class="tv-chips"></div>' +
            '<div class="tv-scr" data-v="play"><video playsinline muted></video><div class="tv-load">' + T.load + '</div><div class="tv-big">' + icon('play') + '</div></div>' +
            '<div class="tv-cap"></div><div class="tv-ctl"><button type="button" data-v="play" class="tv-pp"></button><div class="tv-seg"></div><button type="button" data-v="speed" aria-label="' + T.speed + '"></button></div>' +
            '<div class="tv-ft"><button type="button" data-v="next"></button><button type="button" data-v="guide">' + T.guide + '</button></div></div>';
        v = q('video'); v.muted = true;
        ov.addEventListener('click', onClick); document.addEventListener('keydown', onKey, true);
        v.addEventListener('ended', () => { want = false; paint(); state(); });
        v.addEventListener('error', () => { if (v.getAttribute('src')) fail(); });
        document.body.appendChild(ov); ov.focus({ preventScroll: true });
        PTVideo.on = true; requestAnimationFrame(tick);
    }
    function close() {
        if (!ov) return;
        run++; want = false; v.pause(); v.removeAttribute('src'); v.load(); ov.remove(); ov = null; cur = null;
        document.removeEventListener('keydown', onKey, true); PTVideo.on = false;
    }

    async function load(item) {
        const id = ++run, sibs = LIST.filter((x) => x.tab === item.tab);
        cur = item; step = -1; want = true; caps = []; v.pause(); v.removeAttribute('src'); v.load();
        ov.setAttribute('aria-label', item[lang]); q('h3').textContent = item[lang];
        q('.tv-chips').innerHTML = sibs.map((x) => '<button type="button" data-v="id-' + x.id + '"' + (x === item ? ' class="on"' : '') + '>' + x[lang] + '</button>').join('');
        q('.tv-chips').style.display = sibs.length > 1 ? '' : 'none';
        const on = q('.tv-chips .on'); q('.tv-chips').scrollLeft = on.offsetLeft - 40;
        q('.tv-cap').textContent = ''; q('.tv-seg').innerHTML = ''; ov.classList.add('wait'); state();
        try {
            marks = marks || await get('video/moc.json').then((r) => r.json());
            const f = item.id + '_' + lang;
            /* tải trọn video rồi mới phát: tua bước nào cũng được ngay, xem lại không tốn mạng */
            blobs[f] = blobs[f] || URL.createObjectURL(new Blob([await get('video/' + f + '.mp4').then((r) => r.arrayBuffer())], { type: 'video/mp4' }));
            if (id !== run) return;
            caps = marks[f].caps; dur = marks[f].dur;
            q('.tv-seg').innerHTML = caps.map((c, i) => '<button type="button" data-v="at-' + i + '" style="flex:' + (endOf(i) - c[0]) + ' 1 0px"><i><u></u></i></button>').join('');
            q('.tv-seg').querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-label', caps[i][1]));
            v.src = blobs[f]; ov.classList.remove('wait'); play(true);
        } catch (e) { if (id === run) fail(); }
    }
    function fail() { want = false; caps = []; v.removeAttribute('src'); ov.classList.remove('wait'); q('.tv-cap').textContent = T.err; state(); }
    function play(yes) {
        if (!caps.length) { if (yes && !ov.classList.contains('wait')) load(cur); return; }   /* lần trước tải hỏng: tải lại */
        want = yes; v.playbackRate = v.defaultPlaybackRate = speed;
        if (yes) v.play().catch((e) => { if (e.name !== 'AbortError' && ov) { want = false; state(); } }); else v.pause();
        state();
    }
    function state() {
        if (!ov) return;
        const done = !want && !!caps.length && v.ended, sibs = LIST.filter((x) => x.tab === cur.tab), nx = sibs[sibs.indexOf(cur) + 1];
        ov.classList.toggle('on', want); ov.classList.toggle('done', done);
        q('.tv-pp').innerHTML = icon(want ? 'pause' : done ? 'rotate-left' : 'play'); q('.tv-pp').setAttribute('aria-label', want ? T.pause : done ? T.again : T.play);
        q('[data-v=speed]').textContent = speed + 'x';
        q('[data-v=next]').style.display = nx ? '' : 'none'; q('[data-v=next]').textContent = T.next;
    }
    function paint() {
        if (!ov || !caps.length) return;
        const t = v.ended ? dur : v.currentTime * 1000; let i = 0;
        while (i + 1 < caps.length && caps[i + 1][0] <= t + 20) i++;
        if (i !== step) { step = i; q('.tv-cap').textContent = caps[i][1]; }
        ov.querySelectorAll('.tv-seg u').forEach((u, n) => { u.style.width = Math.max(0, Math.min(1, (t - caps[n][0]) / (endOf(n) - caps[n][0]))) * 100 + '%'; });
    }
    function tick() { if (!ov) return; paint(); requestAnimationFrame(tick); }

    function onClick(e) {
        const b = e.target.closest('[data-v]'), k = b ? b.dataset.v : '';
        e.stopPropagation();
        if (e.target === ov || k === 'close') return close();
        if (k === 'play') play(!want);
        else if (k === 'speed') { speed = speed === 1 ? 1.5 : speed === 1.5 ? 0.75 : 1; v.playbackRate = speed; state(); }
        else if (k === 'next') load(LIST[LIST.indexOf(cur) + 1]);
        else if (k === 'guide') { const tab = cur.tab; close(); tourStart(tab); }
        else if (k.indexOf('id-') === 0) load(LIST.find((x) => x.id === k.slice(3)));
        else if (k.indexOf('at-') === 0) { v.currentTime = (caps[+k.slice(3)][0] + 30) / 1000; play(true); }
    }
    function onKey(e) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return close(); }
        if (e.key === ' ' && !e.target.closest('#tvOv button')) { e.preventDefault(); play(!want); }
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (d && caps.length) { e.preventDefault(); e.stopPropagation(); v.currentTime = (caps[Math.max(0, Math.min(caps.length - 1, step + d))][0] + 30) / 1000; }
    }

    /* tab trống = mục đang mở */
    function open(tab) {
        const p = tab ? document.getElementById(tab) : document.querySelector('.tab-panel:not(.hidden)'); if (!p || ov) return;
        const own = LIST.filter((x) => x.tab === p.id); if (!own.length) return;
        build(); load((!tab && own.find((x) => x.cv === p.dataset.cv)) || own[0]);
    }
    window.PTVideo = { on: false, open, close, has: (tab) => LIST.some((x) => x.tab === tab) };
})();
