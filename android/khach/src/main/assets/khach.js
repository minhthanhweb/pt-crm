/* Chạy trong trang khách khi mở bằng app: bỏ lời mời "Thêm ra màn hình chính", thêm nút Đổi link khi link hỏng, bấm logo để đăng xuất, gửi số Đã ăn hôm nay cho widget. */
(function () {
  if (!window.PTKhach) return; if (window.__ptKhach) return window.__ptKhach();      /* gọi lại = đọc lại ngay */
  try { localStorage.setItem('pt_client_a2hs_off', '1'); } catch (e) {}
  /* thẻ "Đã ăn hôm nay" (.eaten, .macros trong client.html) đang ở tab Thực đơn; tab khác thì giữ số cũ */
  var last = '', o = null;
  function eaten() {
    var e = document.querySelector('#root .eaten'), m = document.querySelectorAll('#root .macros > div'), n = function (s) { return +String(s || '').replace(/[^0-9]/g, '') || 0; };
    if (e && m.length === 3) {
    var two = function (t) { var x = t.split('/'); return [n(x[0]), n(x[1])]; }; o = { lang: document.documentElement.lang, k: two(e.textContent) };
    ['p', 'c', 'f'].forEach(function (k, i) { var b = m[i].querySelector('b'); o[k] = two(m[i].textContent.slice(b ? b.textContent.length : 0)); });
    }
    if (!o) return;
    /* số bước: đúng số đang hiện trên trang (máy đếm hoặc khách gõ). Chưa có số và chưa bật Tự động thì widget không hiện dòng này */
    var i = document.getElementById('steps'), st = window.__ptStepsNow ? __ptStepsNow() : i ? n(i.value) : o.s;
    if (st || document.querySelector('#stAuto [data-v="off"]')) o.s = st || 0; else if (i) delete o.s;
    /* theo bữa, buổi tập, giờ ngủ: __ptMore ở client.html */
    if (window.__ptMore) { var x = __ptMore(); o.m = x.m; o.w = x.w; o.sl = x.sl; }
    var s = JSON.stringify(o); if (s !== last) { last = s; PTKhach.eaten(s); }
  }
  function look() {
    if (!document.body) return;
    eaten();
    var ad = document.getElementById('a2hs'); if (ad) ad.remove();
    var lg = document.querySelector('.hdr .logo');
    if (lg && !lg.hasAttribute('role')) { lg.removeAttribute('aria-hidden'); lg.setAttribute('role', 'button'); lg.setAttribute('aria-label', en() ? 'Log out' : 'Đăng xuất'); lg.style.cursor = 'pointer'; }
    var bad = document.querySelector('#root > .center h2');
    if (bad && !document.getElementById('ptLink')) {
      var b = document.createElement('button'); b.id = 'ptLink'; b.className = 'btn'; b.textContent = en() ? 'Paste another link' : 'Dán link khác';
      b.style.marginTop = '14px'; b.onclick = function () { PTKhach.changeLink(); }; bad.parentNode.appendChild(b);
    }
  }
  window.__ptKhach = look;
  function en() { return document.documentElement.lang === 'en'; }
  /* bấm logo đầu trang = đăng xuất (app hỏi lại trước) */
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.hdr .logo')) PTKhach.logout(en()); });
  document.addEventListener('input', function (e) { if (e.target.id === 'steps') { clearTimeout(look.t); look.t = setTimeout(look, 300); } });
  /* theo dõi document chứ không phải <html>: lúc trang vừa bắt đầu tải thì <html> chưa có */
  new MutationObserver(function () { clearTimeout(look.t); look.t = setTimeout(look, 60); }).observe(document, { childList: true, subtree: true, characterData: true });
  look();
})();
