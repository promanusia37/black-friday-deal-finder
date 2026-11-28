// FridayProof — the deal finder's behaviour: verdicts, search, filters, sorting
// and the per-deal page. No network calls: everything comes from deals.js.

import { CHECKED_LABEL, DEALS } from "./deals.js";

const money = (n) =>
  "$" + n.toFixed(2).replace(/\.00$/, "").replace(/\B(?=(\d{3})+(?!\d))/g, ",");

const pctOff = (d) => Math.round((1 - d.price / d.was) * 100);
const saved = (d) => d.was - d.price;

// The "really a deal?" signal. A record low is the strongest evidence; after
// that the depth of the cut decides. A small cut on a product whose price
// never moves (this year's console) is honest, not hype.
export function verdict(d) {
  const pct = pctOff(d);
  if (d.low) return { label: "New low", cls: "v-low", why: "Lowest price on record for this product." };
  if (pct >= 50) return { label: "Strong deal", cls: "v-strong", why: "Half price or better against the usual price." };
  if (pct >= 30) return { label: "Good deal", cls: "v-good", why: "A real cut — a third or more off the usual price." };
  if (pct >= 15) return { label: "Fair deal", cls: "v-fair", why: "A genuine discount, but not the deepest this product sees." };
  return { label: "Weak deal", cls: "v-weak", why: "A small cut. Worth it only if you were buying it anyway." };
}

const CATEGORIES = [...new Set(DEALS.map((d) => d.category))];
const STORES = [...new Set(DEALS.map((d) => d.store))];

const state = {
  q: "",
  category: "All",
  store: "All",
  minPct: 0,
  verdict: "All",
  sort: "pct",
};

const root = document.getElementById("view");
const countEl = document.getElementById("count");

function dealCard(d) {
  const v = verdict(d);
  return `<article class="card">
    <div class="card-top">
      <span class="store">${d.store}</span>
      <span class="cat">${d.category}</span>
    </div>
    <h3><a href="#/deal/${d.id}">${d.title}</a></h3>
    <div class="prices">
      <span class="sale">${money(d.price)}</span>
      <span class="was">${money(d.was)}</span>
      <span class="off">−${pctOff(d)}%</span>
    </div>
    <p class="save">You save ${money(saved(d))}</p>
    <p class="verdict ${v.cls}">${v.label}</p>
    <p class="note">${d.note}</p>
    <div class="card-foot">
      <a class="buy" href="${d.url}" target="_blank" rel="noopener">View at ${d.store} ↗</a>
      <span class="checked">Checked ${CHECKED_LABEL}</span>
    </div>
  </article>`;
}

function applyFilters() {
  const q = state.q.trim().toLowerCase();
  let list = DEALS.filter((d) => {
    if (q && !(d.title + " " + d.store + " " + d.category).toLowerCase().includes(q)) return false;
    if (state.category !== "All" && d.category !== state.category) return false;
    if (state.store !== "All" && d.store !== state.store) return false;
    if (pctOff(d) < state.minPct) return false;
    if (state.verdict !== "All" && verdict(d).label !== state.verdict) return false;
    return true;
  });
  const by = {
    pct: (a, b) => pctOff(b) - pctOff(a),
    saved: (a, b) => saved(b) - saved(a),
    priceAsc: (a, b) => a.price - b.price,
    priceDesc: (a, b) => b.price - a.price,
    name: (a, b) => a.title.localeCompare(b.title),
  }[state.sort];
  return list.sort(by);
}

function renderList() {
  const list = applyFilters();
  const totalSaved = list.reduce((s, d) => s + saved(d), 0);
  const avgPct = list.length ? Math.round(list.reduce((s, d) => s + pctOff(d), 0) / list.length) : 0;
  countEl.textContent =
    `${list.length} of ${DEALS.length} deals · avg −${avgPct}% · ${money(totalSaved)} total savings on screen`;
  root.innerHTML = list.length
    ? `<div class="grid">${list.map(dealCard).join("")}</div>`
    : `<div class="empty"><h2>No deals match those filters</h2><p>Loosen the discount or clear the search — every deal on this board was checked today.</p></div>`;
}

function renderDetail(id) {
  const d = DEALS.find((x) => x.id === id);
  if (!d) {
    root.innerHTML = `<div class="empty"><h2>Deal not found</h2><p><a href="#/">Back to all deals</a></p></div>`;
    countEl.textContent = "";
    return;
  }
  const v = verdict(d);
  const same = DEALS.filter((x) => x.title !== d.title && x.category === d.category)
    .sort((a, b) => pctOff(b) - pctOff(a))
    .slice(0, 3);
  countEl.textContent = `${d.store} · ${d.category}`;
  root.innerHTML = `<article class="detail">
    <p><a href="#/">← All deals</a></p>
    <div class="card-top"><span class="store">${d.store}</span><span class="cat">${d.category}</span></div>
    <h2>${d.title}</h2>
    <div class="prices big">
      <span class="sale">${money(d.price)}</span>
      <span class="was">${money(d.was)}</span>
      <span class="off">−${pctOff(d)}%</span>
    </div>
    <p class="save">You save ${money(saved(d))} against the usual price of ${money(d.was)}.</p>
    <p class="verdict ${v.cls}">${v.label} — ${v.why}</p>
    <p class="note">${d.note}</p>
    <dl class="facts">
      <dt>Store</dt><dd>${d.store}</dd>
      <dt>Sale price</dt><dd>${money(d.price)}</dd>
      <dt>Usual price</dt><dd>${money(d.was)}</dd>
      <dt>Discount</dt><dd>−${pctOff(d)}% (${money(saved(d))} off)</dd>
      <dt>Price checked</dt><dd>${CHECKED_LABEL}</dd>
      <dt>Where the price was read</dt><dd>${d.source}</dd>
    </dl>
    <p><a class="buy big-buy" href="${d.url}" target="_blank" rel="noopener">View at ${d.store} ↗</a></p>
    <p class="fine">Prices move during Black Friday week — the store's page is the final word. This board lists only prices a deals source showed on the day it was checked.</p>
    ${same.length ? `<h3>More in ${d.category}</h3><div class="grid">${same.map(dealCard).join("")}</div>` : ""}
  </article>`;
}

function render() {
  const hash = location.hash || "#/";
  const m = hash.match(/^#\/deal\/([\w-]+)$/);
  if (m) renderDetail(m[1]);
  else renderList();
}

function fillSelect(id, values) {
  const el = document.getElementById(id);
  for (const v of values) {
    const o = document.createElement("option");
    o.value = v;
    o.textContent = v;
    el.appendChild(o);
  }
}

fillSelect("f-category", ["All", ...CATEGORIES]);
fillSelect("f-store", ["All", ...STORES]);
fillSelect("f-verdict", ["All", "New low", "Strong deal", "Good deal", "Fair deal", "Weak deal"]);

document.getElementById("f-search").addEventListener("input", (e) => { state.q = e.target.value; renderList(); });
document.getElementById("f-category").addEventListener("change", (e) => { state.category = e.target.value; renderList(); });
document.getElementById("f-store").addEventListener("change", (e) => { state.store = e.target.value; renderList(); });
document.getElementById("f-minpct").addEventListener("change", (e) => { state.minPct = Number(e.target.value); renderList(); });
document.getElementById("f-verdict").addEventListener("change", (e) => { state.verdict = e.target.value; renderList(); });
document.getElementById("f-sort").addEventListener("change", (e) => { state.sort = e.target.value; renderList(); });
document.getElementById("f-clear").addEventListener("click", () => {
  state.q = ""; state.category = "All"; state.store = "All";
  state.minPct = 0; state.verdict = "All"; state.sort = "pct";
  document.getElementById("f-search").value = "";
  document.getElementById("f-category").value = "All";
  document.getElementById("f-store").value = "All";
  document.getElementById("f-minpct").value = "0";
  document.getElementById("f-verdict").value = "All";
  document.getElementById("f-sort").value = "pct";
  renderList();
});

addEventListener("hashchange", render);
render();
