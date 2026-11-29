// Uyandır — akış sayfaları: Cihazını seç (#/sec), Ara (#/ara), Karar (#/karar), Planım (#/plan). Modelsiz çalışır.
import { $, $$, icon, esc, store, newItem, addItem, removeItem, getItem, planItems, reviewItems, countUp, emit, hooks, REDUCED } from "./core.js";
import { CATALOG, BY_ID, PATHS, TAGS } from "./data.js";
import { buildIndex, search, normalizeTR } from "./search.js";
import { decide, worksOptions, WIPED_OPTIONS, availablePaths, wipeHref } from "./decide.js";
import { setQuiet, go } from "./router.js";
import { markDelivered, undoDelivered, impactBox, deliverButton } from "./cuzdan.js";
import { onWx, wxOnline, identifyModel, renderModelResult, confirmSend, modelInfoLine, modelById, MODEL_INDEX, SEND_NOTE, dbReady } from "./watsonx.js";
let justDone = null;

const INDEX = buildIndex(CATALOG);
const dev = (it) => BY_ID[it.type];
const pathTitle = (path, d) => (path === "reuse" && !d.hasData ? PATHS.reuse.titleNoData : PATHS[path].title);

function startWith(type, via) {
  if (store.returnTo === "tara" && hooks.addManual) {      // Tara'dan "Listeden seç": tarama listesine ekle, geri dön
    hooks.addManual(type);
    store.returnTo = null;
    go("#/tara");
    return;
  }
  const it = addItem(newItem(type, via));
  store.review = [it.uid];
  go("#/karar");
}

// ---------- Cihazını seç ----------
export function enterPick() {
  const fromScan = store.returnTo === "tara";
  $("#pick-back").href = fromScan ? "#/tara" : "#/";
  $("#pick-back span").textContent = fromScan ? "Taramaya dön" : "Ana sayfa";
  $("#pick-sub").textContent = fromScan ? "Seçtiğin cihaz tarama listene eklenir." : "Elindeki cihaza en çok benzeyene dokun.";
  const ul = $("#tiles");
  if (!ul.children.length) {
    ul.innerHTML = CATALOG.map((c) => `<li><button class="tile" data-t="${c.id}">${icon(c.icon)}<span>${c.name}</span></button></li>`).join("");
    ul.querySelectorAll(".tile").forEach((b) => (b.onclick = () => startWith(b.dataset.t, "select")));
  }
}
export function leavePick() { setTimeout(() => { if (!location.hash.startsWith("#/tara")) store.returnTo = null; }, 0); }

// ---------- Ara ----------
const EXAMPLES = ["telefon", "şarj aleti", "dizüstü", "kablo", "tablet"];
let searchBound = false;
export function enterSearch(query) {
  const q = query.get("q") || "";
  const input = $("#q");
  input.value = q;
  if (!searchBound) {
    searchBound = true;
    input.addEventListener("input", () => { renderResults(input.value); setQuiet("#/ara" + (input.value ? "?q=" + encodeURIComponent(input.value) : "")); });
    $("#search-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const r = search(INDEX, input.value);
      if (r.length) startWith(r[0].id, "search"); else renderResults(input.value);
    });
  }
  renderResults(q);
  if (!q) setTimeout(() => input.focus(), 0);
}
function renderResults(q) {
  const box = $("#search-results"), count = $("#search-count");
  const nq = normalizeTR(q);
  if (!nq) {
    count.textContent = "";
    box.innerHTML = `<p class="examples">Örnekler: ${EXAMPLES.map((e) => `<button class="chip" data-q="${e}">${e}</button>`).join("")}</p>`;
    box.querySelectorAll("[data-q]").forEach((b) => (b.onclick = () => { $("#q").value = b.dataset.q; $("#q").dispatchEvent(new Event("input")); }));
    return;
  }
  const r = search(INDEX, q);
  if (!r.length) {
    count.textContent = "Sonuç yok";
    box.innerHTML = `<div class="card nomatch">
        <p class="nm-title">${icon("i-search")}“${esc(q)}” için bir cihaz bulamadık.</p>
        <p>Yazımı kontrol et ya da listeden en çok benzeyeni seç.</p>
        <a class="btn primary" href="#/sec">Listeden seç${icon("i-arrow-right")}</a>
      </div>
      <div class="card rule">
        <h2>Elektronik bir eşyaysa genel kural</h2>
        <ul class="checks">
          <li>${icon("i-check")}Çalışıyorsa önce başkasına vermeyi ya da satmayı düşün.</li>
          <li>${icon("i-check")}Bozuksa diğer çöplerden ayrı tut ve resmî bir toplama noktasına bırak.</li>
          <li>${icon("i-check")}Kayıt dışı toplayıcıya verme.</li>
        </ul>
        <p class="src">Kaynak: <a href="#/hakkinda#kaynaklar">Elektronik atık yönetmeliği (Resmî Gazete, 26.12.2022), Md. 11</a> · <a href="#/nereye">Nereye götürürüm?</a></p>
      </div>`;
    return;
  }
  count.textContent = `${r.length} sonuç`;
  box.innerHTML = `<ul class="results">${r.map((x) => {
    const c = BY_ID[x.id];
    const syn = normalizeTR(c.name) !== x.term && normalizeTR(q) !== normalizeTR(c.name);
    return `<li><button class="result" data-t="${c.id}">${icon(c.icon)}<span class="rn">${c.name}</span>
      ${syn ? `<span class="rq">“${esc(q.trim())}” diye aradın</span>` : `<span class="rq"></span>`}<span class="rgo">Seç${icon("i-arrow-right")}</span></button></li>`;
  }).join("")}</ul>
  <p class="after">Aradığın bu değil mi? <a href="#/sec">Listeden seç</a></p>`;
  box.querySelectorAll(".result").forEach((b) => (b.onclick = () => startWith(b.dataset.t, "search")));
}

// ---------- Karar ----------
const prevStatus = new Map();
export function reviewGuard() {
  if (reviewItems().length) return null;
  return planItems().length ? "#/plan" : "#/sec";
}
export function enterReview() {
  $("#review-back").href = store.lastEntry || "#/";
  renderReview();
}
function radios(it, field, opts, labelId) {
  const val = it.answers[field];
  return `<div class="seg" role="radiogroup" aria-labelledby="${labelId}">${opts.map(([v, label], i) => {
    const sel = val === v, focusable = sel || (!val && i === 0);
    return `<button type="button" role="radio" aria-checked="${sel}" tabindex="${focusable ? 0 : -1}" data-uid="${it.uid}" data-f="${field}" data-v="${v}" class="${sel ? "sel" : ""}">
      <span class="mark" aria-hidden="true">${sel ? icon("i-check") : ""}</span>${label}</button>`;
  }).join("")}</div>`;
}
function wipeWarn(d) {
  return `<div class="wipe-warn">${icon("i-shield")}<div><b>Önce verini sil</b><span>Fotoğrafların, mesajların ve hesapların cihazda kalabilir. <a href="${wipeHref(d)}">Nasıl silinir?</a></span></div></div>`;
}
function pathCard(it, d, path, plan) {
  const ready = plan.status === "hazir";
  const rec = ready && plan.recommended === path, chosen = ready && plan.path === path;
  const p = PATHS[path];
  let sub = "", items = [];
  if (path === "reuse") {
    if (d.hasData) { sub = "Çalışan cihaz başkasının işine yarar."; items = ["Bir yakınına ya da bir bağış kampanyasına ver.", "İstersen ikinci el olarak sat."]; }
    else { sub = "Çekmecede değil, kullanımda olsun."; }
  } else if (path === "repair") {
    sub = "Açılıyor ama sorun çıkarıyorsa önce onarımı düşün.";
    items = ["Yetkili servisten ya da güvendiğin bir tamirciden fiyat iste.", ...(d.hasData ? ["Teslim etmeden önce verini yedekle ve mümkünse sil."] : []), "Onarım sana uygun gelmezse geri dönüşüme ver."];
  } else {
    sub = "Çalışmayan cihaz çöpe atılmaz.";
    items = ["Diğer çöplerden ayrı tut.", "Resmî bir toplama noktasına bırak.", "Kayıt dışı toplayıcıya verme."];
  }
  const tag = rec ? `<span class="pc-tag rec">${icon("i-check")}Öneri</span>` : chosen ? `<span class="pc-tag">${icon("i-check")}Seçtiğin</span>` : "";
  const cardsNote = chosen && path === "recycle" && d.hasData && it.answers.works === "hayır"
    ? `<p class="pc-note">${icon("i-info")}${d.cards ? "Cihaz açılmıyorsa SIM ve hafıza kartını çıkar; teslim ederken veri güvenliğini sor." : "Cihaz açılmıyorsa teslim ederken veri güvenliğini sor."}</p>` : "";
  return `<button type="button" class="path-card ${chosen ? "chosen" : ""} ${rec ? "rec" : ""}" data-uid="${it.uid}" data-path="${path}" aria-pressed="${chosen}" ${ready ? "" : "disabled"}>
    <span class="pc-head">${icon(p.icon)}<span class="pc-title">${pathTitle(path, d)}</span>${tag}</span>
    ${ready ? `${chosen && plan.needWipe ? "<span class=\"wipe-slot\"></span>" : ""}<span class="pc-sub">${sub}</span>
      ${items.length && chosen ? `<span class="pc-list">${items.map((x) => `<span>${x}</span>`).join("")}</span>` : ""}${cardsNote}` : ""}
  </button>`;
}
function routeChip(it, d, plan) {
  if (plan.status !== "hazir") return `<div class="route pending">Bekliyor…</div>`;
  const p = PATHS[plan.path];
  return `<div class="route ${plan.path}"><div class="rt">${icon(p.icon)}${pathTitle(plan.path, d)}</div>
    ${plan.needWipe ? `<a class="badge" href="${wipeHref(d)}">${icon("i-shield")}Önce verini sil</a>` : ""}</div>`;
}
function renderReview() {
  const items = reviewItems();
  const body = $("#review-body");
  const plans = items.map((it) => decide(it, dev(it)));
  const focus = document.activeElement && document.activeElement.dataset;
  const fKey = focus && focus.uid ? `[data-uid="${focus.uid}"]${focus.f ? `[data-f="${focus.f}"][data-v="${focus.v}"]` : ""}${focus.path ? `[data-path="${focus.path}"]` : ""}` : null;

  if (items.length === 1) {
    const it = items[0], d = dev(it), plan = plans[0];
    const q1 = `q1-${it.uid}`, q2 = `q2-${it.uid}`;
    body.innerHTML = `<div class="single">
      <h1 id="review-h1" class="dev-h1">${icon(d.icon)}${d.name}</h1>
      <p class="sub">Kamera ya da biz cihazın durumunu bilemeyiz. Sen söyle, yolu birlikte bulalım.</p>
      ${it.hint ? `<p class="hint">${icon("i-sparkle")}${esc(it.hint)} (yapay zekâ ipucu, karar değil)</p>` : ""}
      <div class="qs">
        <div class="q"><p class="ql" id="${q1}">1. ${d.name} çalışıyor mu?</p>${radios(it, "works", worksOptions(d), q1)}
          ${d.repairable ? `<p class="qhelp">Emin değilsen “Açılıyor ama sorunlu”yu seç.</p>` : ""}</div>
        ${plan.askWiped ? `<div class="q"><p class="ql" id="${q2}">2. Verilerini sildin mi? <span class="qex">Fotoğraflar, mesajlar, hesaplar…</span></p>${radios(it, "wiped", WIPED_OPTIONS, q2)}</div>`
          : !d.hasData ? `<div class="q"><p class="na">Bu cihaz kişisel veri taşımaz.</p></div>` : ""}
      </div>
      <p class="paths-label">Senin için önerilen yol</p>
      ${plan.status !== "hazir" ? `<p class="paths-wait">Soruları yanıtla, yolu birlikte bulalım.</p>` : ""}
      <div class="paths n${availablePaths(d).length}">${availablePaths(d).map((p) => pathCard(it, d, p, plan)).join("")}</div>
    </div>`;
    if (plan.needWipe) { const slot = body.querySelector(".wipe-slot"); if (slot) slot.outerHTML = wipeWarn(d); }
    $("#progress").textContent = "";
  } else {
    const k = plans.filter((p) => p.status === "hazir").length;
    body.innerHTML = `<h1 id="review-h1">Her cihaz için kısa sorular</h1>
      <p class="sub">Kamera ya da biz cihazın durumunu bilemeyiz. Sen söyle, yolu birlikte bulalım.</p>
      <div class="rows">${items.map((it, i) => {
        const d = dev(it), plan = plans[i], q1 = `q1-${it.uid}`, q2 = `q2-${it.uid}`;
        const awake = plan.status === "hazir";
        const wasAwake = prevStatus.get(it.uid) === "hazir";
        return `<div class="row ${awake ? "awake" : "sleeping"} ${awake && !wasAwake && prevStatus.has(it.uid) ? "awake-now" : ""}">
          <div class="dname">${icon(d.icon)}<span>${d.name}</span>${it.hint ? `<span class="hint">${icon("i-sparkle")}${esc(it.hint)}</span>` : ""}</div>
          <div class="q"><p class="ql" id="${q1}">Çalışıyor mu?</p>${radios(it, "works", worksOptions(d), q1)}</div>
          <div class="q">${plan.askWiped ? `<p class="ql" id="${q2}">Verilerini sildin mi?</p>${radios(it, "wiped", WIPED_OPTIONS, q2)}`
            : `<p class="ql">&nbsp;</p><p class="na">${d.hasData ? "Açılmıyor: veri sorusu yok" : "Kişisel veri taşımaz"}</p>`}</div>
          ${routeChip(it, d, plan)}
        </div>`;
      }).join("")}</div>`;
    $("#progress").textContent = `${k} / ${items.length} hazır`;
  }
  items.forEach((it, i) => prevStatus.set(it.uid, plans[i].status));

  // olaylar
  body.querySelectorAll('[role="radio"]').forEach((b) => {
    b.onclick = () => setAnswer(b.dataset.uid, b.dataset.f, b.dataset.v);
    b.onkeydown = (e) => {
      if (!["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].includes(e.key)) return;
      e.preventDefault();
      const group = [...b.parentElement.children];
      const i = group.indexOf(b), n = group.length;
      const next = group[(i + (e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : n - 1)) % n];
      next.focus(); next.click();
    };
  });
  body.querySelectorAll(".path-card").forEach((b) => (b.onclick = () => {
    const it = getItem(b.dataset.uid);
    it.choice = b.dataset.path === decide({ ...it, choice: null }, dev(it)).recommended ? null : b.dataset.path;
    renderReview();
  }));
  if (fKey) { const el = body.querySelector(fKey); if (el) el.focus({ preventScroll: true }); }

  const btn = $("#btn-to-plan");
  const missing = plans.reduce((s, p) => s + p.missing, 0);
  const left = plans.filter((p) => p.status !== "hazir").length;
  btn.disabled = left > 0;
  btn.innerHTML = left === 0 ? `Planımı göster${icon("i-arrow-right")}`
    : items.length === 1 ? `Planımı göster · ${missing} soru kaldı` : `Planımı göster · ${left} cihaz kaldı`;
}
function setAnswer(uid, f, v) {
  const it = getItem(uid);
  if (!it) return;
  it.answers[f] = v;
  if (f === "works") it.choice = null;
  renderReview();
}
export function commitReview() {
  const items = reviewItems();
  if (!items.length || items.some((it) => decide(it, dev(it)).status !== "hazir")) return;
  items.forEach((it) => (it.inPlan = true));
  if (items.some((it) => it.scanKey)) store.scanConsumed = true;
  emit();
  go("#/plan");
}
export function onReviewChange() { if (document.body.dataset.route === "karar") renderReview(); }

// ---------- Planım ----------
export function enterPlan() { renderPlan(true); }
onWx(() => { if (document.body.dataset.route === "plan") renderPlan(false); });
dbReady.then(() => { if (document.body.dataset.route === "plan") renderPlan(false); });   // veri seti geç yüklenirse

// ---------- Plan satırı: watsonx model tahmini ----------
let wxTarget = null, wxInput = null;
function wxFile() {
  if (wxInput) return wxInput;
  wxInput = document.createElement("input");
  Object.assign(wxInput, { type: "file", accept: "image/*", id: "wx-file", hidden: true });
  wxInput.setAttribute("capture", "environment");
  document.body.appendChild(wxInput);
  wxInput.onchange = async () => {
    const f = wxInput.files[0]; wxInput.value = "";
    const it = wxTarget && getItem(wxTarget);
    if (!f || !it) return;
    const box = $(`#wx-r-${it.uid}`);
    if (!box) return;
    const img = new Image(); img.src = URL.createObjectURL(f);
    try { await img.decode(); } catch { box.innerHTML = "<div>Bu fotoğraf açılamadı.</div>"; return; }
    if (!(await confirmSend(box))) return;
    box.innerHTML = "<div>watsonx'e gönderildi, model tahmin ediliyor…</div>";
    try {
      const res = await identifyModel(img);
      renderModelResult(box, res, { typeHint: it.type, onApply: (info) => { it.model = info; renderPlan(false); } });
    } catch (e) { box.innerHTML = `<div>watsonx'e ulaşılamadı (${esc(e.message || "hata")}). Cihaz türünün genel aralığı kullanılır.</div>`; }
  };
  return wxInput;
}
// Model bazlı veri seti olan türler: kullanıcı modeli listeden seçer (watsonx gerekmez, çevrim dışı çalışır).
const MODEL_TYPES = ["phone", "tablet", "laptop"];
function modelOptions(opts, selected) {
  const brands = [...new Set(opts.map((m) => m.brand || "Diğer"))].sort((a, b) => a.localeCompare(b, "tr"));
  return brands.map((br) => `<optgroup label="${esc(br)}">${opts.filter((m) => (m.brand || "Diğer") === br)
    .sort((a, b) => a.name.localeCompare(b.name, "tr", { numeric: true }))
    .map((m) => `<option value="${esc(m.id)}" ${selected === m.id ? "selected" : ""}>${esc(m.name)}${m.kg != null ? "" : m.total != null ? " (toplam değer)" : " (genel aralık)"}</option>`).join("")}</optgroup>`).join("");
}
function modelRow(it, path) {
  const e = it.model && it.model.entryId ? modelById(it.model.entryId) : null;
  const opts = MODEL_TYPES.includes(it.type) ? MODEL_INDEX.filter((m) => m.type === it.type) : [];
  if (!it.model && !opts.length && !wxOnline()) return "";
  const info = e ? modelInfoLine(e, path) : "";
  return `<div class="pr-model">
    ${opts.length ? `<label class="wx-pick" for="msel-${it.uid}"><span>Modelini seç <small>(${opts.length} model; cihazına özel değer)</small></span>
      <select id="msel-${it.uid}" data-msel="${it.uid}"><option value="">Bilmiyorum / listede yok</option>${modelOptions(opts, e && e.id)}</select></label>` : ""}
    ${it.model ? `<p class="pm-h">Model: <b>${esc(it.model.label)}</b> <span class="wx-tag">${it.model.ai && !it.model.corrected ? "AI tahmini; doğrula" : "Sen seçtin"}</span></p>
      ${info || (path === "reuse" ? `<p class="fine">Bu model için üretim değeri yok; cihaz türünün genel aralığı kullanılır.</p>` : `<p class="fine">Model bazlı sayı yalnızca ver ya da sat yolunda gösterilir.</p>`)}` : ""}
    ${wxOnline() ? `<button type="button" class="linkbtn wx-btn" data-wx="${it.uid}">${icon("i-sparkle")}Modelini tanı (watsonx)</button><span class="fine wx-send">${esc(SEND_NOTE)}</span>` : ""}
    <div class="ai-result" id="wx-r-${it.uid}" aria-live="polite"></div>
  </div>`;
}
function renderPlan(animate) {
  const page = $("#plan-page");
  const items = planItems();
  if (!items.length) {
    page.innerHTML = `<div class="empty-plan"><h1 id="plan-h1">Planında henüz cihaz yok.</h1>
      <p class="sub">Bir cihaz seç, iki kısa soruyu yanıtla; ne yapacağın burada birikir.</p>
      <a class="btn primary" href="#/">Bir cihazla başla${icon("i-arrow-right")}</a></div>`;
    return;
  }
  const plans = items.map((it) => ({ it, d: dev(it), plan: decide(it, dev(it)) }));
  const by = (p) => plans.filter((x) => x.plan.path === p).length;
  const split = [[by("reuse"), "ver ya da sat"], [by("repair"), "onar"], [by("recycle"), "geri dönüştür"]].filter(([n]) => n).map(([n, t]) => `${n} ${t}`).join(" · ");
  const phones = items.filter((i) => i.type === "phone").length;
  page.innerHTML = `
    <div class="flow-top"><span class="stepline">Adım 3 / 3 · Planın</span></div>
    <div class="plan-hero">
      <svg class="sunrise" viewBox="0 0 600 180" aria-hidden="true"><path class="sun" d="M120 170a180 180 0 0 1 360 0"/><path class="horizon" d="M20 170h560"/></svg>
      <h1 id="plan-h1"><span class="big" id="plan-total">${items.length}</span><span class="hero-t">cihaz çekmeceden çıkıyor</span></h1>
      <p class="split">${split}</p>
    </div>
    <ol class="plan-rows">${plans.map(({ it, d, plan }, i) => `
      <li class="plan-row" style="--i:${i}" data-row="${it.uid}">
        <div class="pr-head">
          <span class="pr-dev">${icon(d.icon)}${d.name}</span>
          <span class="pr-path ${plan.path}">${icon(PATHS[plan.path].icon)}${pathTitle(plan.path, d)}</span>
          <span class="pr-actions"><a href="#/karar" data-edit="${it.uid}">Değiştir</a>
            <button class="rm" data-rm="${it.uid}" aria-label="${d.name} plandan kaldır">${icon("i-x")}</button></span>
        </div>
        ${modelRow(it, plan.path)}
        <ol class="steps">${plan.steps.map((s) => `<li class="st-${s.kind}">${s.kind === "wipe" ? icon("i-shield") : s.kind === "warn" ? icon("i-ban") : ""}<span>${s.text}</span>${s.link ? `<a href="${s.link.href}">${s.link.label}${icon("i-arrow-right")}</a>` : ""}</li>`).join("")}</ol>
        ${it.delivered && it.delivered.path === plan.path ? impactBox(it, d, justDone === it.uid) : deliverButton(it)}
      </li>`).join("")}
    </ol>
    ${phones ? `<div class="metal"><span class="mh">${icon("i-gem")}Çekmecedeki küçük maden</span>
      <span class="mv">≈${phones * 36} mg altın · ≈${phones * 90} mg gümüş</span>
      <span class="datatag">${icon("i-info")}${phones} telefon × bir örnek telefondaki değer (Plymouth Üniv., 2019)</span><span class="fine m-note">${BY_ID.phone.xrayNote2}</span></div>` : ""}
    <div class="actions plan-actions">
      <a class="btn primary" href="#/" id="btn-add-more">${icon("i-plus")}Başka cihaz ekle</a>
      <a class="sec-link" href="#/topluluklar">Bunu okulunda, ofisinde ya da apartmanında kampanyaya dönüştür${icon("i-arrow-right")}</a>
    </div>`;
  if (animate) countUp($("#plan-total"), items.length, 900);
  else page.classList.add("no-anim");
  if (animate) page.classList.remove("no-anim");
  page.querySelectorAll("[data-edit]").forEach((a) => (a.onclick = (e) => { e.preventDefault(); store.review = [a.dataset.edit]; go("#/karar"); }));
  page.querySelectorAll("[data-done]").forEach((b) => (b.onclick = () => {
    const it = getItem(b.dataset.done); if (!it) return;
    markDelivered(it, decide(it, dev(it)).path); justDone = it.uid; renderPlan(false); justDone = null;
    page.querySelector(`[data-row="${it.uid}"] .dl-h`)?.focus({ preventScroll: false });
  }));
  page.querySelectorAll("[data-undo]").forEach((b) => (b.onclick = () => {
    const it = getItem(b.dataset.undo); if (!it) return;
    undoDelivered(it); renderPlan(false); page.querySelector(`[data-done="${it.uid}"]`)?.focus();
  }));
  page.querySelectorAll("[data-wx]").forEach((b) => (b.onclick = () => { wxTarget = b.dataset.wx; wxFile().click(); }));
  page.querySelectorAll("[data-msel]").forEach((s) => (s.onchange = () => {
    const it = getItem(s.dataset.msel); if (!it) return;
    const e = s.value ? modelById(s.value) : null;
    it.model = e ? { entryId: e.id, label: e.name, ai: it.model && it.model.ai, corrected: true } : null;
    renderPlan(false); $(`#msel-${it.uid}`)?.focus();
  }));
  page.querySelectorAll("[data-rm]").forEach((b) => (b.onclick = () => { removeItem(b.dataset.rm); renderPlan(false); $("#plan-h1")?.focus(); }));
}
