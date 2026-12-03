/* Loads your projects, package prices and monthly plans from the database (edited in admin.html).
   Loaded AFTER script.js. If the database is empty or unreachable, the site keeps the content in script.js. */
(function () {
  /* WHAT COMES FROM THE DATABASE (edited in admin.html)
     true  = the website shows what is saved in the database
     false = the website keeps what is written in script.js
     Right now your packages and monthly plans come from script.js. */
  const FROM_DATABASE = { projects: true, packages: false, plans: false };

  const hide = [FROM_DATABASE.packages && "packagesGrid", FROM_DATABASE.plans && "plansGrid"]
    .filter(Boolean).map(id => document.getElementById(id)).filter(Boolean);
  hide.forEach(el => { el.style.visibility = "hidden"; }); // avoids a flash of old prices

  // Default to South African rand. Visitors can still switch to US dollars with the currency toggle.
  try {
    if (typeof selectedCurrency !== "undefined" && selectedCurrency !== "ZAR") {
      selectedCurrency = "ZAR";
      refreshPrices();
    }
  } catch (e) { /* keep whatever script.js rendered */ }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  const escapeHtml = value => String(value).replace(/[&<>"']/g, ch => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]
  ));

  function replaceAll(target, items) {
    target.splice(0, target.length, ...items);
  }

  function renderFullstack(items) {
    const section = document.getElementById("fullstack");
    const grid = document.getElementById("fullstackGrid");
    const footLink = document.getElementById("footFullstack");
    if (!section || !grid) return;

    if (!items.length) {
      section.hidden = true;
      if (footLink) footLink.hidden = true;
      return;
    }

    grid.innerHTML = items.map(p => {
      const url = `https://${escapeHtml(p.domain)}`;
      const tags = (p.tags || []).map(t => `<li>${escapeHtml(t)}</li>`).join("");
      const img = p.image
        ? `<img src="${escapeHtml(p.image)}" alt="Screenshot of ${escapeHtml(p.name)}" loading="lazy" width="900" height="600">`
        : `<div class="fs-fallback">${escapeHtml(p.name)}</div>`;
      return `
        <article class="fs-card">
          <a class="fs-thumb" href="${url}" target="_blank" rel="noopener" aria-label="Open ${escapeHtml(p.name)} (${escapeHtml(p.domain)})">${img}</a>
          <div class="fs-body">
            <span class="tag">${escapeHtml(p.category)}</span>
            <h3>${escapeHtml(p.name)}</h3>
            ${p.note ? `<p>${escapeHtml(p.note)}</p>` : ""}
            ${tags ? `<ul class="fs-tags">${tags}</ul>` : ""}
            <a class="btn btn-ghost" href="${url}" target="_blank" rel="noopener">Visit ${escapeHtml(p.domain)}</a>
          </div>
        </article>`;
    }).join("");

    grid.querySelectorAll(".fs-thumb img").forEach(img => {
      img.addEventListener("error", () => {
        const div = document.createElement("div");
        div.className = "fs-fallback";
        div.textContent = img.alt.replace("Screenshot of ", "");
        img.replaceWith(div);
      });
    });

    section.hidden = false;
    if (footLink) footLink.hidden = false;
  }

  fetch("/api/content", { headers: { Accept: "application/json" }, signal: controller.signal })
    .then(response => { if (!response.ok) throw new Error("content unavailable"); return response.json(); })
    .then(data => {
      const websites = (data.projects || []).filter(p => p.kind !== "fullstack");
      const fullstack = (data.projects || []).filter(p => p.kind === "fullstack");

      let pricesChanged = false;
      if (FROM_DATABASE.packages && (data.packages || []).length) { replaceAll(PACKAGES, data.packages); pricesChanged = true; }
      if (FROM_DATABASE.plans && (data.plans || []).length) { replaceAll(PLANS, data.plans); pricesChanged = true; }

      if (FROM_DATABASE.projects && websites.length) {
        replaceAll(PROJECTS, websites);
        activeFilter = "All";
        renderFilters();
        renderWork();
      }

      if (pricesChanged) refreshPrices(); // redraws packages, plans and the "from" price

      const all = (data.projects || []);
      if (all.length) {
        const sites = document.getElementById("statSites");
        const industries = document.getElementById("statIndustries");
        if (sites) sites.textContent = all.length;
        if (industries) industries.textContent = new Set(all.map(p => p.category)).size;
      }

      renderFullstack(fullstack);
    })
    .catch(() => { /* keep the built-in content */ })
    .finally(() => {
      clearTimeout(timer);
      hide.forEach(el => { el.style.visibility = ""; });
    });
})();

/* Message shown when PayFast sends the customer back to the website (return_url / cancel_url). */
(function paymentReturn() {
  const params = new URLSearchParams(location.search);
  const state = params.get("payment");
  if (state !== "return" && state !== "cancel") return;

  const message = state === "return"
    ? "Thank you! Your payment was received and your subscription is being set up."
    : "Payment cancelled. No money was taken. You can try again any time, or message Blessing on WhatsApp for help.";

  params.delete("payment");
  const rest = params.toString();
  history.replaceState(null, "", location.pathname + (rest ? "?" + rest : "") + location.hash);

  setTimeout(() => { if (typeof toast === "function") toast(message); }, 500);
})();
