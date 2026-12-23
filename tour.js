/* =========================================================================
   HƯỚNG DẪN NHANH (nút dấu hỏi trên đầu trang)
   - Lần lượt làm nổi từng mục lớn + vài thao tác chính. Chạm bất kỳ đâu để sang bước tiếp, không phải nhập gì.
   - Chỉ tải khi bấm nút (tourStart trong index.html).
   - Sửa / thêm bước: sửa bảng STEPS bên dưới, thêm câu dịch vào lang-en.js. Mục nào đang bị ẩn (vd Ghi nhanh) thì tự bỏ qua.
   - Khi xem, app chỉ TẠM hiện mục đó ra: không lưu gì, không đánh dấu check-in đã xem, thoát thì về đúng chỗ cũ.
   ========================================================================= */
(function () {
    'use strict';
    /* el = chỗ được làm nổi (trống = thẻ nằm giữa màn), tab = mục hiện phía sau, t = tên, d = giới thiệu, a = [icon, thao tác] */
    const STEPS = [
        { ico: 'fa-circle-question', t: 'Hướng dẫn nhanh', d: 'Đi qua từng mục chính của app. Chỉ xem, không cần nhập gì.',
          a: [['fa-hand-pointer', 'Chạm vào màn hình để sang bước tiếp theo.']] },
        { el: '#btn-tab1', tab: 'tab1', t: 'Thông tin khách', d: 'Lịch dạy hôm nay và danh sách khách của bạn.',
          a: [['fa-user-plus', 'Thêm khách ở Hồ sơ khách: tuổi, cân nặng, mục tiêu. App tự tính TDEE.'],
              ['fa-check', 'Dạy xong thì bấm dấu tích ở bảng Hôm nay, khách nghỉ thì bấm Vắng.']] },
        { el: '#btn-tab2', tab: 'tab2', t: 'Meal Plan', d: 'Lên thực đơn theo kcal mục tiêu của từng khách.',
          a: [['fa-utensils', 'Chọn khách rồi thêm món. Bật Tự động thì app tự chia gram.'],
              ['fa-paper-plane', 'Bấm Gửi cho khách để khách xem thực đơn qua link riêng.']] },
        { el: '#btn-tab3', tab: 'tab3', t: 'Plan tập', d: 'Soạn buổi tập cho khách từ thư viện bài có sẵn.',
          a: [['fa-wand-magic-sparkles', 'Bấm Tự động xếp để app lên sẵn plan, sau đó sửa lại theo ý bạn.'],
              ['fa-person-walking', 'Khách sau chấn thương thì dùng Phục hồi vận động.']] },
        { el: '#btn-tab5', tab: 'tab5', t: 'Lịch tập', d: 'Xếp lịch dạy và điểm danh từng buổi.',
          a: [['fa-calendar-days', 'Chọn ngày tập, giờ tập và tổng số buổi của gói.'],
              ['fa-user-clock', 'Khách vắng thì app tự lùi buổi và tính lại ngày kết thúc.']] },
        { el: '#btn-tab4', tab: 'tab4', t: 'Tăng tạ', d: 'Theo dõi mức tạ của khách qua từng tuần.',
          a: [['fa-dumbbell', 'Chọn khách và buổi, điền số KG của từng set.'],
              ['fa-chart-line', 'App so với tuần trước để bạn thấy bài nào đang lên.']] },
        { el: '#btn-tab7', tab: 'tab7', t: 'Check-in', d: 'Khách tự ghi bữa ăn, cân nặng trên trang riêng, bạn xem ở đây.',
          a: [['fa-share-nodes', 'Bấm Link khách để tạo link và gửi cho khách.'],
              ['fa-bell', 'Số trên icon là số check-in mới bạn chưa xem.']] },
        { el: '#btn-tab6', tab: 'tab6', t: 'Thu nhập', d: 'Doanh thu theo tháng và tiền từng khách đã đóng.',
          a: [['fa-coins', 'Ở Khách đóng tiền, bấm Đã đóng đủ hoặc Ghi số tiền.'],
              ['fa-bell', 'Số trên icon là số khách sắp hết gói hoặc tới hẹn đóng tiền.']] },
        { el: '#btn-tab8', tab: 'tab8', t: 'Thư viện', d: 'Tất cả phần của app nằm chung một danh sách.',
          a: [['fa-hand-pointer', 'Không nhớ phần nào ở đâu thì vào đây, chạm để mở.']] },
        { el: '#uiModeSeg', tab: 'tab1', t: 'Chế độ hiển thị', d: 'Đổi cách bày app cho hợp máy và lúc dùng.',
          a: [['fa-table-list', 'Đầy đủ: hiện mọi phần trên một trang. Đơn giản: chia thành từng ô lớn.'],
              ['fa-briefcase', 'Ghi nhanh: chỉ giữ các mục cần khi đang dạy.']] },
        { el: '#appLogo', tab: 'tab1', t: 'Cài đặt', d: 'Tài khoản, ngôn ngữ và tiền tệ nằm trong logo.',
          a: [['fa-gear', 'Chạm 1 lần vào logo để mở Cài đặt.'],
              ['fa-stopwatch', 'Chạm 2 lần để mở đồng hồ bấm giờ.']] },
        { el: '#tourBtn', tab: 'tab1', t: 'Xem lại hướng dẫn', d: 'Bấm nút này bất cứ lúc nào để xem lại từ đầu.', a: [] }
    ];

    const CSS = `
        #tourOv { position: fixed; inset: 0; z-index: 9980; cursor: pointer; touch-action: none; overflow: hidden; -webkit-user-select: none; user-select: none; -webkit-tap-highlight-color: transparent; }
        #tourOv .tour-hole { position: absolute; border-radius: 16px; box-shadow: 0 0 0 200vmax rgba(0,0,0,.62); outline: 2.5px solid #fff; outline-offset: 0; transition: left .28s ease, top .28s ease, width .28s ease, height .28s ease; }
        #tourOv .tour-hole.off { outline-color: transparent; }
        #tourOv .tour-card { position: absolute; box-sizing: border-box; width: min(340px, calc(100vw - 24px)); max-height: calc(100% - 24px); overflow-y: auto; padding: 16px; border-radius: 18px; background: #fff; color: #111; border: 1px solid #e5e5e5; }
        #tourOv .tour-top { display: flex; align-items: center; gap: 10px; }
        #tourOv .tour-top button { flex: none; margin: -6px -8px -6px -6px; }
        #tourOv .tour-ico { width: 36px; height: 36px; flex: none; border-radius: 10px; display: flex; align-items: center; justify-content: center; background: #111; color: #fff; font-size: 15px; }
        #tourOv h3 { flex: 1; min-width: 0; margin: 0; font-size: 18px; line-height: 1.25; font-weight: 800; }
        #tourOv .tour-n { flex: none; font-size: 12px; font-weight: 700; color: #6b6b6b; font-variant-numeric: tabular-nums; }
        #tourOv .tour-d { margin: 10px 0 0; font-size: 14px; line-height: 1.5; color: #333; }
        #tourOv ul { list-style: none; margin: 12px 0 0; padding: 0; display: grid; gap: 10px; }
        #tourOv li { display: flex; gap: 10px; font-size: 14px; line-height: 1.45; font-weight: 600; }
        #tourOv li i { flex: none; width: 18px; text-align: center; line-height: 20px; color: #6b6b6b; }
        #tourOv .tour-ft { display: flex; align-items: center; gap: 6px; min-height: 40px; margin: 14px -8px -8px; }
        #tourOv button { min-height: 40px; padding: 0 10px; border: 0; border-radius: 10px; background: transparent; color: #555; font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; }
        #tourOv button:focus-visible { outline: 2px solid currentColor; }
        #tourOv .tour-ft span { margin-left: auto; padding-right: 8px; font-size: 13px; font-weight: 800; }
        html.dark #tourOv .tour-card { background: #171717; color: #f5f5f5; border-color: #3a3a3a; }
        html.dark #tourOv .tour-ico { background: #f5f5f5; color: #111; }
        html.dark #tourOv .tour-d { color: #d4d4d4; }
        html.dark #tourOv :is(.tour-n, li i, button) { color: #a3a3a3; }
        @media (max-height: 430px) { #tourOv .tour-card { width: min(420px, calc(100vw - 100px)); padding: 12px 14px; } #tourOv ul { margin-top: 8px; gap: 6px; } #tourOv .tour-d { margin-top: 6px; } #tourOv .tour-ft { margin-top: 6px; } }
        @media (prefers-reduced-motion: reduce) { #tourOv .tour-hole { transition: none; } }`;

    const $ = (s) => document.querySelector(s);
    const shown = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    let ov = null, steps = [], at = 0, last = 0, back = null, timer = 0;

    /* Hiện tạm 1 mục phía sau. Không gọi switchTab vì hàm đó có lưu, hỏi quyền thông báo và đánh dấu check-in đã xem */
    function peek(tab) {
        document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('hidden', p.id !== tab));
        try { if (tab === 'tab7') renderCheckins(); else if (tab === 'tab8') renderLib(); } catch (e) {}
        navMark(tab);
        window.scrollTo(0, 0);
    }

    function place() {
        if (!ov) return;
        const s = steps[at], hole = ov.querySelector('.tour-hole'), card = ov.querySelector('.tour-card');
        const W = ov.clientWidth, H = ov.clientHeight, w = card.offsetWidth, h = card.offsetHeight, GAP = 14, M = 12;
        const put = (x, y) => { card.style.left = Math.max(M, Math.min(W - w - M, x)) + 'px'; card.style.top = Math.max(M, Math.min(H - h - M, y)) + 'px'; };
        const r = s.el && $(s.el) ? $(s.el).getBoundingClientRect() : null;
        hole.classList.toggle('off', !r);
        if (!r) { hole.style.cssText = 'left:50%;top:50%;width:0;height:0'; put((W - w) / 2, (H - h) / 2); return; }
        const p = 4;
        hole.style.cssText = `left:${r.left - p}px;top:${r.top - p}px;width:${r.width + p * 2}px;height:${r.height + p * 2}px`;
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const side = s.el.indexOf('#btn-') === 0 && getComputedStyle($('#appNav')).flexDirection === 'column';   /* menu dọc: thẻ nằm cạnh menu */
        if (side) put(cx < W / 2 ? r.right + GAP + p : r.left - GAP - p - w, cy - h / 2);
        else put(cx - w / 2, cy < H / 2 ? r.bottom + GAP + p : r.top - GAP - p - h);
    }

    function show(i) {
        at = i;
        const s = steps[i], end = i === steps.length - 1;
        if (s.tab) peek(s.tab);
        const src = s.el && $(s.el), ico = s.ico || ((src && src.querySelector('i[class*="fa-"]') || {}).className || '').match(/fa-(?!solid|regular)[a-z0-9-]+/);
        ov.querySelector('.tour-card').innerHTML =
            '<div class="tour-top"><span class="tour-ico"><i class="fa-solid ' + (Array.isArray(ico) ? ico[0] : ico || 'fa-sliders') + '"></i></span><h3>' + s.t + '</h3><span class="tour-n">' + (i + 1) + '/' + steps.length + '</span>' + (end ? '' : '<button type="button" data-tour="close">Bỏ qua</button>') + '</div>' +
            '<p class="tour-d">' + s.d + '</p>' +
            (s.a.length ? '<ul>' + s.a.map(a => '<li><i class="fa-solid ' + a[0] + '"></i><span>' + a[1] + '</span></li>').join('') + '</ul>' : '') +
            '<div class="tour-ft">' + (i ? '<button type="button" data-tour="prev">Quay lại</button>' : '') + '<span>' + (end ? 'Chạm để kết thúc' : 'Chạm để tiếp tục') + '</span></div>';
        place();
        clearTimeout(timer); timer = setTimeout(place, 320);   /* đo lại sau khi menu / trang chạy xong hiệu ứng */
    }
    function next() { if (at >= steps.length - 1) close(); else show(at + 1); }
    function prev() { if (at) show(at - 1); }

    function onClick(e) {
        e.stopPropagation();
        const b = e.target.closest('[data-tour]'), k = b ? b.dataset.tour : 'next';
        if (k === 'close') return close();
        const now = Date.now(); if (now - last < 250) return; last = now;   /* chạm đúp không nhảy 2 bước */
        if (k === 'prev') prev(); else next();
    }
    function onKey(e) {
        if (e.key === 'Escape') close();
        else if (e.key === 'ArrowLeft') prev();
        else if (e.key === 'ArrowRight' || ((e.key === 'Enter' || e.key === ' ') && !(e.target.closest && e.target.closest('[data-tour]')))) next();
        else return;
        e.preventDefault(); e.stopPropagation();
    }

    function start() {
        if (ov) return;
        if (!$('#tourCss')) { const st = document.createElement('style'); st.id = 'tourCss'; st.textContent = CSS; document.head.appendChild(st); }
        const cur = $('.tab-panel:not(.hidden)'), nav = $('#appNav'), act = nav.querySelector('.tab-active');
        try { if (typeof lazyFlush === 'function') lazyFlush(); } catch (e) {}   /* bản tối ưu tốc độ vẽ các mục ẩn sau: vẽ nốt để có nội dung khi hiện ra */
        back = { tab: cur ? cur.id : 'tab1', nav: act ? act.id.replace('btn-', '') : '', y: window.scrollY || 0, cv: [], seen: Object.assign({}, ckSeenSnap), ck: selectedCkClientId };
        /* đang mở trang con thì tạm về trang chính của mục (Ghi nhanh thì giữ nguyên vì mỗi mục chỉ có 1 trang) */
        if (!uiWork) document.querySelectorAll('.tab-panel[data-cv]').forEach(p => { back.cv.push([p, p.dataset.cv, p.dataset.mev]); delete p.dataset.cv; delete p.dataset.mev; });
        nav.classList.remove('nav-open');
        steps = STEPS.filter(s => !s.el || shown($(s.el)));
        ov = document.createElement('div'); ov.id = 'tourOv'; ov.className = 'fixed inset-0';   /* 2 lớp này báo cho app biết đang có lớp phủ: chặn chạm 2 lần mở đồng hồ và vuốt đổi mục */
        ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Hướng dẫn nhanh'); ov.tabIndex = -1;
        ov.innerHTML = '<div class="tour-hole off"></div><div class="tour-card" aria-live="polite"></div>';
        ov.addEventListener('click', onClick);
        ov.addEventListener('wheel', (e) => { if (!e.target.closest('.tour-card')) e.preventDefault(); }, { passive: false });
        document.addEventListener('keydown', onKey, true);
        window.addEventListener('resize', place);
        document.body.appendChild(ov); ov.focus({ preventScroll: true });
        last = Date.now();
        PTTour.on = true;
        show(0);
    }
    function close() {
        if (!ov) return;
        clearTimeout(timer); ov.remove(); ov = null;
        document.removeEventListener('keydown', onKey, true); window.removeEventListener('resize', place);
        back.cv.forEach(([p, cv, mev]) => { p.dataset.cv = cv; if (mev) p.dataset.mev = mev; });
        selectedCkClientId = back.ck;
        peek(back.tab); if (back.nav) navMark(back.nav);
        ckSeenSnap = back.seen;
        PTTour.on = false;
        window.scrollTo(0, back.y);
        const b = $('#tourBtn'); if (b) b.focus({ preventScroll: true });
    }
    window.PTTour = { on: false, start, close };
})();
