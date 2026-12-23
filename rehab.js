/* =========================================================================
   PHỤC HỒI VẬN ĐỘNG: phần chạy và giao diện (vẽ vào #rhCard trong tab Plan tập)
   - Nội dung: rehab-data.js (bài, mốc, nguồn) + rehab-list.js (chấn thương).
   - Lưu ở appState.rehabPlans[mã khách] = { list: [ item ] }, mỗi item:
       { k: khóa, id: mã chấn thương, inj: mã "chấn thương cần tránh" của Tự động xếp plan, side: ''|'L'|'R'|'B',
         ph: giai đoạn 0-3, ok: { 'giai đoạn.mã mốc': 1 }, log: [{ d: ngày, p: đau 0-10, a: -1 đỡ | 0 như cũ | 1 đau hơn, h: giai đoạn }],
         at: ngày bắt đầu, note: ghi chú, ns: 1 = khách xem được ghi chú trên link, done: ngày xong }
   - Chữ viết 'Tiếng Việt|English', lấy ra bằng T().
   - Chấn thương do tập luyện (trang 'pain', tab đầu của trang chọn) và mục Giãn cơ nằm ở gym.js + gym-data.js.
   - Các bước: home (kế hoạch của khách) → pick (chọn chấn thương) → safe (hỏi an toàn) → plan (trang kế hoạch)
   ========================================================================= */
(function () {
    'use strict';
    var D = window.RH_DATA, V = { v: 'home', q: '', r: '', id: '', k: '', see: -1, red: null, doc: false, a: {}, ph: -1, side: '', p: null, am: null };
    var BY = {}; D.LIST.forEach(function (x) { BY[x.id] = x; });

    /* ---------- Tiện ích ---------- */
    function en() { return appLang() === 'en'; }
    function T(s) { s = String(s == null ? '' : s); var i = s.indexOf('|'); return i < 0 ? s : (en() ? s.slice(i + 1) : s.slice(0, i)); }
    function H(s) { return esc(T(s)); }
    function words(s) { return String(s || '').split(' ').filter(Boolean); }
    function ic(n) { return '<i class="fa-solid ' + n + '" aria-hidden="true"></i>'; }
    function today() { return localYMD(new Date()); }
    function dm(d) { return en() ? d.slice(5, 7) + '/' + d.slice(8) : d.slice(8) + '/' + d.slice(5, 7); }
    function days(d) { return Math.max(0, Math.round((ymdToDate(today()) - ymdToDate(d)) / 864e5)); }
    function regionOf(r) { return (D.REGION.find(function (x) { return x[0] === r; }) || ['', ''])[1]; }
    function hasSide(x) { return ['co', 'lung', 'chung'].indexOf(x.r) < 0; }
    var SIDE = { L: 'bên trái|left', R: 'bên phải|right', B: 'hai bên|both sides' };

    /* ---------- Dữ liệu của khách ---------- */
    function cid() { return selectedWpClientId; }
    function plansOf(id) { var m = appState.rehabPlans && appState.rehabPlans[id]; return m && Array.isArray(m.list) ? m.list : []; }
    function cur() { return plansOf(cid()).find(function (x) { return x.k === V.k; }); }
    function add(item) {
        if (!appState.rehabPlans || typeof appState.rehabPlans !== 'object') appState.rehabPlans = {};
        var m = appState.rehabPlans[cid()]; if (!m || !Array.isArray(m.list)) m = appState.rehabPlans[cid()] = { list: [] };
        m.list.unshift(item);
    }

    /* ---------- Đọc mức đau: g = xanh, y = vàng, r = đỏ ---------- */
    function limOf(x) { return x.lim || [3, 5]; }
    function colorOf(x, l) {
        var m = limOf(x), n = l.p <= m[0] ? 0 : l.p <= m[1] ? 1 : 2;
        if (l.a === 1 && n < 2) n++;
        return 'gyr'.charAt(n);
    }
    /* Số lần báo cùng màu liền nhau gần nhất, chỉ tính trong giai đoạn đang tập */
    function streak(it, x) {
        var L = (it.log || []).filter(function (l) { return l.h === it.ph; }), c = '', n = 0;
        for (var i = L.length - 1; i >= 0; i--) { var k = colorOf(x, L[i]); if (!c) c = k; if (k !== c) break; n++; }
        return { c: c, n: n };
    }
    function okList(x, ph) { return words(x.ph[ph][1]); }
    function okDone(it, x, code) { return code === 'taixanh' ? (function (s) { return (s.c === 'g' && s.n >= 3) || !!it.ok[it.ph + '.taixanh']; })(streak(it, x)) : !!it.ok[it.ph + '.' + code]; }
    function leftOf(it, x) { return okList(x, it.ph).filter(function (c) { return !okDone(it, x, c); }).length; }

    /* Lời khuyên theo các lần báo gần đây: { c: màu, t: câu chính, s: giải thích, act: nút, ease: hiện bài nhẹ hơn } */
    function advice(it, x) {
        var s = streak(it, x), left = leftOf(it, x), w = x.sym ? 'triệu chứng|symptoms' : 'đau|pain', bone = limOf(x)[0] === 0;
        if (!s.c) return { c: '', t: 'Báo mức ' + T(w) + ' sau mỗi lần tập|Log ' + T(w) + ' after each session', s: 'Kế hoạch sẽ tự khuyên giữ nguyên, tăng hay lùi theo các lần báo.|The plan then advises whether to hold, progress or step back.' };
        if (s.c === 'g') {
            if (!left && it.ph < 3) return { c: 'g', t: 'Đủ mốc, sang giai đoạn tiếp được|All milestones met, ready for the next phase', s: 'Tuần đầu ở giai đoạn mới nên tập nhẹ hơn mức mình nghĩ.|Go lighter than you think in the first week of a new phase.', act: 'next' };
            if (!left) return { c: 'g', t: 'Đủ mốc của giai đoạn cuối|Final milestones met', s: 'Có thể đánh dấu đã hồi phục và về plan tập thường.|You can mark this as recovered and return to the normal plan.', act: 'finish' };
            return { c: 'g', t: 'Ổn, có thể tăng nhẹ|Fine, you can add a little', s: 'Mỗi lần chỉ tăng một thứ: tạ, tầm cử động hoặc thời gian.|Change one thing at a time: load, range or duration.' };
        }
        if (s.c === 'y') return { c: 'y', t: 'Giữ nguyên mức này, chưa tăng|Hold this level, do not add yet', s: 'Mức này còn chấp nhận được. Tăng lại khi báo xanh.|This is still acceptable. Progress again once a check is green.' };
        if (s.n >= 3) return { c: 'r', t: 'Đỏ ' + s.n + ' lần liền, nên đi khám lại|' + s.n + ' reds in a row, see a clinician again', s: 'Tạm chỉ làm bài nhẹ cho tới khi được khám.|Only do the gentle exercises until you are checked.', act: it.ph > 0 ? 'back' : '', ease: 1 };
        if (s.n === 2) return { c: 'r', t: it.ph > 0 ? 'Đỏ 2 lần liền, nên lùi một giai đoạn|2 reds in a row, step back one phase' : 'Đỏ 2 lần liền, giảm còn khoảng một nửa|2 reds in a row, cut to about half', s: 'Lùi lại giúp chỗ đau dịu, không phải mất công tập.|Stepping back lets it settle; you do not lose your progress.', act: it.ph > 0 ? 'back' : '', ease: 1 };
        if (bone) return { c: 'r', t: 'Có đau ở xương, ngừng việc gây đau|Bone pain, stop what causes it', s: 'Chờ hết đau hẳn rồi làm lại ở mức thấp hơn. Còn đau khi đi bộ thì khám lại.|Wait until pain is gone, then restart lower. See a doctor if walking still hurts.', ease: 1 };
        return { c: 'r', t: 'Quá mức, giảm tải 1–2 ngày|Too much, ease off for 1–2 days', s: 'Làm các bài nhẹ bên dưới, dịu rồi quay lại với khoảng nửa mức cũ.|Do the gentle exercises below, then return at about half the previous level.', ease: 1 };
    }

    /* ---------- Vẽ ---------- */
    var EV = { 3: 'Có hướng dẫn điều trị hoặc nhiều thử nghiệm|Backed by guidelines or many trials', 2: 'Có nghiên cứu nhưng còn ít|Some studies, still limited', 1: 'Chủ yếu là ý kiến chuyên gia|Mostly expert opinion' };
    var DISC = 'Đây là hướng dẫn tham khảo cho huấn luyện viên, không thay cho khám và chỉ định của bác sĩ hoặc kỹ thuật viên vật lý trị liệu.|This is reference guidance for coaches. It does not replace assessment or advice from a doctor or physiotherapist.';
    function disc() { return '<p class="rh-disc">' + ic('fa-circle-info') + '<span>' + H(DISC) + '</span></p>'; }
    function btn(a, label, cls, icon, arg) { return '<button type="button" class="rh-btn ' + (cls || '') + '" data-a="' + a + '"' + (arg != null ? ' data-x="' + esc(String(arg)) + '"' : '') + '>' + (icon ? ic(icon) : '') + '<span>' + H(label) + '</span></button>'; }
    function top(title, sub) { return '<div class="rh-top"><button type="button" class="rh-ib" data-a="back" aria-label="' + H('Quay lại|Back') + '">' + ic('fa-chevron-left') + '</button><div><h3>' + title + '</h3>' + (sub ? '<p>' + sub + '</p>' : '') + '</div></div>'; }
    function bar(ph, done) { var h = ''; for (var i = 0; i < 4; i++) h += '<i class="' + (done || i < ph ? 'full' : i === ph ? 'now' : '') + '"></i>'; return '<span class="rh-bar" aria-hidden="true">' + h + '</span>'; }
    function nameOf(it, x) { return H(x.n) + (it.side ? ' <small>' + H(SIDE[it.side]) + '</small>' : ''); }

    function vHome() {
        var cs = appState.clients, L = plansOf(cid());
        var h = '<div class="rh-head"><label class="rh-cl"><span>' + H('Chọn khách|Choose client') + '</span><select id="rhClient">' +
            cs.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === cid() ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select></label>' +
            (cs.length ? btn('pick', 'Thêm chấn thương|Add an injury', 'pri', 'fa-plus') : '') + '</div>' + (window.GYM ? GYM.entry() : '');
        if (!L.length) return h + '<div class="rh-empty">' + ic('fa-person-walking') + '<b>' + H('Chưa có kế hoạch phục hồi|No recovery plan yet') + '</b><p>' +
            H('Chọn chấn thương, trả lời vài câu, app xếp 4 giai đoạn theo mức đau và khả năng cử động, không chia theo set, rep hay buổi.|Pick an injury and answer a few questions. The app lays out 4 phases based on pain and ability, not sets, reps or sessions.') + '</p></div>' + disc();
        h += '<div class="rh-list">' + L.map(function (it) {
            var x = BY[it.id]; if (!x) return '';
            var a = advice(it, x);
            return '<button type="button" class="rh-row" data-a="open" data-x="' + esc(it.k) + '"><span class="rh-row-t"><b>' + nameOf(it, x) + '</b><small>' +
                (it.done ? H('Đã hồi phục|Recovered') + ' ' + dm(it.done) : H('Giai đoạn|Phase') + ' ' + (it.ph + 1) + ': ' + H(D.PHASE[it.ph][0]) + ' • ' + H('ngày thứ|day') + ' ' + (days(it.at) + 1)) + '</small>' + bar(it.ph, it.done) +
                (it.done ? '' : '<em class="rh-c-' + (a.c || 'n') + '">' + H(a.t) + '</em>') + '</span>' + ic('fa-chevron-right') + '</button>';
        }).join('') + '</div>';
        return h + disc();
    }

    function found() {
        var q = normVN(V.q);
        return D.LIST.filter(function (x) { return q ? normVN(x.n + ' ' + x.about + ' ' + regionOf(x.r)).indexOf(q) >= 0 : (!V.r || x.r === V.r); });
    }
    function pickList() {
        var L = found(), last = '';
        if (!L.length) return '<div class="rh-empty"><b>' + H('Không thấy chấn thương này|No match') + '</b><p>' + H('Thử từ khác, hoặc chọn nhóm "Loại chung" cho căng cơ, đau gân, bong gân, sau gãy xương.|Try another word, or use "General" for strains, tendon pain, sprains and fractures.') + '</p></div>';
        return L.map(function (x) {
            var hd = x.r !== last ? '<h4>' + H(regionOf(x.r)) + '</h4>' : ''; last = x.r;
            return hd + '<button type="button" class="rh-row" data-a="inj" data-x="' + x.id + '"><span class="rh-row-t"><b>' + H(x.n) + '</b><small>' + H(x.about) + '</small></span>' + (x.doc ? '<span class="rh-tag">' + H('Cần bác sĩ cho phép|Doctor clearance') + '</span>' : '') + ic('fa-chevron-right') + '</button>';
        }).join('');
    }
    function vPick() {
        var g = window.GYM && V.tab === 'gym', seg = window.GYM ? GYM.pickSeg(g) : '';
        if (g) return top(H('Chọn chỗ đau|Choose where it hurts'), H('Chạm vào để xem cách sửa bài và bài phục hồi|Tap one for lift changes and recovery exercises')) + seg + GYM.pickList();
        return top(H('Chọn chấn thương|Choose the injury'), D.LIST.length + ' ' + H('loại, chia theo vùng|types, grouped by region')) + seg +
            '<label class="rh-search">' + ic('fa-magnifying-glass') + '<input id="rhQ" type="search" autocomplete="off" value="' + esc(V.q) + '" placeholder="' + H('Tìm: gối, bong gân, sau mổ...|Search: knee, sprain, surgery...') + '" aria-label="' + H('Tìm chấn thương|Search injuries') + '"></label>' +
            '<div class="rh-chips">' + [['', 'Tất cả|All']].concat(D.REGION).map(function (r) { return chip('reg', r[0], r[1], V.r === r[0] && !V.q); }).join('') + '</div>' +
            '<div class="rh-list" id="rhFound">' + pickList() + '</div>';
    }
    function chip(a, x, label, on) { return '<button type="button" class="rh-chip' + (on ? ' on' : '') + '" aria-pressed="' + !!on + '" data-a="' + a + '" data-x="' + esc(String(x)) + '">' + H(label) + '</button>'; }

    /* Câu hỏi để gợi ý giai đoạn bắt đầu */
    var ASK = [
        ['rest', 'Lúc nghỉ còn đau không?|Pain at rest?', ['Đau rõ (3/10 trở lên)|Clear pain (3/10 or more)', 'Ít hoặc không đau|Little or none']],
        ['move', 'Cử động chỗ đó thế nào?|How well does it move?', ['Còn hạn chế nhiều|Still quite limited', 'Gần bình thường|Nearly normal']],
        ['load', 'Dùng sức được tới đâu?|How much load can it take?', ['Chưa dám dùng sức|Not using it yet', 'Việc hằng ngày ổn|Daily tasks are fine', 'Tập tạ nhẹ cũng ổn|Light training is fine too']]
    ];
    function guess(x) {
        if (x.sym || V.id === 'ct_bua') return 0;
        var a = V.a; if (a.rest == null || a.move == null || a.load == null) return -1;
        if (!a.rest) return 0;
        if (!a.move || !a.load) return 1;
        return a.load === 1 ? 2 : 3;
    }
    function vSafe() {
        var x = BY[V.id], g = guess(x), ph = V.ph >= 0 ? V.ph : g, noAsk = x.sym || x.id === 'ct_bua';
        var h = top(H(x.n), H(x.about));
        h += '<div class="rh-box rh-red"><h4>' + ic('fa-triangle-exclamation') + H('Có dấu hiệu nào dưới đây không?|Any of these signs?') + '</h4><ul><li><b>' + H(x.red) + '</b></li>' + D.RED.map(function (r) { return '<li>' + H(r) + '</li>'; }).join('') + '</ul><div class="rh-chips">' +
            chip('red', 1, 'Có|Yes', V.red === 1) + chip('red', 0, 'Không có dấu hiệu nào|None of these', V.red === 0) + '</div></div>';
        if (V.red === 1) return h + '<div class="rh-box rh-stop"><b>' + H('Dừng ở đây và đi khám trước.|Stop here and get checked first.') + '</b><p>' + H('App không tạo kế hoạch khi có dấu hiệu nguy hiểm. Trường hợp nặng hoặc tăng nhanh thì gọi cấp cứu 115 (ở nước khác thì gọi số cấp cứu tại đó).|The app will not build a plan when a warning sign is present. If severe or fast-worsening, call your local emergency number (115 in Vietnam).') + '</p></div>' + disc();
        if (V.red !== 0) return h + disc();
        if (x.doc) h += '<label class="rh-ck rh-box"><input type="checkbox" id="rhDoc"' + (V.doc ? ' checked' : '') + '><span><b>' + H('Bác sĩ đã khám và cho phép tập|A doctor has checked this and allows exercise') + '</b><small>' + H('Chấn thương này bắt buộc. Có dặn riêng của bác sĩ thì làm theo bác sĩ.|Required for this injury. The doctor’s own instructions come first.') + '</small></span></label>';
        if (hasSide(x)) h += '<div class="rh-q"><b>' + H('Bên nào?|Which side?') + '</b><div class="rh-chips">' + ['L', 'R', 'B'].map(function (s) { return chip('side', s, { L: 'Trái|Left', R: 'Phải|Right', B: 'Hai bên|Both' }[s], V.side === s); }).join('') + '</div></div>';
        if (!noAsk) ASK.forEach(function (q) { h += '<div class="rh-q"><b>' + H(q[1]) + '</b><div class="rh-chips">' + q[2].map(function (o, i) { return chip('ask', q[0] + ':' + i, o, V.a[q[0]] === i); }).join('') + '</div></div>'; });
        if (ph >= 0) h += '<div class="rh-q"><b>' + H('Bắt đầu từ|Start from') + '</b><small>' + H(noAsk ? 'Loại này nên đi từ giai đoạn đầu.|This one should start from the first phase.' : x.doc ? 'App gợi ý theo câu trả lời. Bác sĩ dặn thấp hơn thì chọn thấp hơn.|Suggested from your answers. Pick a lower one if the doctor said so.' : 'App gợi ý theo câu trả lời, có thể chọn lại.|Suggested from your answers; you can change it.') + '</small><div class="rh-chips">' + D.PHASE.map(function (p, i) { return chip('sph', i, (i + 1) + '. ' + T(p[0]), ph === i); }).join('') + '</div></div>';
        var ready = ph >= 0 && (!x.doc || V.doc);
        return h + '<button type="button" class="rh-btn pri wide" data-a="make"' + (ready ? '' : ' disabled') + '>' + ic('fa-check') + '<span>' + H('Tạo kế hoạch phục hồi|Create the recovery plan') + '</span></button>' + disc();
    }

    /* Bài có mã video thì mở thẳng video, không có thì mở trang tìm kiếm */
    function vidUrl(e) { return e[4] ? 'https://www.youtube.com/watch?v=' + e[4] : 'https://www.youtube.com/results?search_query=' + encodeURIComponent(e[3]); }
    function exHtml(code) {
        var e = D.EX[code]; if (!e) return '';
        return '<li class="rh-ex"><div><b>' + H(e[0]) + '</b><p>' + H(e[1]) + '</p><p class="rh-dose">' + H(D.DOSE[e[2]]) + '</p></div>' +
            '<a class="rh-vid" target="_blank" rel="noopener" href="' + vidUrl(e) + '" aria-label="' + H(e[4] ? 'Xem video|Watch video' : 'Tìm video|Find a video') + ': ' + H(e[0]) + '">' + ic('fa-play') + '<span>' + H(e[4] ? 'Xem video|Video' : 'Tìm video|Search') + '</span></a></li>';
    }
    function vPlan() {
        var it = cur(), x = it && BY[it.id]; if (!x) { V.v = 'home'; return vHome(); }
        var see = V.see >= 0 ? V.see : it.ph, a = advice(it, x), m = limOf(x), mine = see === it.ph && !it.done;
        var h = top(nameOf(it, x), it.done ? H('Đã hồi phục|Recovered') + ' ' + dm(it.done) : H('Bắt đầu|Started') + ' ' + dm(it.at) + ' • ' + H(x.t));
        if (!it.done) h += '<div id="rhLink" class="rh-link">' + linkHtml() + '</div>';
        h += '<div class="rh-ph" role="group" aria-label="' + H('Giai đoạn|Phases') + '">' + D.PHASE.map(function (p, i) {
            return '<button type="button" data-a="see" data-x="' + i + '" aria-pressed="' + (i === see) + '" class="' + (i === see ? 'on ' : '') + (it.done || i < it.ph ? 'full' : i === it.ph ? 'now' : '') + '"><i>' + (it.done || i < it.ph ? ic('fa-check') : i + 1) + '</i><span>' + H(p[0]) + '</span></button>';
        }).join('') + '</div><p class="rh-goal">' + H(D.PHASE[see][1]) + '</p>';

        var ease = mine && a.ease && it.ph > 0 ? it.ph - 1 : see, side = '', main = '';
        if (see !== it.ph && !it.done) main += '<p class="rh-peek">' + H('Đang xem trước, khách đang ở giai đoạn|Preview only. The client is in phase') + ' ' + (it.ph + 1) + '. ' + '<button type="button" data-a="see" data-x="' + it.ph + '">' + H('Về giai đoạn đang tập|Back to current phase') + '</button></p>';
        main += '<section class="rh-box"><h4>' + H(ease !== see ? 'Bài nhẹ cho 1–2 ngày này|Gentle exercises for the next 1–2 days' : 'Bài tập|Exercises') + '</h4><ul class="rh-exs">' + words(x.ph[ease][0]).map(exHtml).join('') + '</ul></section>';

        /* Mốc sang giai đoạn sau */
        var left = mine ? leftOf(it, x) : 0;
        main += '<section class="rh-box"><h4>' + H(see < 3 ? 'Đạt đủ các mốc này thì sang giai đoạn sau|Meet all of these to move on' : 'Đạt đủ các mốc này là hồi phục|Meet all of these to finish') + '</h4>' + okList(x, see).map(function (c) {
            var on = mine ? okDone(it, x, c) : it.done || see < it.ph;
            return '<label class="rh-ck"><input type="checkbox" data-ok="' + c + '"' + (on ? ' checked' : '') + (mine ? '' : ' disabled') + '><span>' + H(D.OK[c]) + '</span></label>';
        }).join('') + (mine ? (left ? '<p class="rh-left">' + H('Còn|Still') + ' ' + left + ' ' + H('mốc chưa đạt|to go') + '</p>' : '') +
            '<button type="button" class="rh-btn wide ' + (left ? '' : 'pri') + '" data-a="' + (it.ph < 3 ? 'next' : 'finish') + '"' + (left ? ' disabled' : '') + '>' + ic(it.ph < 3 ? 'fa-arrow-right' : 'fa-flag-checkered') + '<span>' + (it.ph < 3 ? H('Sang giai đoạn|Go to phase') + ' ' + (it.ph + 2) + ': ' + H(D.PHASE[it.ph + 1][0]) : H('Đánh dấu đã hồi phục|Mark as recovered')) + '</span></button>' : '') + '</section>';

        /* Theo dõi đau */
        if (!it.done) {
            var p = V.p == null ? '' : V.p;
            side += '<section class="rh-box"><h4>' + H(x.sym ? 'Triệu chứng tăng thêm bao nhiêu khi tập?|How much did symptoms rise with activity?' : 'Đau bao nhiêu khi tập?|How much did it hurt?') + '</h4>' +
                '<div class="rh-adv rh-b-' + (a.c || 'n') + '"><b>' + H(a.t) + '</b><p>' + H(a.s) + '</p>' + (a.act === 'back' ? btn('stepback', 'Lùi một giai đoạn|Step back one phase', '', 'fa-arrow-left') : '') + '</div>' +
                '<div class="rh-nums" role="group" aria-label="0-10">' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) { return '<button type="button" data-a="p" data-x="' + n + '" aria-pressed="' + (p === n) + '" class="rh-n-' + (n <= m[0] ? 'g' : n <= m[1] ? 'y' : 'r') + (p === n ? ' on' : '') + '">' + n + '</button>'; }).join('') + '</div>' +
                '<div class="rh-scale"><span>' + H(x.sym ? '0: không tăng|0: no rise' : '0: không đau|0: no pain') + '</span><span>' + H('10: nặng nhất|10: worst') + '</span></div>' +
                '<div class="rh-q"><b>' + H(x.sym ? 'Sau 1 giờ và sáng hôm sau?|An hour later and next morning?' : 'Sáng hôm sau so với trước khi tập?|Next morning, compared with before?') + '</b><div class="rh-chips">' + [[-1, 'Đỡ hơn|Better'], [0, 'Như cũ|Same'], [1, 'Nặng hơn|Worse']].map(function (o) { return chip('am', o[0], o[1], V.am === o[0]); }).join('') + '</div></div>' +
                '<button type="button" class="rh-btn pri wide" data-a="log"' + (V.p == null || V.am == null ? ' disabled' : '') + '>' + ic('fa-pen') + '<span>' + H((it.log || []).some(function (l) { return l.d === today(); }) ? 'Sửa báo cáo hôm nay|Update today’s check' : 'Lưu báo cáo hôm nay|Save today’s check') + '</span></button>' +
                logHtml(it, x) + '</section>';
        }
        side += '<section class="rh-box"><h4>' + ic('fa-ban') + H('Tạm tránh|Avoid for now') + '</h4><p>' + H(x.no) + '</p><h4>' + ic('fa-dumbbell') + H('Vẫn tập được|Still fine to train') + '</h4><p>' + H(x.keep) + '</p>' +
            (x.inj && !it.done ? btn('wpa', 'Xếp Plan tập tránh chỗ đau|Build a plan around the injury', '', 'fa-wand-magic-sparkles') : '') + '</section>';
        side += '<section class="rh-box rh-red"><h4>' + ic('fa-triangle-exclamation') + H('Gặp dấu hiệu này thì ngừng và đi khám|Stop and get checked if') + '</h4><p>' + H(x.red) + '</p></section>';
        side += '<section class="rh-box"><h4>' + H('Ghi chú|Notes') + '</h4><textarea id="rhNote" rows="3" placeholder="' + H('Lời dặn của bác sĩ, mức tạ, cách tập riêng...|Doctor’s advice, loads, personal tweaks...') + '" aria-label="' + H('Ghi chú|Notes') + '">' + esc(it.note || '') + '</textarea>' + (it.done ? '' : '<label class="rh-ck"><input type="checkbox" id="rhNoteOn"' + (it.ns ? ' checked' : '') + '><span>' + H('Cho khách xem ghi chú này trên link|Show this note on the client link') + '</span></label>') + '</section>';
        side += '<details class="rh-box"><summary>' + H('Nguồn khoa học|Scientific sources') + '</summary><p class="rh-ev">' + H(EV[x.ev]) + '. ' + H('Cách chia giai đoạn và chọn bài do app sắp xếp dựa trên các nguồn này.|The phases and exercise choices were arranged by the app based on these sources.') + '</p><ul class="rh-src">' + words(x.src).map(function (s) { return '<li><a target="_blank" rel="noopener" href="' + esc(D.SRC[s][1]) + '">' + H(D.SRC[s][0]) + '</a></li>'; }).join('') + '</ul></details>';
        h += '<div class="rh-cols"><div>' + main + '</div><div>' + side + '</div></div>';
        h += '<div class="rh-foot">' + btn('file', 'Xuất PDF gửi khách|PDF for client', 'pri', 'fa-file-pdf') + btn('copy', 'Chép dạng chữ|Copy as text', '', 'fa-copy') + (it.done ? btn('reopen', 'Bị lại, mở lại kế hoạch|It came back, reopen', '', 'fa-rotate-left') : it.ph > 0 ? btn('stepback', 'Lùi một giai đoạn|Step back one phase', '', 'fa-arrow-left') : '') + btn('del', 'Xóa kế hoạch|Delete plan', 'bad', 'fa-trash') + '</div>';
        return h + disc();
    }
    function logHtml(it, x) {
        var L = (it.log || []).slice(-14); if (!L.length) return '';
        return '<div class="rh-log" aria-label="' + H('Các lần báo gần đây|Recent checks') + '">' + L.map(function (l) { var c = colorOf(x, l); return '<span><i class="rh-n-' + c + ' on">' + l.p + (l.a === 1 ? '↑' : l.a === -1 ? '↓' : '') + '</i><small>' + dm(l.d) + '</small></span>'; }).join('') + '</div><p class="rh-hint">' + H('↑ sáng hôm sau nặng hơn, ↓ đỡ hơn|↑ worse next morning, ↓ better') + '</p>';
    }

    var VIEWS = { home: vHome, pick: vPick, safe: vSafe, plan: vPlan, file: vFile }; /* gym.js thêm trang 'pain' vào đây */
    function render() {
        var el = document.getElementById('rhCard'); if (!el) return;
        if ((V.v === 'plan' || V.v === 'file') && !cur()) V.v = 'home';
        el.innerHTML = '<div class="rh rh-v-' + V.v + '" data-no-tr>' + VIEWS[V.v]() + '</div>'; lqSegSync(el);
        tile();
    }
    function go(v, keep) {
        if (v !== 'home' && !keep) navPush();
        V.v = v; render(); window.scrollTo({ top: 0 });
    }
    /* Dòng chữ nhỏ trên ô lớn ở chế độ Đơn giản */
    function tile() {
        var n = document.getElementById('rhTileSub'); if (!n) return;
        var L = plansOf(cid()).filter(function (i) { return !i.done && BY[i.id]; });
        if (L.length) { n.setAttribute('data-no-tr', ''); n.textContent = T(BY[L[0].id].n) + ' • ' + T('giai đoạn|phase') + ' ' + (L[0].ph + 1) + (L.length > 1 ? ' • +' + (L.length - 1) : ''); }
        else { n.removeAttribute('data-no-tr'); n.textContent = 'Kế hoạch sau chấn thương, theo mức đau'; }
    }

    /* ---------- Bấm nút ---------- */
    function fill(id) { V.id = id; V.red = null; V.doc = false; V.a = {}; V.ph = -1; V.side = ''; }
    function openPlan(k) { V.k = k; V.see = -1; V.p = V.am = null; }
    /* Sửa có nút Hoàn tác; verb = '' là câu "Đã xóa ..." */
    function edit(fn, label, verb) {
        if (verb) { undoIcon = 'fa-circle-check'; undoVerb = verb; }
        try { withUndo(function () { fn(); saveState(); }, label)(); } finally { undoIcon = ''; undoVerb = ''; }
        render();
    }
    var ACT = {
        back: function () { back(); },
        pick: function (x) { V.q = ''; V.r = ''; V.tab = x || 'all'; go('pick'); },
        reg: function (x) { V.r = x; V.q = ''; render(); },
        inj: function (x) { fill(x); V.from = 'pick'; go('safe'); },
        open: function (x) { openPlan(x); go('plan'); },
        red: function (x) { V.red = +x; render(); },
        side: function (x) { V.side = V.side === x ? '' : x; render(); },
        ask: function (x) { var a = x.split(':'); V.a[a[0]] = +a[1]; V.ph = -1; render(); },
        sph: function (x) { V.ph = +x; render(); },
        make: function () {
            var x = BY[V.id], ph = V.ph >= 0 ? V.ph : guess(x); if (ph < 0 || V.red !== 0 || (x.doc && !V.doc)) return;
            var it = { k: 'r' + Date.now().toString(36), id: x.id, inj: x.inj || '', side: V.side, ph: ph, ok: {}, log: [], at: today(), note: '' };
            add(it); saveState(); openPlan(it.k); go('plan', true); showToast(T('Đã tạo kế hoạch phục hồi|Recovery plan created'));
        },
        see: function (x) { V.see = +x; render(); },
        p: function (x) { V.p = +x; render(); },
        am: function (x) { V.am = +x; render(); },
        log: function () {
            var it = cur(); if (!it || V.p == null || V.am == null) return;
            it.log = (it.log || []).filter(function (l) { return l.d !== today(); }); it.log.push({ d: today(), p: V.p, a: V.am, h: it.ph });
            if (it.log.length > 120) it.log = it.log.slice(-120);
            V.p = V.am = null; V.see = -1; saveState(); render(); showToast(T(advice(it, BY[it.id]).t), 'info');
        },
        next: function () { var it = cur(), x = BY[it.id]; if (leftOf(it, x) || it.ph > 2) return; edit(function () { okList(x, it.ph).forEach(function (c) { it.ok[it.ph + '.' + c] = 1; }); it.ph++; V.see = -1; }, T('sang giai đoạn mới|moved to the next phase'), en() ? ' ' : 'Đã '); window.scrollTo({ top: 0, behavior: 'smooth' }); },
        stepback: function () { var it = cur(); if (it.ph < 1) return; edit(function () { it.ph--; Object.keys(it.ok).forEach(function (k) { if (+k.charAt(0) >= it.ph) delete it.ok[k]; }); V.see = -1; }, T('lùi một giai đoạn|stepped back one phase'), en() ? ' ' : 'Đã '); },
        finish: function () { var it = cur(); if (leftOf(it, BY[it.id])) return; edit(function () { it.done = today(); V.see = -1; }, T('đánh dấu hồi phục|marked as recovered'), en() ? ' ' : 'Đã '); },
        reopen: function () { var it = cur(); edit(function () { delete it.done; it.ph = 0; it.ok = {}; it.at = today(); V.see = -1; }, T('mở lại kế hoạch|reopened the plan'), en() ? ' ' : 'Đã '); },
        del: function () { var it = cur(); edit(function () { var m = appState.rehabPlans[cid()]; m.list = m.list.filter(function (i) { return i.k !== it.k; }); V.v = 'home'; }, T('kế hoạch phục hồi|the recovery plan'), en() ? 'Deleted ' : 'Đã xóa '); },
        wpa: function () { wpView('plan'); wpaOpen(); },
        file: function () { F.all = false; F.note = false; go('file'); makeFile(); },
        fall: function (x) { F.all = x === '1'; makeFile(); },
        share: function () { navigator.share({ files: [F.f] }).catch(function (e) { if (!e || e.name !== 'AbortError') saveFile(); }); },
        save: saveFile,
        link: function () { openShareModal(cid()); },
        copy: function () {
            var t = textFor(cur()), ok = function () { showToast(T('Đã chép, dán vào Zalo hoặc Messenger cho khách.|Copied. Paste it into a message to the client.'), 'info'); }, bad = function () { prompt(T('Chép kế hoạch:|Copy the plan:'), t); };
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, bad); else bad();
        }
    };
    /* Bản chữ để dán vào Zalo hoặc Messenger */
    function textFor(it) {
        var x = BY[it.id], n = 0;
        return [T('KẾ HOẠCH PHỤC HỒI|RECOVERY PLAN') + ': ' + T(x.n) + (it.side ? ' (' + T(SIDE[it.side]) + ')' : ''),
            T('Giai đoạn|Phase') + ' ' + (it.ph + 1) + ': ' + T(D.PHASE[it.ph][0]) + '. ' + T(D.PHASE[it.ph][1]), '',
            words(x.ph[it.ph][0]).map(function (c) { var e = D.EX[c]; return (++n) + '. ' + T(e[0]) + '\n   ' + T(e[1]) + '\n   ' + T(D.DOSE[e[2]]); }).join('\n'), '',
            T('Tạm tránh|Avoid for now') + ': ' + T(x.no), T('Ngừng và đi khám nếu|Stop and get checked if') + ': ' + T(x.red),
            T(x.sym ? 'Triệu chứng tăng thêm cho phép: tối đa|Allowed rise in symptoms: up to' : 'Mức đau cho phép khi tập: tối đa|Allowed pain while exercising: up to') + ' ' + limOf(x)[0] + '/10. ' + T('Sáng hôm sau nặng hơn thì báo lại.|Tell me if the next morning is worse.'),
            it.note ? T('Ghi chú|Notes') + ': ' + it.note : '', '', T(DISC)].filter(function (s, i, a) { return s !== '' || a[i - 1] !== ''; }).join('\n');
    }
    /* ---------- File PDF gửi khách (vẽ ở rehab-pdf.js) ---------- */
    var F = { all: false, note: false, f: null, pages: null, err: false, run: 0 };
    function fileDoc(it) {
        var x = BY[it.id], c = appState.clients.find(function (k) { return k.id === cid(); }) || {}, m = limOf(x), sym = x.sym, d = fmtDMY(today()), sh = [it.ph];
        if (en()) d = d.slice(3, 6) + d.slice(0, 3) + d.slice(6);
        if (F.all) sh = [0, 1, 2, 3];
        var lv = function (a, b) { return (sym ? T('Tăng thêm|Rise of') : T('Đau|Pain')) + ' ' + (a === b ? a : a + '–' + b); };
        return {
            title: T('KẾ HOẠCH PHỤC HỒI VẬN ĐỘNG|MOVEMENT RECOVERY PLAN'), sub: T(x.n) + (it.side ? ' (' + T(SIDE[it.side]) + ')' : ''),
            meta: [T('Khách|Client') + ': ' + (c.name || '') + '   •   ' + T('Ngày|Date') + ': ' + d, T('Thời gian thường gặp|Usual time') + ': ' + T(x.t)],
            phases: sh.map(function (i) {
                return { n: T('Giai đoạn|Phase') + ' ' + (i + 1), name: T(D.PHASE[i][0]) + (F.all && i === it.ph && !it.done ? ' (' + T('đang tập|current') + ')' : ''), goal: T(D.PHASE[i][1]), now: i === it.ph,
                    ex: words(x.ph[i][0]).map(function (k) { var e = D.EX[k]; return { n: T(e[0]), how: T(e[1]), dose: T(D.DOSE[e[2]]), vid: vidUrl(e), vt: T(e[4] ? 'Xem video|Video' : 'Tìm video|Search') }; }),
                    okh: T(i < 3 ? 'Đạt đủ các mốc này thì sang giai đoạn sau|Meet all of these to move on' : 'Đạt đủ các mốc này là hồi phục|Meet all of these to finish'), ok: okList(x, i).map(function (k) { return T(D.OK[k]); }) };
            }),
            pain: { h: T(sym ? 'Sau khi tập, triệu chứng tăng thêm bao nhiêu (0–10)?|After exercise, how much did symptoms rise (0–10)?' : 'Đau bao nhiêu khi tập (0–10)?|How much did it hurt (0–10)?'), rows: [
                ['g', lv(0, m[0]), T('Ổn. Sáng hôm sau không nặng hơn thì có thể tăng nhẹ.|Fine. If the next morning is no worse, you can add a little.')],
                ['y', lv(m[0] + 1, m[1]), T('Giữ nguyên mức này, chưa tăng.|Hold this level, do not add yet.')],
                ['r', (sym ? T('Tăng trên|Rise above') : T('Đau trên|Pain above')) + ' ' + m[1], T('Giảm tải 1–2 ngày và báo cho huấn luyện viên.|Ease off for 1–2 days and tell your coach.')]] },
            boxes: [{ h: T('Tạm tránh|Avoid for now'), t: T(x.no) }, { h: T('Vẫn tập được|Still fine to train'), t: T(x.keep) }]
                .concat(F.note && it.note ? [{ h: T('Lời dặn thêm|Extra notes'), t: it.note }] : [], [{ h: T('Ngừng và đi khám ngay nếu có|Stop and get checked if you have'), t: T(x.red) + '. ' + D.RED.map(T).join('. ') + '.', red: 1 }]),
            disc: T('Đây là hướng dẫn tham khảo, không thay cho khám và chỉ định của bác sĩ hoặc kỹ thuật viên vật lý trị liệu.|This is reference guidance. It does not replace assessment or advice from a doctor or physiotherapist.'),
            foot: (c.name || '') + ' • ' + T(x.n), L: { ex: T('Bài tập|Exercises'), page: T('Trang|Page') }
        };
    }
    async function makeFile() {
        var run = ++F.run, it = cur(); F.f = F.pages = null; F.err = false; render();
        try {
            if (!window.RHPdf) await new Promise(function (ok, no) { var s = document.createElement('script'); s.src = 'rehab-pdf.js'; s.onload = ok; s.onerror = function () { s.remove(); no(); }; document.head.appendChild(s); });
            var o = await RHPdf.make(fileDoc(it)), c = appState.clients.find(function (k) { return k.id === cid(); }) || {};
            if (run !== F.run) return;
            F.f = new File([o.blob], 'Phuc_hoi_' + (normVN(c.name).replace(/[^a-z0-9]+/g, '_') || 'khach') + '_' + today() + '.pdf', { type: 'application/pdf' }); F.pages = o.pages;
        } catch (e) { if (run !== F.run) return; F.err = true; }
        render();
    }
    function saveFile() {
        if (!F.f) return;
        if (window.PT_SAVE) { window.PT_SAVE(F.f, F.pages); return; } /* bản giả lập: đưa file sang ngăn Báo cáo */
        var a = document.createElement('a'); a.href = URL.createObjectURL(F.f); a.download = F.f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
        showToast(T('Đã lưu file PDF vào máy|PDF saved to your device'));
    }
    function canSend() { try { return !!F.f && !window.PT_SAVE && matchMedia('(pointer: coarse)').matches && !!navigator.canShare && navigator.canShare({ files: [F.f] }); } catch (e) { return false; } }
    function vFile() {
        var it = cur(), x = BY[it.id], send = canSend();
        return top(H('File PDF gửi khách|PDF for client'), nameOf(it, x)) +
            '<div class="rh-chips">' + chip('fall', 0, 'Giai đoạn đang tập|Current phase', !F.all) + chip('fall', 1, 'Cả 4 giai đoạn|All 4 phases', F.all) + '</div>' +
            (it.note ? '<label class="rh-ck"><input type="checkbox" id="rhFNote"' + (F.note ? ' checked' : '') + '><span>' + H('Kèm phần Ghi chú của bạn|Include your notes') + '</span></label>' : '') +
            (F.err ? '<div class="rh-empty"><b>' + H('Chưa tạo được file|Could not create the file') + '</b><p>' + H('Kiểm tra mạng rồi thử lại.|Check your connection and try again.') + '</p></div>' :
                '<div class="rh-foot">' + (send ? btn('share', 'Gửi qua Zalo, Messenger...|Send via your apps', 'pri', 'fa-paper-plane') : '') +
                '<button type="button" class="rh-btn ' + (send ? '' : 'pri') + '" data-a="save"' + (F.f ? '' : ' disabled') + '>' + ic('fa-download') + '<span>' + H(F.f ? 'Lưu file PDF|Save PDF' : 'Đang tạo file...|Creating...') + '</span></button></div>' +
                '<div class="rh-pages">' + (F.pages || []).map(function (u, i) { return '<img src="' + u + '" alt="' + H('Trang|Page') + ' ' + (i + 1) + '">'; }).join('') + '</div>');
    }

    /* ---------- Trang khách (link riêng): client.html vẽ từ dữ liệu này, chữ giữ nguyên dạng 'Việt|English' ----------
       Chỉ gửi giai đoạn đang tập; đang báo đỏ thì gửi bài nhẹ hơn (ease) giống trang này. index.html (rehabSync) tự gửi khi có thay đổi. */
    function share(id) {
        return plansOf(id).filter(function (it) { return !it.done && BY[it.id]; }).map(function (it) {
            var x = BY[it.id], m = limOf(x), ease = advice(it, x).ease && it.ph > 0 ? 1 : 0;
            return {
                k: it.k, n: x.n, side: it.side ? SIDE[it.side] : '', time: x.t, ph: it.ph, phs: D.PHASE.map(function (p) { return p[0]; }), goal: D.PHASE[it.ph][1], ease: ease,
                ex: words(x.ph[it.ph - ease][0]).map(function (c) { var e = D.EX[c]; return { n: e[0], h: e[1], d: D.DOSE[e[2]], v: vidUrl(e), f: e[4] ? 1 : 0 }; }),
                ok: okList(x, it.ph).map(function (c) { return { t: D.OK[c], on: okDone(it, x, c) ? 1 : 0 }; }),
                a: m[0], b: m[1], sym: x.sym ? 1 : 0, no: x.no, keep: x.keep, red: [x.red].concat(D.RED), note: it.ns && it.note ? it.note : ''
            };
        });
    }
    /* Dòng báo kế hoạch này đã lên link khách chưa */
    var LINK = { ok: ['fa-circle-check', 'Đã lên link của khách, sửa ở đây là link tự cập nhật|On the client link. Edits here update it automatically'], busy: ['fa-cloud-arrow-up', 'Đang cập nhật lên link của khách...|Updating the client link...'],
        err: ['fa-triangle-exclamation', 'Chưa lên được link, app sẽ tự thử lại|Could not update the link, the app will retry'], login: ['fa-triangle-exclamation', 'Đăng nhập Cloud để cập nhật lên link của khách|Sign in to Cloud to update the client link'],
        off: ['fa-link-slash', 'Link của khách đang tắt|The client link is off', 'Mở cài đặt link|Link settings'], '': ['fa-mobile-screen', 'Khách chưa có link riêng để xem kế hoạch này|This client has no link yet', 'Tạo link|Create link'] };
    function linkHtml() { var s = rehabLinkState(cid()), a = LINK[s]; return '<span class="rh-c-' + (s === 'ok' ? 'g' : s === 'err' || s === 'login' ? 'y' : 'n') + '">' + ic(a[0]) + H(a[1]) + '</span>' + (a[2] ? '<button type="button" data-a="link">' + H(a[2]) + '</button>' : ''); }
    function link() { var el = document.getElementById('rhLink'); if (el) el.innerHTML = linkHtml(); }

    /* Lùi một bước, trả về true nếu còn bước để lùi trong mục này */
    function back() {
        if (V.v === 'home') return false;
        V.v = V.v === 'safe' ? (V.from || 'pick') : V.v === 'pain' ? 'pick' : V.v === 'file' ? 'plan' : 'home'; F.run++; render(); window.scrollTo({ top: 0 }); return true;
    }

    var card = document.getElementById('rhCard');
    card.addEventListener('click', function (e) { var b = e.target.closest('[data-a]'); if (b && !b.disabled && ACT[b.dataset.a]) ACT[b.dataset.a](b.dataset.x); });
    card.addEventListener('input', function (e) {
        if (e.target.id !== 'rhQ') return;
        V.q = e.target.value; document.getElementById('rhFound').innerHTML = pickList();
        card.querySelectorAll('[data-a="reg"]').forEach(function (b) { var on = !V.q && b.dataset.x === V.r; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    });
    card.addEventListener('change', function (e) {
        var t = e.target, it;
        if (t.id === 'rhClient') { pickClient(t.value); V.v = 'home'; renderWp(); render(); }
        else if (t.id === 'rhDoc') { V.doc = t.checked; render(); }
        else if (t.id === 'rhFNote') { F.note = t.checked; makeFile(); }
        else if (t.id === 'rhNote') { it = cur(); if (it) { it.note = t.value.trim().slice(0, 2000); saveState(); link(); } }
        else if (t.id === 'rhNoteOn') { it = cur(); if (it) { it.ns = t.checked ? 1 : 0; saveState(); link(); } }
        else if (t.dataset.ok) { it = cur(); if (it) { if (t.checked) it.ok[it.ph + '.' + t.dataset.ok] = 1; else delete it.ok[it.ph + '.' + t.dataset.ok]; saveState(); render(); } }
    });

    var css = document.createElement('style');
    css.textContent = [
        '#rhCard, #stCard { --rg: #047857; --rgb: #ECFDF5; --ry: #92400E; --ryb: #FFFBEB; --rr: #B91C1C; --rrb: #FEF2F2; color: var(--flat-ink); }',
        'html.dark :is(#rhCard, #stCard) { --rg: #6EE7B7; --rgb: #0B2A20; --ry: #FCD34D; --ryb: #2A2008; --rr: #FCA5A5; --rrb: #2D1212; }',
        '.rh { display: flex; flex-direction: column; gap: 14px; width: 100%; max-width: 1100px; margin: 0 auto; font-size: 14px; line-height: 1.5; }',
        '.rh-v-pick, .rh-v-safe, .rh-v-file { max-width: 760px; }',
        '.rh p { margin: 0; } .rh h3 { font-size: 19px; font-weight: 800; line-height: 1.25; } .rh h3 small { font-size: 13px; font-weight: 600; color: var(--flat-mute); }',
        '.rh h4 { font-size: 13px; font-weight: 800; display: flex; align-items: center; gap: 7px; margin: 0; }',
        '.rh button { cursor: pointer; } .rh :is(button, a, input, select, textarea, summary):focus-visible { outline: 2px solid var(--acc); outline-offset: 2px; }',
        '.rh-head { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 10px; } .rh-cl { flex: 1 1 220px; max-width: 420px; } .rh-cl span { display: block; font-size: 12px; font-weight: 700; margin-bottom: 4px; }',
        '.rh-cl select, .rh-search, .rh textarea { width: 100%; background: var(--flat-card); color: var(--flat-ink); border: 1px solid var(--flat-line); border-radius: 10px; font-size: 16px; }',
        '.rh-cl select { height: 44px; padding: 0 12px; font-weight: 700; } .rh textarea { padding: 10px 12px; resize: vertical; }',
        '.rh-btn { min-height: 44px; padding: 8px 16px; border-radius: 10px; border: 1px solid var(--flat-line); background: var(--flat-card); color: var(--flat-ink); font-size: 14px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; gap: 8px; }',
        '.rh-btn.pri { background: var(--flat-ink); border-color: var(--flat-ink); color: var(--flat-card); } .rh-btn.wide { width: 100%; } .rh-btn.bad { color: var(--rr); } .rh-btn:disabled { opacity: .45; cursor: not-allowed; }',
        '.rh-top { display: flex; align-items: flex-start; gap: 10px; } .rh-top > div { min-width: 0; padding-top: 6px; } .rh-top p { color: var(--flat-mute); font-size: 13px; margin-top: 2px; }',
        '.rh-ib { flex: none; width: 44px; height: 44px; border-radius: 10px; border: 1px solid var(--flat-line); background: var(--flat-card); }',
        '.rh-empty { text-align: center; padding: 36px 18px; border: 1px dashed var(--flat-line); border-radius: 14px; } .rh-empty > i { font-size: 26px; margin-bottom: 8px; display: block; } .rh-empty p { max-width: 460px; margin: 4px auto 0; color: var(--flat-mute); }',
        '.rh-list { display: flex; flex-direction: column; gap: 8px; } .rh-list h4 { margin-top: 10px; }',
        '.rh-row { display: flex; align-items: center; gap: 12px; width: 100%; text-align: left; padding: 12px 14px; min-height: 56px; border: 1px solid var(--flat-line); border-radius: 12px; background: var(--flat-card); }',
        '.rh-row > i { color: var(--flat-mute); font-size: 12px; } .rh-row-t { flex: 1; min-width: 0; } .rh-row-t b { display: block; font-weight: 700; } .rh-row-t b small { display: inline; } .rh-row-t small { display: block; font-size: 12.5px; color: var(--flat-mute); } .rh-row-t em { display: block; margin-top: 6px; font-style: normal; font-size: 13px; font-weight: 700; }',
        '.rh-tag { flex: none; max-width: 92px; font-size: 11px; font-weight: 700; line-height: 1.25; text-align: right; color: var(--ry); }',
        '.rh-bar { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; margin-top: 8px; max-width: 320px; } .rh-bar i { height: 5px; border-radius: 3px; background: var(--flat-line); } .rh-bar i.full { background: var(--rg); } .rh-bar i.now { background: var(--flat-ink); }',
        '.rh-c-g { color: var(--rg); } .rh-c-y { color: var(--ry); } .rh-c-r { color: var(--rr); } .rh-c-n { color: var(--flat-mute); }',
        '.rh-search { display: flex; align-items: center; gap: 10px; padding: 0 12px; height: 46px; } .rh-search i { color: var(--flat-mute); } .rh-search input { flex: 1; min-width: 0; height: 100%; border: 0 !important; background: none !important; color: inherit; font-size: 16px; outline: 0 !important; box-shadow: none !important; padding: 0; } .rh-search:focus-within { outline: 2px solid var(--acc); outline-offset: 1px; }',
        '.rh-chips { display: flex; flex-wrap: wrap; gap: 7px; } .rh-chip { min-height: 40px; padding: 6px 13px; border-radius: 10px; border: 1px solid var(--flat-line); background: var(--flat-card); font-size: 13px; font-weight: 700; } .rh-chip.on { background: var(--flat-ink); border-color: var(--flat-ink); color: var(--flat-card); }',
        '.rh-box { display: flex; flex-direction: column; gap: 9px; padding: 14px; border: 1px solid var(--flat-line); border-radius: 14px; background: var(--flat-card); } .rh-box > h4:not(:first-child) { margin-top: 6px; }',
        '.rh-red h4 { color: var(--rr); } .rh-red ul { list-style: disc; padding-left: 20px; margin: 0; display: flex; flex-direction: column; gap: 5px; } .rh-stop { background: var(--rrb); border-color: var(--rr); color: var(--rr); }',
        '.rh-q { display: flex; flex-direction: column; gap: 7px; } .rh-q > b { font-size: 14px; } .rh-q > small { color: var(--flat-mute); margin-top: -5px; font-size: 12.5px; }',
        '.rh-ck { display: flex; align-items: flex-start; gap: 11px; cursor: pointer; padding: 6px 0; min-height: 40px; } .rh-ck.rh-box { flex-direction: row; padding: 14px; } .rh-ck input { flex: none; width: 21px; height: 21px; margin-top: 1px; accent-color: var(--rg); } .rh-ck small { display: block; color: var(--flat-mute); font-size: 12.5px; }',
        '.rh-ph { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; } .rh-ph button { padding: 9px 4px; border-radius: 12px; border: 1px solid var(--flat-line); background: var(--flat-card); display: flex; flex-direction: column; align-items: center; gap: 5px; font-size: 12.5px; font-weight: 700; line-height: 1.2; }',
        '.rh-ph i { font-style: normal; width: 26px; height: 26px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 800; border: 1px solid var(--flat-line); } .rh-ph .full > i { background: var(--rgb); border-color: var(--rg); color: var(--rg); } .rh-ph i i { border: 0; width: auto; height: auto; } .rh-ph .now > i { background: var(--flat-ink); border-color: var(--flat-ink); color: var(--flat-card); } .rh-ph .on { border-color: var(--flat-ink); box-shadow: inset 0 0 0 1px var(--flat-ink); }',
        '.rh-link { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; font-size: 13px; font-weight: 600; } .rh-link span { display: flex; gap: 7px; align-items: baseline; } .rh-link button { min-height: 40px; font-weight: 700; text-decoration: underline; }',
        '.rh-goal { max-width: 70ch; } .rh-peek { font-size: 13px; color: var(--flat-mute); } .rh-peek button { font-weight: 700; text-decoration: underline; color: var(--flat-ink); }',
        '.rh-cols { display: grid; gap: 12px; align-items: start; } .rh-cols > div { display: flex; flex-direction: column; gap: 12px; min-width: 0; } @media (min-width: 760px) { .rh-cols { grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); } }',
        '.rh-exs { display: flex; flex-direction: column; } .rh-ex { display: flex; align-items: flex-start; gap: 12px; padding: 12px 0; border-top: 1px solid var(--flat-line); } .rh-ex:first-child { border-top: 0; padding-top: 2px; } .rh-ex:last-child { padding-bottom: 0; } .rh-ex > div { flex: 1; min-width: 0; } .rh-ex b { font-size: 15px; } .rh-dose { color: var(--flat-mute); font-size: 13px; margin-top: 3px !important; }',
        '.rh-vid { flex: none; min-height: 40px; padding: 0 11px; border-radius: 10px; border: 1px solid var(--flat-line); display: inline-flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 700; white-space: nowrap; }',
        '.rh-left { font-size: 13px; color: var(--flat-mute); }',
        '.rh-adv { padding: 11px 13px; border-radius: 10px; border: 1px solid var(--flat-line); } .rh-adv p { font-size: 13px; } .rh-adv .rh-btn { margin-top: 9px; } .rh-b-g { background: var(--rgb); border-color: var(--rg); } .rh-b-g > b { color: var(--rg); } .rh-b-y { background: var(--ryb); border-color: var(--ry); } .rh-b-y > b { color: var(--ry); } .rh-b-r { background: var(--rrb); border-color: var(--rr); } .rh-b-r > b { color: var(--rr); }',
        '.rh-nums { display: grid; grid-template-columns: repeat(11, minmax(0, 1fr)); gap: 4px; } .rh-nums button { height: 44px; border-radius: 8px; border: 1px solid var(--flat-line); font-weight: 800; font-size: 14px; font-variant-numeric: tabular-nums; }',
        '.rh-n-g { background: var(--rgb); color: var(--rg); } .rh-n-y { background: var(--ryb); color: var(--ry); } .rh-n-r { background: var(--rrb); color: var(--rr); } .rh-nums .on { background: var(--flat-ink); color: var(--flat-card); border-color: var(--flat-ink); }',
        '.rh-scale { display: flex; justify-content: space-between; font-size: 12px; color: var(--flat-mute); margin-top: -4px; }',
        '.rh-log { display: flex; flex-wrap: wrap; gap: 6px; } .rh-log span { text-align: center; } .rh-log i { font-style: normal; display: flex; align-items: center; justify-content: center; min-width: 36px; height: 30px; padding: 0 5px; border-radius: 8px; font-weight: 800; font-size: 13px; } .rh-log small { font-size: 10.5px; color: var(--flat-mute); } .rh-hint { font-size: 12px; color: var(--flat-mute); }',
        '.rh summary { cursor: pointer; font-size: 13px; font-weight: 800; min-height: 28px; } .rh-ev { font-size: 13px; color: var(--flat-mute); margin: 6px 0 8px !important; } .rh-src { display: flex; flex-direction: column; gap: 7px; font-size: 13px; } .rh-src a { text-decoration: underline; }',
        '.rh-pages { display: flex; flex-direction: column; gap: 12px; } .rh-pages img { width: 100%; border: 1px solid var(--flat-line); border-radius: 6px; background: #fff; }',
        '.rh-foot { display: flex; flex-wrap: wrap; gap: 8px; } .rh-disc { display: flex; gap: 8px; align-items: flex-start; font-size: 12.5px; color: var(--flat-mute); } .rh-disc i { margin-top: 3px; }',
        '@media (max-width: 420px) { .rh-ph button { font-size: 11.5px; } .rh-vid span { display: none; } .rh-vid { width: 42px; justify-content: center; padding: 0; } .rh-foot .rh-btn { flex: 1 1 auto; } .rh-nums { gap: 3px; } .rh-nums button { font-size: 13px; } }'
    ].join('\n');
    document.head.appendChild(css);

    window.RH = {
        ui: { V: V, D: D, BY: BY, VIEWS: VIEWS, ACT: ACT, T: T, H: H, words: words, ic: ic, btn: btn, top: top, chip: chip, disc: disc, vidUrl: vidUrl, edit: edit, fill: fill, go: go }, /* dùng chung với gym.js */
        render: render, tile: tile, back: back, share: share, link: link,
        /* Mở mục từ đầu; đổi khách ở nơi khác thì về danh sách kế hoạch */
        open: function () { V.v = 'home'; render(); }
    };
})();
