/* Chạy trong trang khách khi mở bằng app: bỏ lời mời "Thêm ra màn hình chính", thêm nút Đổi link khi link hỏng, gửi số Đã ăn hôm nay cho widget. */
(function () {
  if (!window.PTKhach) return; if (window.__ptKhach) return window.__ptKhach();      /* gọi lại = đọc lại ngay */
  try { localStorage.setItem('pt_client_a2hs_off', '1'); } catch (e) {}
  /* thẻ "Đã ăn hôm nay" (.eaten, .macros trong client.html) đang ở tab Thực đơn; tab khác thì giữ số cũ */
  var last = '';
  function eaten() {
    var e = document.querySelector('#root .eaten'), m = document.querySelectorAll('#root .macros > div'), n = function (s) { return +String(s || '').replace(/[^0-9]/g, '') || 0; };
    if (!e || m.length !== 3) return;
    var two = function (t) { var x = t.split('/'); return [n(x[0]), n(x[1])]; }, o = { lang: document.documentElement.lang, k: two(e.textContent) };
    ['p', 'c', 'f'].forEach(function (k, i) { var b = m[i].querySelector('b'); o[k] = two(m[i].textContent.slice(b ? b.textContent.length : 0)); });
    var s = JSON.stringify(o); if (s !== last) { last = s; PTKhach.eaten(s); }
  }
  function look() {
    if (!document.body) return;
    eaten();
    var ad = document.getElementById('a2hs'); if (ad) ad.remove();
    var bad = document.querySelector('#root > .center h2');
    if (bad && !document.getElementById('ptLink')) {
      var b = document.createElement('button'); b.id = 'ptLink'; b.className = 'btn'; b.textContent = document.documentElement.lang === 'en' ? 'Paste another link' : 'Dán link khác';
      b.style.marginTop = '14px'; b.onclick = function () { PTKhach.changeLink(); }; bad.parentNode.appendChild(b);
    }
  }
  window.__ptKhach = look;
  /* theo dõi document chứ không phải <html>: lúc trang vừa bắt đầu tải thì <html> chưa có */
  new MutationObserver(function () { clearTimeout(look.t); look.t = setTimeout(look, 60); }).observe(document, { childList: true, subtree: true, characterData: true });
  look();
})();
