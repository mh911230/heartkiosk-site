/* =========================================================
   마음 키오스크 — 공통 스크립트
   ========================================================= */
(function () {
  "use strict";

  var CFG = window.HK_CONFIG || {};

  /* ---------- 1. 헤더 / 모바일 메뉴 ---------- */
  var header = document.querySelector(".site-header");
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".nav");

  function onScroll() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 12);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if (toggle && header) {
    toggle.addEventListener("click", function () {
      var open = header.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    if (nav) {
      nav.addEventListener("click", function (e) {
        if (e.target.tagName === "A") {
          header.classList.remove("nav-open");
          toggle.setAttribute("aria-expanded", "false");
        }
      });
    }
  }

  /* ---------- 2. 카카오톡 / 이메일 링크 주입 ---------- */
  document.querySelectorAll("[data-kakao]").forEach(function (el) {
    el.setAttribute("href", CFG.kakaoChannel || "https://pf.kakao.com/_dFvxbG");
    el.setAttribute("target", "_blank");
    el.setAttribute("rel", "noopener");
  });
  document.querySelectorAll("[data-email]").forEach(function (el) {
    var mail = CFG.email || "heartkioskofficial@gmail.com";
    el.setAttribute("href", "mailto:" + mail);
    if (el.dataset.email === "text") el.textContent = mail;
  });
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  /* ---------- 3. 스크롤 등장 효과 ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if (reveals.length) {
    if ("IntersectionObserver" in window &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add("is-in");
            io.unobserve(en.target);
          }
        });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.07 });
      reveals.forEach(function (el) { io.observe(el); });
    } else {
      reveals.forEach(function (el) { el.classList.add("is-in"); });
    }
  }

  /* ---------- 4. 유튜브 영상 (클릭 시에만 로드) ---------- */
  var videoFrame = document.querySelector("[data-video]");
  if (videoFrame) {
    var playBtn = videoFrame.querySelector(".video-play");
    if (playBtn) {
      playBtn.addEventListener("click", function () {
        var id = CFG.youtubeId || "QH8jgQp7Ydk";
        var iframe = document.createElement("iframe");
        iframe.src = "https://www.youtube-nocookie.com/embed/" + id +
          "?autoplay=1&rel=0&modestbranding=1";
        iframe.title = "마음 키오스크 사용 영상";
        iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
        iframe.allowFullscreen = true;
        videoFrame.innerHTML = "";
        videoFrame.appendChild(iframe);
      });
    }
  }

  /* ---------- 4-1. 유입 경로(utm) 기억 ----------
     광고·게시글 링크에 붙은 utm_source / utm_content 등을 이 브라우저에 30일 동안 기억해 두었다가
     예약 신청서를 보낼 때 함께 전송합니다. 신청하지 않으면 어디에도 보내지 않습니다. */
  var UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
  var utm = {};
  try {
    var saved = JSON.parse(localStorage.getItem("hk_utm") || "{}");
    if (!saved.at || Date.now() - saved.at > 30 * 24 * 3600 * 1000) saved = {};   /* 30일 지나면 버림 */
    var qs = new URLSearchParams(location.search);
    var fresh = {};
    UTM_KEYS.forEach(function (k) { var v = qs.get(k); if (v) fresh[k] = v.slice(0, 80); });
    if (Object.keys(fresh).length) { fresh.at = Date.now(); utm = fresh; localStorage.setItem("hk_utm", JSON.stringify(utm)); }
    else utm = saved;
  } catch (e) { utm = {}; }

  /* ---------- 5. 예약 폼 ---------- */
  var form = document.getElementById("reserve-form");
  if (!form) return;

  var msgBox = document.querySelector(".form-msg");
  var result = document.getElementById("reserve-result");
  var summaryEl = document.getElementById("reserve-summary");
  var mailBtn = document.getElementById("result-mail");
  var copyBtn = document.getElementById("result-copy");
  var copyDone = document.querySelector(".copy-done");

  function showMsg(text, kind) {
    if (!msgBox) return;
    msgBox.className = "form-msg " + (kind === "ok" ? "is-ok" : "is-error");
    msgBox.textContent = text;
  }

  function val(name) {
    var el = form.elements[name];
    if (!el) return "";
    return (el.value || "").trim();
  }

  /* 시트의 '옵션' 칸과 알림 메일 제목에 들어갑니다 */
  var OPTION = "예약 신청 (확정 전 · 가능 여부 안내 필요)";

  /* 연락처 한 칸에 적은 값이 휴대폰 번호인지 이메일인지 가립니다. 둘 다 아니면 null */
  function readContact() {
    var v = val("contact");
    if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return { phone: "", email: v, shown: v };
    if (!/^[\d\s+().-]+$/.test(v)) return null;
    var d = v.replace(/\D/g, "").replace(/^82/, "").replace(/^(?=1)/, "0");
    if (!/^01[016789]\d{7,8}$/.test(d)) return null;
    var p = d.replace(/^(\d{3})(\d{3,4})(\d{4})$/, "$1-$2-$3");
    return { phone: p, email: "", shown: p };
  }

  function prettyDate(v) {
    if (!v) return "";
    var p = v.split("-");
    if (p.length !== 3) return v;
    return p[0] + "년 " + Number(p[1]) + "월 " + Number(p[2]) + "일";
  }

  function buildSummary(contact) {
    var lines = [];
    lines.push("[마음 키오스크 예약 신청]");
    lines.push("· 예식일: " + prettyDate(val("weddingDate")));
    lines.push("· 예식장: " + val("venue"));
    lines.push("· 안내받을 연락처: " + contact.shown);
    if (val("memo")) lines.push("· 궁금한 점: " + val("memo"));
    lines.push("");
    lines.push("보낸 곳: heartkiosk.com 예약 페이지");
    return lines.join("\n");
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    if (!form.checkValidity()) {
      var firstBad = form.querySelector(":invalid");
      showMsg("입력하지 않았거나 형식이 맞지 않는 항목이 있어요. 표시된 곳을 확인해 주세요.", "error");
      if (firstBad) {
        firstBad.focus();
        firstBad.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }
    var contact = readContact();
    if (!contact) {
      showMsg("휴대폰 번호(010-0000-0000) 또는 이메일 주소를 확인해 주세요.", "error");
      form.elements["contact"].focus();
      return;
    }

    var text = buildSummary(contact);
    var subject = "[예약 신청] " + prettyDate(val("weddingDate")) + " " + val("venue");

    /* 자동 접수 엔드포인트가 설정되어 있으면 그쪽으로 전송 */
    if (CFG.reserveEndpoint) {
      showMsg("신청을 보내는 중입니다…", "ok");
      var submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      /* Google Apps Script 웹앱은 OPTIONS 사전 요청에 응답하지 않아
         application/json 으로 보내면 브라우저가 막습니다.
         text/plain 은 사전 요청이 없는 '단순 요청'이라 그대로 전달되고,
         서버(Apps Script)는 본문을 JSON 으로 읽습니다. */
      fetch(CFG.reserveEndpoint, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          submittedAt: new Date().toISOString(),
          weddingDate: val("weddingDate"),
          venue: val("venue"),
          phone: contact.phone,
          email: contact.email,
          option: OPTION,
          memo: val("memo"),
          utmSource: utm.utm_source || "",
          utmMedium: utm.utm_medium || "",
          utmCampaign: utm.utm_campaign || "",
          utmContent: utm.utm_content || "",
          utmTerm: utm.utm_term || "",
          source: "heartkiosk.com"
        }),
        redirect: "follow"
      }).then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.text();
      }).then(function (body) {
        var data = null;
        try { data = JSON.parse(body); } catch (e) { data = null; }
        /* Apps Script 가 {ok:true} 를 돌려줄 때만 접수 성공으로 본다.
           (권한 설정이 틀리면 로그인 페이지가 200 으로 와서 성공처럼 보일 수 있음) */
        if (!data || data.ok !== true) throw new Error("unexpected response");
        if (submitBtn) submitBtn.disabled = false;
        if (msgBox) msgBox.className = "form-msg";
        form.style.display = "none";
        if (window.hkTrack) window.hkTrack("lead_submit", { utm_source: utm.utm_source || "", utm_content: utm.utm_content || "" });
        openResult(text, subject, false, contact.shown);
      }).catch(function () {
        if (submitBtn) submitBtn.disabled = false;
        showMsg("자동 접수에 실패했습니다. 아래 '메일로 보내기' 또는 카카오톡으로 보내주세요.", "error");
        openResult(text, subject, true);
      });
      return;
    }

    openResult(text, subject, true);
  });

  function openResult(text, subject, needSend, shown) {
    if (!result) return;
    if (summaryEl) summaryEl.textContent = text;
    if (mailBtn) {
      mailBtn.href = "mailto:" + (CFG.email || "heartkioskofficial@gmail.com") +
        "?subject=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(text);
      mailBtn.style.display = needSend ? "" : "none";
    }
    if (copyBtn) copyBtn.style.display = needSend ? "" : "none";
    var title = document.getElementById("result-title");
    if (title) title.textContent = needSend ? "아직 접수되지 않았습니다" : "예약 신청이 접수되었습니다";
    var badge = result.querySelector(".badge");
    if (badge) badge.textContent = needSend ? "!" : "✓";
    var steps = document.getElementById("result-steps");
    if (steps) {
      steps.textContent = "";
      (needSend ? [
        "아래 ‘메일로 보내기’를 눌러 주세요. 메일 앱이 열리면 그대로 보내시면 됩니다.",
        "메일 앱이 없다면 ‘내용 복사’ 후 카카오톡 채널에 붙여넣어 보내 주세요."
      ] : [
        "남겨 주신 연락처(" + shown + ")로 예약 가능 여부와 상세 안내를 보내 드립니다.",
        "아직 예약이 확정된 것은 아니며, 지금 결제하실 금액은 없습니다.",
        "안내를 보고 결정하시면 예약금 입금 후 예약이 확정됩니다."
      ]).forEach(function (t) {
        var li = document.createElement("li");
        li.textContent = t;
        steps.appendChild(li);
      });
    }
    var kakao = result.querySelector("[data-kakao]");
    if (kakao) kakao.textContent = needSend ? "카카오톡으로 보내기" : "카카오톡으로 문의";
    result.classList.add("is-open");
    result.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var text = summaryEl ? summaryEl.textContent : "";
      function done() {
        if (copyDone) copyDone.classList.add("is-on");
        setTimeout(function () { if (copyDone) copyDone.classList.remove("is-on"); }, 2600);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, fallback);
      } else { fallback(); }
      function fallback() {
        var ta = document.createElement("textarea");
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); done(); } catch (e) { /* noop */ }
        document.body.removeChild(ta);
      }
    });
  }

  /* 날짜 최소값: 오늘 */
  var dateInput = form.elements["weddingDate"];
  if (dateInput) {
    var t = new Date();
    var iso = t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0");
    dateInput.min = iso;
  }

  /* 신청서를 처음 만질 때 한 번 기록(2026-12-26부터. 그 전에는 옵션을 고를 때 기록) */
  var started = false;
  form.addEventListener("input", function () {
    if (msgBox) msgBox.className = "form-msg";
    if (started) return;
    started = true;
    if (window.hkTrack) window.hkTrack("checkout_intent", { plan: "apply_start" });
  });
})();
