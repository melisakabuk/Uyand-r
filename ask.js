// Uyandır — "Uyandır'a sor": kaynaklı yanıt asistanı (D-017). Sağ altta açılan panel + #/sor sayfası.
// Çevrim dışı modda üretken yapay zekâ değil: cevaplar data.js QA'dan, eşleştirme qa.js'den.
// D-018: proxy açıksa (watsonx bağlı) soru + en iyi 3–5 yerel kayıt (QA + MODEL_DB) bağlam olarak Granite'e gider;
// Granite yalnızca bağlamdan cevap verir. Bağlam boşsa Granite çağrılmaz ("Bunu bilmiyorum"). Hata olursa yerel cevap.
import { $, icon, esc, ext } from "./core.js";
import { QA, QA_SUGGEST, SOURCES, CATALOG, BY_ID, CHECKED } from "./data.js";
import { buildQA, answerQA, rankQA, buildRagContext, citedSources } from "./qa.js";
import { onWx, wxOnline, wx, wxReady, checkStatus, ragChat, MODEL_INDEX } from "./watsonx.js";
import { modelsInText } from "./modelmatch.js";
import { buildIndex, search } from "./search.js";

const QI = buildQA(QA);
const DEV = buildIndex(CATALOG);
const BY_QA = Object.fromEntries(QA.map((x) => [x.id, x]));
export const ASK_LABEL = "Kaynaklı yanıt asistanı (üretken yapay zekâ değil)";
export const ASK_LABEL_WX = "watsonx Granite · kaynaklı: yalnızca Uyandır kayıtlarından cevaplar; sorun yerel proxy üzerinden IBM watsonx'e gider";
const askLabel = () => (wxOnline() ? ASK_LABEL_WX + (wx.mode === "mock" ? " (MOCK)" : "") : ASK_LABEL);

function srcLine(x) {
  if (!x.sources.length) return `<p class="a-src">Kaynak: ${esc(x.srcLabel)}</p>`;
  const links = x.sources.map((s) => `<span data-src="${s}">${ext(SOURCES[s].url, esc(SOURCES[s].short))}</span>`).join(" · ");
  return `<p class="a-src">Kaynak: ${links}${x.srcNote ? ` <small>(${esc(x.srcNote)})</small>` : ""} · <span class="a-chk">Son kontrol: ${CHECKED}</span></p>`;
}
function graniteHTML(res, ctx, top) {
  const allowed = [...new Set(ctx.flatMap((c) => c.sources))];
  const ids = citedSources(res.answer, allowed, SOURCES, ctx);
  const x = top && BY_QA[top.item.id];
  const links = ids.map((s) => `<span data-src="${s}">${ext(SOURCES[s].url, esc(SOURCES[s].short))}</span>`).join(" · ");
  const recs = ctx.map((c) => c.id).join(", ");
  return `<div class="msg a wx" data-qa="${x ? x.id : "none"}" data-wx="1"><p class="a-tag">${icon("i-sparkle")}watsonx Granite · kaynaklı${res.mock ? " · <b>MOCK yanıt</b>" : ""}</p>
    <p>${esc(res.answer.replace(/\s*\[(?:QA|MODEL):[^\]]*\]/g, ""))}</p>
    <p class="a-src">${links ? `Kaynak: ${links} · ` : "Kaynak belirtilmedi · "}<span class="a-chk">Bağlam: ${esc(recs)}</span> · <span class="a-chk">Son kontrol: ${CHECKED}</span></p>
    ${x && x.link ? `<a class="btn secondary sm a-go" href="${x.link.href}">${esc(x.link.label)}${icon("i-arrow-right")}</a>` : ""}</div>`;
}
function answerHTML(q, r) {
  if (r) {
    const x = BY_QA[r.item.id];
    return `<div class="msg a" data-qa="${x.id}"><p class="a-q">${esc(x.q)}</p><p>${esc(x.a)}</p>${srcLine(x)}
      ${x.link ? `<a class="btn secondary sm a-go" href="${x.link.href}">${esc(x.link.label)}${icon("i-arrow-right")}</a>` : ""}</div>`;
  }
  const dev = search(DEV, q)[0];
  const d = dev && BY_ID[dev.id];
  return `<div class="msg a nomatch" data-qa="none"><p class="a-q">Bunu bilmiyorum.</p>
    <p>Bu soruya kaynaklı bir cevabım yok; tahmin yürütmem. Cihazın için adım adım plan yapabilirsin.</p>
    <div class="a-acts">${d ? `<a class="btn secondary sm a-go" href="#/ara?q=${encodeURIComponent(q)}">${esc(d.name)} için plan yap${icon("i-arrow-right")}</a>` : ""}
      <a class="btn secondary sm a-go" href="#/sec">Listeden seç${icon("i-arrow-right")}</a>
      <a class="btn secondary sm a-go" href="#/ara">Adını yaz${icon("i-arrow-right")}</a></div></div>`;
}

// root içine sohbet arayüzünü kurar. onNavigate: bir bağlantıya tıklanınca (panel kapanır)
export function mountAsk(root, { idPrefix, onNavigate } = {}) {
  const p = idPrefix || "ask";
  root.innerHTML = `
    <p class="ask-tag">${icon("i-info")}<span class="ask-lbl">${esc(askLabel())}</span></p>
    <div class="ask-log" id="${p}-log" aria-live="polite">
      <div class="msg a intro"><p>Elektronik cihazın hakkında sor: nereye bırakılır, veri nasıl silinir, onarım, bağış, yönetmelik… Yalnızca Uyandır'daki kaynaklı bilgilerle cevap veririm.</p></div>
    </div>
    <div class="ask-sugg" aria-label="Örnek sorular">${QA_SUGGEST.map((id) => `<button type="button" class="chip" data-ask="${id}">${esc(BY_QA[id].q)}</button>`).join("")}</div>
    <form class="ask-form" id="${p}-form">
      <label class="sr" for="${p}-q">Sorunu yaz</label>
      <input id="${p}-q" type="text" autocomplete="off" placeholder="Örn. bozuk telefonu nereye atarım?" maxlength="200">
      <button class="btn primary sm" type="submit">Sor</button>
    </form>`;
  const log = root.querySelector(".ask-log"), input = root.querySelector("input");
  const lbl = root.querySelector(".ask-lbl");
  onWx(() => { lbl.textContent = askLabel(); });
  const scroll = () => { while (log.children.length > 21) log.children[1].remove(); log.lastElementChild.scrollIntoView({ block: "nearest" }); log.scrollTop = log.scrollHeight; };
  const ask = async (q) => {
    q = q.trim();
    if (!q) return;
    if (wx.mode === "checking") await wxReady();             // doğrudan #/sor?q= bağlantısında durum henüz bilinmiyor
    const ranked = rankQA(QI, q, 5);
    const r = ranked[0] || null;
    const ctx = wxOnline() ? buildRagContext(ranked.length ? ranked : rankQA(QI, q, 5, true), modelsInText(MODEL_INDEX, q), 5) : [];
    if (!ctx.length) { log.insertAdjacentHTML("beforeend", `<div class="msg u"><p>${esc(q)}</p></div>${answerHTML(q, r)}`); scroll(); return; }
    log.insertAdjacentHTML("beforeend", `<div class="msg u"><p>${esc(q)}</p></div><div class="msg a pending">Granite yanıtlıyor (yalnızca Uyandır kaynaklarından)…</div>`);
    const slot = log.lastElementChild; scroll();
    let html;
    try { html = graniteHTML(await ragChat(q, ctx), ctx, r); }
    catch (e) { console.warn("watsonx", e); checkStatus(); html = answerHTML(q, r).replace('<div class="msg a', '<div data-fallback="1" class="msg a'); }
    slot.outerHTML = html; scroll();
  };
  root.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); ask(input.value); input.value = ""; });
  root.querySelectorAll("[data-ask]").forEach((b) => (b.onclick = () => ask(BY_QA[b.dataset.ask].q)));
  root.addEventListener("click", (e) => { if (e.target.closest("a.a-go") && onNavigate) onNavigate(); });
  return { ask, input };
}

// ---------- Sağ alt panel ----------
let fab = null;
export function initAskFab() {
  const btn = $("#ask-fab"), panel = $("#ask-panel");
  fab = mountAsk($("#ask-body"), { idPrefix: "askp", onNavigate: () => close(false) });
  const open = () => { panel.hidden = false; btn.setAttribute("aria-expanded", "true"); document.body.classList.add("ask-open"); setTimeout(() => fab.input.focus(), 0); };
  const close = (focusBtn = true) => { panel.hidden = true; btn.setAttribute("aria-expanded", "false"); document.body.classList.remove("ask-open"); if (focusBtn) btn.focus(); };
  btn.onclick = () => (panel.hidden ? open() : close());
  $("#ask-close").onclick = () => close();
  panel.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); close(); } });
  window.addEventListener("hashchange", () => { if (!panel.hidden && location.hash.startsWith("#/sor")) close(false); });
}

// ---------- #/sor sayfası ----------
let pageAsk = null;
export function enterAsk(query) {
  if (!pageAsk) {
    $("#ask-page").innerHTML = `<h1 id="ask-h1">Uyandır'a sor</h1><p class="sub">Kısa bir soru yaz; cevap kaynağıyla ve ilgili sayfanın bağlantısıyla gelir.</p><div class="card ask-card" id="ask-page-body"></div>`;
    pageAsk = mountAsk($("#ask-page-body"), { idPrefix: "asks" });
  }
  const q = query.get("q");
  if (q) pageAsk.ask(q);
}
