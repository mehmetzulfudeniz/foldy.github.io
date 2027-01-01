/* Optional manual placement on Foldy's two marketing pages. */
(() => {
  "use strict";
  const config = window.FOLDY_ADS_CONFIG;
  const homes = new Set(["/", "/index.html", "/en/", "/en/index.html"]);
  const eligiblePage = () => location.protocol === "https:" &&
    location.hostname === "foldy.lumivexsoft.com" && homes.has(location.pathname) &&
    !location.search && !location.hash;
  const domainGroupId = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

  if (!eligiblePage() || config?.enabled !== true || config.adSenseApprovalVerified !== true ||
      config.certifiedCmpConfigured !== true || !domainGroupId.test(config.cookiebotDomainGroupId) ||
      !/^ca-pub-\d{16}$/.test(config.publisherId) || !/^\d{10}$/.test(config.homeSlotId)) return;

  const box = document.getElementById("foldy-ad");
  const control = document.getElementById("foldy-ad-control");
  const privacy = document.getElementById("foldy-cmp-control");
  const target = document.getElementById("foldy-ad-target");
  const status = document.getElementById("foldy-ad-status");
  if (!box || !control || !privacy || !target || !status || document.getElementById("Cookiebot")) return;

  const t = (tr, en) => document.documentElement.lang === "en" ? en : tr;
  const key = "foldy-ads-opt-in-v1";
  let optedIn = false;
  let tcfAllowed = false;
  let listening = false;
  let requested = false;
  let editingPreferences = false;
  let pendingFill = null;
  let stopped = false;
  try { optedIn = localStorage.getItem(key) === "yes"; } catch {}

  function updateControl() {
    control.textContent = optedIn ? t("Reklam iznini geri al", "Withdraw ad permission") :
      t("Reklamları kabul et", "Allow advertisements");
    control.setAttribute("aria-pressed", String(optedIn));
  }

  function mayRequest() {
    return !stopped && eligiblePage() && optedIn && tcfAllowed &&
      window.Cookiebot?.hasResponse === true && window.Cookiebot.consent?.marketing === true;
  }

  function reconcile() {
    if (!mayRequest()) {
      if (editingPreferences && optedIn && eligiblePage()) return;
      if (requested && !stopped) {
        stopped = true;
        target.replaceChildren();
        location.reload();
      }
      return;
    }
    if (pendingFill) {
      const fill = pendingFill;
      pendingFill = null;
      fill();
    }
    if (requested || document.visibilityState === "hidden" || target.getBoundingClientRect().width < 180) return;
    requested = true;
    const ad = document.createElement("ins");
    ad.className = "adsbygoogle foldy-ad-ins";
    Object.assign(ad.dataset, {
      adClient: config.publisherId, adSlot: config.homeSlotId,
      adFormat: "auto", fullWidthResponsive: "true"
    });
    target.append(ad);
    status.textContent = "";
    const script = document.createElement("script");
    script.async = true;
    script.crossOrigin = "anonymous";
    script.referrerPolicy = "no-referrer";
    script.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + config.publisherId;
    const unavailable = () => {
      target.replaceChildren();
      status.textContent = t("Reklam kullanılamıyor.", "Advertisement unavailable.");
    };
    script.onload = () => {
      pendingFill = () => {
        try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch { unavailable(); }
      };
      reconcile();
    };
    script.onerror = unavailable;
    document.head.append(script);
  }

  function connectCmp() {
    const cmp = window.Cookiebot;
    if (!cmp || typeof cmp.renew !== "function" || typeof window.__tcfapi !== "function") return;
    box.hidden = false;
    privacy.hidden = false;
    if (!listening) {
      listening = true;
      try {
        window.__tcfapi("addEventListener", 2, (data, success) => {
          const final = data?.eventStatus === "tcloaded" || data?.eventStatus === "useractioncomplete";
          // Opening the preference dialog pauses new requests. Let the visitor finish editing.
          if (success && data?.cmpStatus === "loaded" && data.eventStatus === "cmpuishown") {
            editingPreferences = true;
            tcfAllowed = false;
            return;
          }
          editingPreferences = false;
          tcfAllowed = success === true && final && data?.cmpStatus === "loaded" && data.cmpId === 134 &&
            (data.gdprApplies === false || (data.gdprApplies === true &&
              typeof data.tcString === "string" && data.tcString.trim().length > 0 &&
              data.purpose?.consents?.[1] === true && data.vendor?.consents?.[755] === true));
          reconcile();
        });
      } catch {
        listening = false;
        tcfAllowed = false;
      }
    }
    reconcile();
  }

  updateControl();
  privacy.addEventListener("click", () => window.Cookiebot?.renew());
  control.addEventListener("click", () => {
    const next = !optedIn;
    try { localStorage.setItem(key, next ? "yes" : "no"); } catch {
      if (!next) {
        optedIn = false;
        stopped = true;
        target.replaceChildren();
        updateControl();
      }
      status.textContent = t("Tercih kaydedilemedi. Tarayıcının site verilerini kontrol edin.",
        "Could not save your choice. Check your browser's site data.");
      return;
    }
    optedIn = next;
    updateControl();
    if (optedIn && !mayRequest()) window.Cookiebot?.renew();
    reconcile();
  });
  window.addEventListener("storage", event => {
    if ((event.key === key || event.key === null) && event.newValue !== "yes") {
      optedIn = false;
      updateControl();
      reconcile();
    }
  });
  window.addEventListener("hashchange", reconcile);
  window.addEventListener("resize", reconcile, {passive: true});
  document.addEventListener("visibilitychange", reconcile);
  for (const event of ["CookiebotOnConsentReady", "CookiebotOnAccept", "CookiebotOnDecline"]) {
    window.addEventListener(event, connectCmp);
  }

  const cmpScript = document.createElement("script");
  cmpScript.id = "Cookiebot";
  cmpScript.async = true;
  cmpScript.src = "https://consent.cookiebot.com/uc.js";
  cmpScript.dataset.cbid = config.cookiebotDomainGroupId;
  cmpScript.dataset.framework = "TCF";
  cmpScript.dataset.culture = document.documentElement.lang === "en" ? "EN" : "TR";
  cmpScript.onload = connectCmp;
  document.head.append(cmpScript);
})();
