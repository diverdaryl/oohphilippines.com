/* ============================================================================
 * OOH Philippines — site-wide sponsored banner (direct-sold)
 * Drop-in: add  <script src="banner.js"></script>  before </body> on any page.
 * Self-contained: needs no page CSS and no Supabase client on the page.
 * Reads the SAME Supabase `banner_ads` table the home page uses, so the
 * advertiser is managed in ONE place. Shows ads whose placement is
 * home / both / site / all, honouring active + start_date/end_date.
 * Keeps impression + click tracking via the ad_track RPC.
 * Shows a subtle "Your ad here" house fallback when nothing is booked.
 * ========================================================================== */
(function () {
  "use strict";
  if (window.__oohBannerLoaded) return;      // guard against double-include
  window.__oohBannerLoaded = true;

  var SB  = "https://xecxfkuzexshafwuuizf.supabase.co";
  var KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhlY3hma3V6ZXhzaGFmd3V1aXpmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU3NTk1MTIsImV4cCI6MjA5MTMzNTUxMn0.sZrRmesCDn0DsuldUD8zIhi1gX1ajIKX0aULqNBX_To";
  var H = { apikey: KEY, Authorization: "Bearer " + KEY };

  var ads = [], idx = 0, timer = null, impressed = {};

  function track(adId, kind) {
    try {
      fetch(SB + "/rest/v1/rpc/ad_track", {
        method: "POST",
        headers: { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ ad_id: adId, kind: kind }),
        keepalive: true
      });
    } catch (e) {}
  }
  function impression(adId) { if (impressed[adId]) return; impressed[adId] = true; track(adId, "imp"); }

  // --- build the container and insert it high on the page -------------------
  function mount() {
    var slot = document.getElementById("siteAdSlot");  // optional manual placement
    var wrap = document.createElement("div");
    wrap.id = "oohBanner";
    wrap.style.cssText = "max-width:728px;margin:18px auto;padding:0 16px;box-sizing:border-box;font-family:'Segoe UI',system-ui,Arial,sans-serif;";
    wrap.innerHTML =
      '<div style="font-size:10px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;color:#9aa7b2;margin:0 2px 4px;">Sponsored</div>' +
      '<a id="oohBannerLink" href="#" target="_blank" rel="noopener sponsored" style="display:none;border-radius:12px;overflow:hidden;box-shadow:0 4px 18px rgba(0,0,0,.10);border:1px solid #e0e6ec;">' +
        '<img id="oohBannerImg" src="" alt="Advertisement" style="display:block;width:100%;height:auto;max-height:110px;object-fit:cover;">' +
      '</a>' +
      '<a id="oohBannerHouse" href="mailto:info@oohphilippines.com?subject=Banner%20Advertising%20Inquiry" style="display:none;text-decoration:none;">' +
        '<div style="border:1px dashed #F3A261;border-radius:12px;padding:14px 18px;background:#fff8f1;text-align:center;">' +
          '<div style="font-weight:800;color:#1F3B5C;font-size:14px;">📢 Your ad here — reach the Philippine OOH industry</div>' +
          '<div style="color:#7a6a58;font-size:12px;margin-top:3px;">Billboard operators, agencies &amp; media planners · info@oohphilippines.com</div>' +
        '</div>' +
      '</a>' +
      '<div id="oohBannerDots" style="text-align:center;margin-top:6px;"></div>';

    if (slot) { slot.appendChild(wrap); return; }
    var anchor = document.querySelector(".nav-wrapper, header, nav, .nav-bar");
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(wrap, anchor.nextSibling);
    else document.body.insertBefore(wrap, document.body.firstChild);
  }

  function show(i) {
    if (!ads.length) return;
    idx = i % ads.length;
    var ad = ads[idx];
    var link = document.getElementById("oohBannerLink");
    var img = document.getElementById("oohBannerImg");
    img.src = ad.image_url;
    img.alt = (ad.advertiser || "Advertisement") + " — advertisement";
    link.href = ad.link_url || "#";
    link.onclick = function () { track(ad.id, "click"); };
    impression(ad.id);
    var dots = document.getElementById("oohBannerDots").children;
    for (var d = 0; d < dots.length; d++) dots[d].style.background = (d === idx) ? "#1F3B5C" : "#cfd8e0";
  }

  function render() {
    var link = document.getElementById("oohBannerLink");
    var house = document.getElementById("oohBannerHouse");
    var dots = document.getElementById("oohBannerDots");
    if (!ads.length) { link.style.display = "none"; house.style.display = "block"; dots.innerHTML = ""; return; }
    house.style.display = "none";
    link.style.display = "block";
    dots.innerHTML = "";
    if (ads.length > 1) {
      ads.forEach(function (_, i) {
        var s = document.createElement("span");
        s.style.cssText = "display:inline-block;width:8px;height:8px;border-radius:50%;background:#cfd8e0;margin:0 3px;cursor:pointer;";
        s.onclick = function () { show(i); reset(); };
        dots.appendChild(s);
      });
    }
    show(0);
    reset();
  }
  function reset() {
    if (timer) clearInterval(timer);
    if (ads.length > 1) timer = setInterval(function () { show(idx + 1); }, 6000);
  }

  function load() {
    mount();
    var today = new Date().toISOString().slice(0, 10);
    fetch(SB + "/rest/v1/banner_ads?select=id,advertiser,image_url,link_url,placement,start_date,end_date&active=eq.true&placement=in.(home,both,site,all)", { headers: H })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (rows) {
        ads = (rows || []).filter(function (a) {
          return (!a.start_date || a.start_date <= today) && (!a.end_date || a.end_date >= today);
        });
        render();
      })
      .catch(function () { render(); });   // on failure, show house fallback
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", load);
  else load();
})();
