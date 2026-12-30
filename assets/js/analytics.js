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

  /* 자체 방문 기록: 방문자별로 무엇을 눌렀는지, 얼마나 머물렀는지 보려고 남깁니다.
     세션 번호(무작위), 유입 경로, 본 페이지만 보내고 신청서 내용은 보내지 않습니다. */
  var LOG_URL = "https://lab-olive-two.vercel.app/api/event";
  var SID = "";   /* 한 화면 안에서는 같은 번호를 씁니다 */
  function sid() {
    if (SID) return SID;
    /* 인스타그램 앱 안 브라우저는 페이지를 옮기면 sessionStorage가 비워져서, localStorage에 30분 동안 둡니다 */
    try {
      var saved = JSON.parse(localStorage.getItem("hk_sid") || "{}");
      if (saved.id && Date.now() - saved.at < 30 * 60 * 1000) SID = saved.id;
    } catch (e) { /* 저장이 막힌 브라우저 */ }
    if (!SID) SID = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2);
    try { localStorage.setItem("hk_sid", JSON.stringify({ id: SID, at: Date.now() })); } catch (e) { /* 무시 */ }
    return SID;
  }
  function utm() {
    var out = {};
    try {
      var qs = new URLSearchParams(location.search);
      ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"].forEach(function (k) {
        var v = qs.get(k); if (v) out[k] = v.slice(0, 80);
      });
      if (!Object.keys(out).length) {
        var saved = JSON.parse(localStorage.getItem("hk_utm") || "{}");
        if (saved.at && Date.now() - saved.at <= 30 * 24 * 3600 * 1000) { out = saved; delete out.at; }
      }
    } catch (e) { /* 저장이 막힌 브라우저 */ }
    return out;
  }
  function log(event, params) {
    try {
      fetch(LOG_URL, {
        method: "POST",
        mode: "no-cors",
        keepalive: true,
        headers: { "Content-Type": "text/plain" },
        body: JSON.stringify({
          experiment: "heartkiosk", event: event, params: params || {}, sid: sid(), utm: utm(),
          path: location.pathname, referrer: document.referrer.slice(0, 300)
        })
      }).catch(function () {});
    } catch (e) { /* 측정 실패는 무시 */ }
  }
  log("page_view", {});

  /* 공용 이벤트: lab과 같은 이름(cta_click, checkout_intent, lead_submit)을 씁니다 */
  var META = { checkout_intent: "InitiateCheckout", lead_submit: "Lead" };
  window.hkTrack = function (event, params) {
    try {
      window.gtag("event", event, params || {});
      if (META[event]) window.fbq("track", META[event], params || {});
      else window.fbq("trackCustom", event, params || {});
    } catch (e) { /* 측정 실패는 무시 */ }
    log(event, params);
  };

  /* 진단용 기록(판정 지표 아님): 머문 시간, 내린 깊이, 가격을 봤는지, 누른 것.
     GA4·픽셀에는 보내지 않고 자체 기록에만 page_view의 engage 값으로 남깁니다. */
  var sent = {};
  function once(kind) { if (sent[kind]) return; sent[kind] = 1; log("page_view", { engage: kind }); }
  [10, 30, 60, 120, 180].forEach(function (s) { setTimeout(function () { once("dwell" + s); }, s * 1000); });
  window.hkEngage = once;   /* 영상 재생처럼 페이지별 진단 기록에 씁니다 */
  window.addEventListener("scroll", function () {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (max <= 0) return;
    var p = window.scrollY / max;
    if (p >= 0.25) once("scroll25");
    if (p >= 0.5) once("scroll50");
    if (p >= 0.9) once("scroll90");
  }, { passive: true });
  document.addEventListener("DOMContentLoaded", function () {
    /* 영상 재생 진단 기록: 새 이벤트 이름 없이 page_view의 engage 값으로 남깁니다. */
    Array.prototype.forEach.call(document.querySelectorAll("video"), function (v) {
      v.addEventListener("play", function () { once("video_play"); });
      v.addEventListener("timeupdate", function () {
        if (!v.duration) return;
        var p = v.currentTime / v.duration;
        if (p >= 0.25) once("video_25");
        if (p >= 0.5) once("video_50");
        if (p >= 0.9) once("video_90");
      });
    });
    var price = document.getElementById("price");
    if (price && "IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        if (es.some(function (e) { return e.isIntersecting; })) once("price_seen");
      }, { threshold: 0.2 }).observe(price);
    }
  });

  document.addEventListener("click", function (e) {
    var t = e.target.closest ? e.target.closest("a, button, summary") : null;
    if (!t) return;
    var href = t.getAttribute("href") || "";
    if (href.indexOf("reserve.html") === 0) window.hkTrack("cta_click", { target: "reserve" });
    else if (t.hasAttribute("data-kakao")) window.hkTrack("cta_click", { target: "kakao" });
    else {
      var label = t.tagName === "SUMMARY" ? "faq" : (href || t.id || t.className || t.tagName).toString().slice(0, 40);
      log("page_view", { engage: "click", target: label });
    }
  });
})();
