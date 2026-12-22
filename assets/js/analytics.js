/* =========================================================
   마음 키오스크 — 방문·전환 측정 (GA4, 메타 픽셀)
   이름·연락처 같은 신청서 내용은 보내지 않습니다.
   ========================================================= */
(function () {
  var GA_ID = "G-FG08WSN0BE";
  var PIXEL_ID = "1458272432386269";

  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag("js", new Date());
  window.gtag("set", { experiment: "heartkiosk" });
  window.gtag("config", GA_ID);
  var g = document.createElement("script");
  g.async = true;
  g.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_ID;
  document.head.appendChild(g);

  !function (f, b, e, v, n, t, s) {
    if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
    if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = [];
    t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
  }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
  window.fbq("init", PIXEL_ID);
  window.fbq("track", "PageView");

  /* 공용 이벤트: lab과 같은 이름(cta_click, checkout_intent, lead_submit)을 씁니다 */
  var META = { checkout_intent: "InitiateCheckout", lead_submit: "Lead" };
  window.hkTrack = function (event, params) {
    try {
      window.gtag("event", event, params || {});
      if (META[event]) window.fbq("track", META[event], params || {});
      else window.fbq("trackCustom", event, params || {});
    } catch (e) { /* 측정 실패는 무시 */ }
  };

  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("a") : null;
    if (!a) return;
    var href = a.getAttribute("href") || "";
    if (href.indexOf("reserve.html") === 0) window.hkTrack("cta_click", { target: "reserve" });
    else if (a.hasAttribute("data-kakao")) window.hkTrack("cta_click", { target: "kakao" });
  });
})();
