/* =========================================================================
   CHẤN THƯƠNG DO TẬP LUYỆN (trang trong Phục hồi vận động, #rhCard) + GIÃN CƠ (mục riêng trong tab Plan tập, #stCard)
   - Nội dung: gym-data.js. Tiện ích vẽ (nút, chip, đầu trang...) và CSS .rh-* lấy từ rehab.js qua RH.ui.
   - Thêm vào buổi tập: bài thêm vào có ax: 'pre' (đầu buổi) hoặc 'end' (cuối buổi). Bài có ax:
       không ký hiệu A/B/C, không tính vào số set và điểm plan, "Xếp lại" vẫn giữ (locked);
       nw: 1 = không dùng tạ, nên không hiện ở bảng Tăng tạ và trang khách không có ô ghi kg.
   ========================================================================= */
(function () {
    'use strict';
    var G = window.GYM_DATA, U = RH.ui, D = U.D, V = U.V, T = U.T, H = U.H, ic = U.ic, words = U.words, btn = U.btn, chip = U.chip;
    var S = { tab: 's', mus: '', day: '' }; /* tab: d = trước tập, s = sau tập, rec = phục hồi; mus: '' = theo buổi đang chọn; day: 'mã ngày|ca' */
    var EACH = {}; words(G.EACH).forEach(function (c) { EACH[c] = 1; });

    /* ---------- Bài: gộp bài giãn (ST) và bài phục hồi (EX) về một dạng ---------- */
    function fromEx(c) { var e = D.EX[c]; return { n: e[0], how: e[1], vid: U.vidUrl(e), side: EACH[c], ex: e }; }
    function stOf(c) {
        var s = G.ST[c], o = s[3].charAt(0) === '@' ? fromEx(s[3].slice(1)) : { n: s[3], how: s[4], vid: 'https://www.youtube.com/watch?v=' + s[5] };
        return { n: o.n, how: o.how, vid: o.vid, side: s[2], dose: s[1], at: s[0] === 'd' ? 'pre' : 'end', nw: 1 };
    }
    function painOf(x, at) { /* 'mã:liều', mã bắt đầu bằng s. là bài giãn */
        var a = x.split(':'), o = a[0].slice(0, 2) === 's.' ? stOf(a[0].slice(2)) : fromEx(a[0]);
        return { n: o.n, how: o.how, vid: o.vid, side: o.side, dose: a[1], at: at, nw: /s$/.test(a[1]) || (o.ex && o.ex[2] === 'nhe') ? 1 : 0 };
    }
    function name(o) { return o.n.split('|')[1]; } /* tên trong plan luôn là tiếng Anh, giống Thư viện */
    function doseTxt(o) { var d = o.dose.split('x'); return d[0] + ' × ' + (/s$/.test(d[1]) ? parseInt(d[1], 10) + ' ' + T('giây|sec') : d[1] + ' ' + T('lần|reps')) + (o.side ? ', ' + T('mỗi bên|each side') : ''); }
    function minutes(L) {
        return Math.max(1, Math.round(L.reduce(function (t, o) { var d = o.dose.split('x'), s = /s$/.test(d[1]) ? parseInt(d[1], 10) : d[1] * 3; return t + d[0] * (s * (o.side ? 2 : 1) + (o.nw ? 10 : 45)); }, 0) / 60));
    }

    /* ---------- Buổi tập nhận bài ---------- */
    function slots() {
        var pl = getWpPlan(selectedWpClientId), sh = wpShowShifts(pl), out = [];
        pl.days.forEach(function (d, i) { [1, 2].forEach(function (n) {
            if (n === 2 && !(sh && d.hasShift2)) return;
            out.push({ k: d.id + '|' + n, d: d, n: n, i: i, label: 'DAY ' + (i + 1) + (sh && d.hasShift2 ? ' • ' + T('Ca|Session') + ' ' + n : '') });
        }); });
        return out;
    }
    function slot() { var L = slots(); return L.find(function (x) { return x.k === S.day; }) || L[0]; }
    function has(o) { var s = slot(); return s ? wpGetExList(s.d, s.n).find(function (e) { return e.ax && normVN(e.name) === normVN(name(o)); }) : null; }
    function dayBar() {
        var L = slots(), s = slot();
        if (!appState.clients.length) return '<p class="gy-day">' + H('Thêm khách trước để đưa bài vào buổi tập.|Add a client first to put exercises into a workout.') + '</p>';
        if (!s) return '<div class="gy-day"><span>' + H('Khách chưa có ngày tập nào.|This client has no training days yet.') + '</span>' + btn('gday', 'Tạo DAY 1|Create DAY 1', '', 'fa-plus') + '</div>';
        if (wpIsLocked()) return '<div class="gy-day"><span>' + ic('fa-lock') + ' ' + H('Plan đang khóa vì đã bấm Xong.|The plan is locked because it was marked done.') + '</span>' + btn('gopen', 'Mở khóa để thêm|Unlock to add', '', 'fa-lock-open') + '</div>';
        return '<label class="gy-day"><span>' + H('Thêm vào buổi|Add to') + '</span><select data-g="day">' + L.map(function (x) {
            var t = String(x.d.dayTitle || '').trim(); if (window.PT_LANG && t) t = PT_LANG.tr(t) || t;
            return '<option value="' + esc(x.k) + '"' + (x.k === s.k ? ' selected' : '') + '>' + esc(x.label + (t ? ': ' + t : '')) + '</option>';
        }).join('') + '</select></label>';
    }
    /* Đầu buổi: chèn sau các bài khởi động đang có. Cuối buổi: thêm vào cuối. */
    function put(L) {
        var s = slot(); L = L.filter(function (o) { return !has(o); });
        if (!s || !L.length || wpBlocked()) return;
        U.edit(function () {
            var list = wpGetExList(s.d, s.n), t = Date.now(), at = 0;
            while (at < list.length && list[at].ax !== 'end' && (wpNoCode(list[at]) || wpaExMk(list[at]) === 'warm')) at++;
            L.forEach(function (o, i) {
                var d = o.dose.split('x'), it = {
                    id: 'ex_' + t + '_' + i + Math.floor(Math.random() * 999), code: '', noCode: true, name: name(o), sets: d[0], reps: d[1], rir: '',
                    rest: o.nw ? '10s' : '45s', note: o.n.split('|')[0] + (o.side ? ', mỗi bên' : ''), vid: o.vid, mk: 'warm', ax: o.at, locked: true
                };
                if (o.nw) it.nw = 1;
                if (o.at === 'pre') list.splice(at++, 0, it); else list.push(it);
            });
            wpRelabel(list);
        }, (L.length > 1 ? L.length + ' ' + T('bài|exercises') : '"' + T(L[0].n) + '"') + ' ' + T('vào|to') + ' ' + s.label, en() ? 'Added ' : 'Đã thêm ');
        renderWp();
    }
    function take(o) {
        var s = slot(), e = has(o); if (!e || wpBlocked()) return;
        U.edit(function () {
            var L = wpGetExList(s.d, s.n).filter(function (x) { return x.id !== e.id; });
            if (s.n === 2) s.d.exercisesShift2 = L; else s.d.exercises = L;
            wpRelabel(L);
        }, '"' + T(o.n) + '" ' + T('khỏi|from') + ' ' + s.label, en() ? 'Removed ' : 'Đã bỏ ');
        renderWp();
    }
    function en() { return appLang() === 'en'; }

    /* ---------- Danh sách bài, mỗi bài có nút thêm / đã thêm ---------- */
    var SHOW = {}, BULK = {}; /* bài đang hiện trên trang, theo mã nút */
    function rows(L, key) {
        return '<ul class="rh-exs">' + L.map(function (o, i) {
            var k = key + i, on = !!has(o), can = !!slot() && !wpIsLocked(); SHOW[k] = o;
            return '<li class="rh-ex"><div><b>' + H(o.n) + '</b><p>' + H(o.how) + '</p><p class="rh-dose">' + doseTxt(o) + '</p></div><div class="gy-acts">' +
                '<button type="button" class="gy-add' + (on ? ' on' : '') + '" data-a="gput" data-x="' + k + '" aria-pressed="' + on + '"' + (can ? '' : ' disabled') + ' aria-label="' + H(on ? 'Bỏ khỏi buổi tập|Remove from the workout' : 'Thêm vào buổi tập|Add to the workout') + ': ' + H(o.n) + '">' + ic(on ? 'fa-check' : 'fa-plus') + '<span>' + H(on ? 'Đã thêm|Added' : 'Thêm|Add') + '</span></button>' +
                '<a class="rh-vid" target="_blank" rel="noopener" href="' + o.vid + '" aria-label="' + H('Xem video|Watch video') + ': ' + H(o.n) + '">' + ic('fa-play') + '<span>Video</span></a></div></li>';
        }).join('') + '</ul>';
    }
    function bulk(key, L, label) {
        BULK[key] = L; var left = L.filter(function (o) { return !has(o); }).length, can = !!slot() && !wpIsLocked();
        return '<button type="button" class="rh-btn pri wide" data-a="gbulk" data-x="' + key + '"' + (can && left ? '' : ' disabled') + '>' + ic(left ? 'fa-plus' : 'fa-check') + '<span>' + (left || !can ? H(label) + ' ' + L.length + ' ' + H('bài|exercises') + ' (' + H('khoảng|about') + ' ' + minutes(L) + ' ' + H('phút|min') + ')' : H('Đã có đủ trong|All in') + ' ' + esc(slot().label)) + '</span></button>';
    }
    function srcs(keys, more, intro) {
        return '<details class="rh-box"><summary>' + H('Nguồn khoa học|Scientific sources') + '</summary><p class="rh-ev">' + H(intro) + '</p><ul class="rh-src">' +
            words(keys).map(function (k) { return G.SRC[k]; }).concat(words(more).map(function (k) { return D.SRC[k]; })).map(function (s) { return '<li><a target="_blank" rel="noopener" href="' + esc(s[1]) + '">' + H(s[0]) + '</a></li>'; }).join('') + '</ul></details>';
    }

    /* =====================  CHẤN THƯƠNG DO TẬP LUYỆN  ===================== */
    function entry() {
        return '<button type="button" class="rh-row gy-entry" data-a="pick" data-x="gym">' + ic('fa-dumbbell') + '<span class="rh-row-t"><b>' + H('Chấn thương do tập luyện|Training injuries') + '</b><small>' +
            H('Đau vai, lưng, gối, khuỷu...: sửa bài đang làm đau và thêm bài phục hồi vào buổi tập|Shoulder, back, knee, elbow...: fix the lift that hurts and add recovery exercises to the workout') + '</small></span>' + ic('fa-chevron-right') + '</button>';
    }
    function pickSeg(g) {
        var b = function (k, on, t) { return '<button type="button" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '" data-a="gtab" data-x="' + k + '">' + H(t) + '</button>'; };
        return lqSegHtml('rhpick', !g, b('gym', g, 'Do tập luyện|From training'), b('all', !g, 'Tất cả chấn thương|All injuries'), 'mode-seg gy-seg');
    }
    function pickList() {
        return '<div class="rh-list">' + G.PREG.map(function (r) {
            return '<h4>' + H(r[1]) + '</h4>' + G.PAIN.filter(function (p) { return p.r === r[0]; }).map(function (p) {
                return '<button type="button" class="rh-row" data-a="pain" data-x="' + p.id + '"><span class="rh-row-t"><b>' + H(p.n) + '</b><small>' + H(p.at) + '</small></span>' + (p.hot ? '<span class="rh-tag gy-hot">' + H('Hay gặp nhất|Most common') + '</span>' : '') + ic('fa-chevron-right') + '</button>';
            }).join('');
        }).join('') + '</div>' + U.disc();
    }
    U.VIEWS.pain = function () {
        var p = G.PAIN.find(function (x) { return x.id === V.pain; }), x = U.BY[p.link];
        var pre = words(p.pre).map(function (c) { return painOf(c, 'pre'); }), end = words(p.end).map(function (c) { return painOf(c, 'end'); });
        var main = '<section class="rh-box">' + dayBar() + bulk('pain', pre.concat(end), 'Thêm cả bộ|Add all') +
            '<h4>' + H('Đầu buổi, sau khởi động|Start of session, after the warm-up') + '</h4>' + rows(pre, 'a') +
            '<h4>' + H('Cuối buổi|End of session') + '</h4>' + rows(end, 'b') + '</section>';
        var side = '<section class="rh-box"><h4>' + ic('fa-right-left') + H('Bài hay làm đau, đổi thế nào|Lifts that often hurt, and what to change') + '</h4><ul class="gy-fix">' + p.fix.map(function (f) { return '<li><b>' + H(f[0]) + '</b><span>' + H(f[1]) + '</span></li>'; }).join('') + '</ul>' +
            '<h4>' + ic('fa-bullseye') + H('Nên tập khỏe thêm|Worth strengthening') + '</h4><p>' + H(p.weak) + '</p></section>' +
            '<section class="rh-box"><h4>' + ic('fa-gauge-high') + H('Đau bao nhiêu thì vẫn tập được?|How much pain is acceptable?') + '</h4><p>' + H('Từ 3/10 trở xuống khi tập và sáng hôm sau không nặng hơn thì tiếp tục. Quá mức đó thì giảm tạ, rút ngắn tầm hoặc bỏ bài đang làm đau.|Up to 3/10 while training, and no worse the next morning, is fine to continue. Beyond that, cut load, shorten the range or drop the lift that hurts.') + '</p></section>' +
            '<section class="rh-box rh-red"><h4>' + ic('fa-triangle-exclamation') + H('Gặp dấu hiệu này thì ngừng và đi khám|Stop and get checked if') + '</h4><ul><li>' + H(x.red) + '</li>' + D.RED.map(function (r) { return '<li>' + H(r) + '</li>'; }).join('') + '</ul></section>' +
            '<section class="rh-box"><h4>' + H('Đau kéo dài quá 2 tuần hoặc phải bỏ tập?|Lasting over 2 weeks, or stopping you training?') + '</h4><p>' + H('Dùng kế hoạch 4 giai đoạn theo mức đau, tự lên link của khách.|Use the 4-phase plan guided by pain. It goes to the client link on its own.') + '</p>' + btn('gplan', 'Tạo kế hoạch phục hồi|Create a recovery plan', '', 'fa-arrow-right', p.link) + '</section>' +
            srcs('inj gym ' + (p.src || ''), x.src, 'Cách chọn bài và số set do app sắp xếp dựa trên các nguồn này, chưa có nghiên cứu nào thử đúng bộ bài này.|The app chose the exercises and sets based on these sources. No study has tested this exact set.');
        return U.top(H(p.n), H(p.at)) + '<div class="rh-cols"><div>' + main + '</div><div>' + side + '</div></div>' + U.disc();
    };

    /* =====================  GIÃN CƠ  ===================== */
    function musOf(s) { /* nhóm cơ tập trong buổi, theo thứ tự bài */
        var out = []; if (!s) return out;
        wpGetExList(s.d, s.n).forEach(function (e) {
            if (e.ax) return; var mk = wpaExMk(e), m = mk && G.MUS.find(function (x) { return words(x.mk).indexOf(mk) >= 0; });
            if (m && out.indexOf(m) < 0) out.push(m);
        });
        return out;
    }
    function picked() { var m = S.mus && G.MUS.find(function (x) { return x.id === S.mus; }), L = m ? [m] : musOf(slot()); return L.length ? L : [G.MUS[0]]; }
    function stretchTab(t) {
        var L = picked(), seen = {}, sug = [], all = [], i, body = '';
        L.forEach(function (m) {
            var c = words(m[t]).filter(function (k) { return !seen[k] && (seen[k] = 1); }).map(stOf), r = t === 's' ? words(m.r).map(stOf) : [];
            if (c.length || r.length) all.push([m, c, r]);
        });
        if (L.length === 1) sug = all[0] ? all[0][1] : []; /* 1 nhóm: cả nhóm; cả buổi: mỗi nhóm 1 bài, tối đa 6; ít hơn 3 nhóm thì lấy thêm bài thứ hai */
        else for (i = 0; i < 2 && (!i || sug.length < 3); i++) all.forEach(function (a) { if (a[1][i] && sug.length < 6) sug.push(a[1][i]); });
        all.forEach(function (a) {
            body += '<section class="rh-box"><h4>' + H(a[0].n) + '</h4>' + rows(a[1], a[0].id) + (a[2].length ? '<h5>' + H('Lăn bọt, nếu có ống lăn|Foam rolling, if you have a roller') + '</h5>' + rows(a[2], a[0].id + 'r') : '') + '</section>';
        });
        var tip = t === 'd' ? 'Trước tập chỉ cần bài có cử động. Giãn giữ yên quá 60 giây mỗi nhóm cơ ngay trước khi nâng làm giảm sức khoảng 4–7%; dưới 60 giây thì gần như không ảnh hưởng.|Before lifting, stick to moving drills. Holding a stretch over 60 seconds per muscle right before lifting costs about 4–7% strength; under 60 seconds it barely matters.'
            : 'Giãn sau tập giúp dẻo hơn, không giúp bớt đau mỏi hay phục hồi nhanh hơn. Căng tới mức kéo nhẹ, không ép đau. Tập tạ hết tầm cũng làm dẻo tương đương.|Stretching after training builds flexibility. It does not reduce soreness or speed recovery. Go to a light pull, never pain. Lifting through a full range builds similar flexibility.';
        return '<p class="gy-tip">' + ic('fa-lightbulb') + '<span>' + H(tip) + '</span></p>' + dayBar() + bulk('st', sug, 'Thêm bộ gợi ý|Add the suggested') + '<div class="gy-grid">' + body + '</div>' +
            srcs(t === 'd' ? 'delphi static60' : 'delphi afonso rom roll', '', 'Số set và thời gian giữ theo các nguồn này; cách chọn bài cho từng nhóm cơ do app sắp xếp.|Sets and hold times follow these sources; the choice of stretch for each muscle was made by the app.');
    }
    function recTab() {
        var row = function (h, t) { return '<p><b>' + H(h) + ':</b> ' + H(t) + '</p>'; };
        return '<div class="rh-cols"><div>' + picked().map(function (m) {
            return '<section class="rh-box gy-rec"><h4>' + H(m.n) + '</h4>' + row('Mức mỏi|Soreness', G.SORE[m.sore]) + row('Vận động nhẹ hôm sau|Light work next day', m.light) + '<p class="rh-c-r"><b>' + H('Đi khám nếu|Get checked if') + ':</b> ' + H(m.warn) + '</p></section>';
        }).join('') + '</div><div><section class="rh-box rh-red"><p>' + H(G.RHABDO) + '</p></section>' +
            '<section class="rh-box gy-rec">' + G.REC.map(function (r) { return '<h4>' + H(r[0]) + '</h4><p>' + H(r[1]) + '</p>'; }).join('') + '</section>' +
            srcs('dupuy afonso roll cold nine fail korak delphi rhabdo', '', 'Phần lớn nghiên cứu có ít người và mức tin cậy thấp đến vừa. Chưa có số giờ phục hồi chuẩn cho từng nhóm cơ.|Most of these studies are small, with low to moderate certainty. There is no proven recovery time for each muscle.') + '</div></div>';
    }
    var TABS = [['d', 'Trước tập|Before'], ['s', 'Sau tập|After'], ['rec', 'Phục hồi|Recovery']];
    function stretch() {
        var el = document.getElementById('stCard'); if (!el) return;
        if (!el.firstElementChild) el.innerHTML = '<div class="rh" data-no-tr><div id="stHead"></div><div id="stSeg" class="lq-seg lq-light mode-seg seg3 gy-seg"><i id="stThumb" class="lq-thumb" aria-hidden="true"></i>' +
            TABS.map(function (t) { return '<button type="button" data-a="gst" data-x="' + t[0] + '">' + H(t[1]) + '</button>'; }).join('') + '</div><div id="stBody" class="gy-body"></div></div>';
        var cs = appState.clients, s = slot(), byDay = musOf(s), i = TABS.findIndex(function (t) { return t[0] === S.tab; });
        document.getElementById('stHead').innerHTML = '<div class="rh-head"><label class="rh-cl"><span>' + H('Chọn khách|Choose client') + '</span><select data-g="client">' + cs.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === selectedWpClientId ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select></label></div>';
        lqSegUpdate('stSeg', 'stThumb', S.tab, i === 1); document.getElementById('stSeg').classList.toggle('m3', i === 2);
        el.querySelectorAll('[data-a="gst"]').forEach(function (b) { var on = b.dataset.x === S.tab; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
        var one = S.mus || (byDay.length ? '' : G.MUS[0].id);
        document.getElementById('stBody').innerHTML = '<div class="rh-chips">' + (byDay.length ? chip('gmus', '', T('Theo|From') + ' ' + s.label, !one) : '') + G.MUS.map(function (m) { return chip('gmus', m.id, m.n, one === m.id); }).join('') + '</div>' + (S.tab === 'rec' ? recTab() : stretchTab(S.tab)) + U.disc();
    }

    /* ---------- Bấm nút: dùng chung cho 2 khung ---------- */
    function redraw() { if (document.getElementById('tab3').dataset.cv === 'stretch') stretch(); else RH.render(); }
    var A = {
        gtab: function (x) { V.tab = x; RH.render(); },
        pain: function (x) { V.pain = x; U.go('pain'); },
        gplan: function (x) { U.fill(x); V.from = 'pain'; U.go('safe'); },
        gput: function (x) { var o = SHOW[x]; if (o) { if (has(o)) take(o); else put([o]); redraw(); } },
        gbulk: function (x) { put(BULK[x]); redraw(); },
        gday: function () { wpAddDay(); redraw(); },
        gopen: function () { wpReopen(); redraw(); },
        gst: function (x) { S.tab = x; stretch(); },
        gmus: function (x) { S.mus = x; stretch(); }
    };
    Object.keys(A).forEach(function (k) { U.ACT[k] = A[k]; });
    var card = document.getElementById('stCard');
    card.addEventListener('click', function (e) { var b = e.target.closest('[data-a]'); if (b && !b.disabled && A[b.dataset.a]) A[b.dataset.a](b.dataset.x); });
    [card, document.getElementById('rhCard')].forEach(function (c) { c.addEventListener('change', function (e) {
        var g = e.target.dataset.g; if (g === 'day') { S.day = e.target.value; redraw(); }
        else if (g === 'client') { S.day = ''; pickClient(e.target.value); renderWp(); redraw(); }
    }); });

    var css = document.createElement('style');
    css.textContent = [
        '.rh-v-pain { max-width: 1100px; } #rhCard, #stCard { overflow-x: clip; } .gy-body { display: flex; flex-direction: column; gap: 14px; }',
        '.lq-seg.lq-light.mode-seg.gy-seg { width: 100%; max-width: 440px; } .lq-seg.lq-light.mode-seg.gy-seg > button { height: 40px; line-height: 40px; font-size: 13px; }',
        '.gy-entry > i:first-child { flex: none; width: 40px; height: 40px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 16px; color: var(--rg); background: var(--rgb); }',
        '.gy-hot { color: var(--rg); }',
        '.gy-day { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; font-weight: 700; font-size: 13px; } .gy-day select { flex: 1 1 180px; min-width: 0; max-width: 420px; height: 44px; padding: 0 12px; font-size: 16px; font-weight: 700; background: var(--flat-card); color: var(--flat-ink); border: 1px solid var(--flat-line); border-radius: 10px; }',
        '.gy-acts { flex: none !important; display: flex; flex-direction: column; gap: 6px; } .gy-acts .rh-vid { justify-content: center; }',
        '.gy-add { min-height: 40px; padding: 0 11px; border-radius: 10px; border: 1px solid var(--flat-ink); display: inline-flex; align-items: center; justify-content: center; gap: 6px; font-size: 12px; font-weight: 700; white-space: nowrap; } .gy-add.on { background: var(--rgb); border-color: var(--rg); color: var(--rg); } .gy-add:disabled { opacity: .4; cursor: not-allowed; }',
        '.gy-fix { display: flex; flex-direction: column; gap: 9px; } .gy-fix b, .gy-fix span { display: block; } .gy-fix b { font-size: 13px; color: var(--flat-mute); font-weight: 700; }',
        '.gy-tip { display: flex; gap: 9px; font-size: 13px; max-width: 80ch; } .gy-tip i { margin-top: 3px; color: var(--ry); }',
        '.gy-grid { display: grid; gap: 12px; align-items: start; } @media (min-width: 900px) { .gy-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } } .gy-grid h5 { font-size: 12.5px; font-weight: 700; color: var(--flat-mute); margin: 4px 0 0; }',
        '.gy-rec p { font-size: 13.5px; }',
        '@media (max-width: 420px) { .gy-acts .rh-vid { width: auto; } }'
    ].join('\n');
    document.head.appendChild(css);

    window.GYM = { entry: entry, pickSeg: pickSeg, pickList: pickList, render: stretch, open: function () { S.mus = ''; stretch(); } };
})();
