// Uyandır — watsonx istemcisi (D-018). Tarayıcı watsonx'e DOĞRUDAN gitmez: yalnızca yerel proxy.py (127.0.0.1:8787).
// Proxy yoksa / kapalıysa "çevrim dışı mod": mevcut yerel yollar (MobileCLIP, kural tabanlı QA) aynen çalışır.
// Fotoğraf YALNIZCA kullanıcı "Modelini tanı (watsonx)" düğmesine bastığında, ortadan kırpılmış kare olarak gönderilir.
import { $, icon, esc, ext, params } from "./core.js";
import { BY_ID } from "./data.js";
import { buildModelIndex, matchModel, modelImpact, modelTotalNote } from "./modelmatch.js";

export const PROXY = params.get("proxy") || "http://127.0.0.1:8787";
export const wx = { mode: "checking", chat: null, vision: null };      // checking | live | mock | off
const subs = new Set();
export function onWx(fn) { subs.add(fn); fn(wx); }
export const wxOnline = () => wx.mode === "live" || wx.mode === "mock";

// ---------- MODEL_DB: dosya yoksa boş dizi; varsa otomatik kullanılır ----------
export let MODEL_INDEX = [];
export const dbReady = import("./models_db.js")
  .then((m) => { MODEL_INDEX = buildModelIndex(m.MODEL_DB || []); })
  .catch(() => { MODEL_INDEX = []; });
export const modelById = (id) => MODEL_INDEX.find((m) => m.id === id) || null;

async function call(path, body, ms) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(PROXY + path, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: ctl.signal } : { signal: ctl.signal });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || "HTTP " + r.status);
    return j;
  } finally { clearTimeout(t); }
}

let ready = null;
export const wxReady = () => ready || checkStatus();
export function checkStatus() { return (ready = doCheck()); }
async function doCheck() {
  const before = JSON.stringify(wx);
  try {
    const j = await call("/api/status", null, 1500);
    Object.assign(wx, { mode: j.mode, chat: j.chat_model, vision: j.vision_model });
    if (wxOnline() && !(wx.chat && wx.vision)) {
      try { const m = await call("/api/models", null, 15000); Object.assign(wx, { chat: m.chat, vision: m.vision }); } catch {}
    }
  } catch { wx.mode = "off"; }
  if (JSON.stringify(wx) !== before) subs.forEach((fn) => fn(wx));     // yalnızca değişince (plan satırları boşuna yeniden çizilmesin)
  return wx;
}

export const wxLabel = () => wx.mode === "live" ? "watsonx bağlı" : wx.mode === "mock" ? "watsonx MOCK (sahte yanıt)" : wx.mode === "checking" ? "watsonx kontrol ediliyor" : "Çevrim dışı mod";

export function initWxPill() {
  const el = $("#wx-pill");
  onWx(() => {
    if (!el) return;
    el.dataset.mode = wx.mode;
    el.innerHTML = `<span class="dot" aria-hidden="true"></span>${esc(wxLabel())}`;
    el.title = wxOnline() ? `Yerel proxy üzerinden IBM watsonx.ai · sohbet: ${wx.chat || "?"} · görsel: ${wx.vision || "?"}` : "watsonx proxy'si çalışmıyor; tüm özellikler yerel çalışır";
  });
  checkStatus();
  // Proxy sonradan açılır/kapanırsa gösterge güncellensin: odaklanınca ve 30 sn'de bir yeniden kontrol
  window.addEventListener("focus", () => checkStatus());
  setInterval(() => { if (!document.hidden) checkStatus(); }, 30000);
}

// ---------- Görsel: ortadan kare kırp → proxy ----------
export function cropSquare(src, size = 512) {
  const w = src.videoWidth || src.naturalWidth || src.width, h = src.videoHeight || src.naturalHeight || src.height;
  if (!w || !h) return null;
  const s = Math.min(w, h), c = document.createElement("canvas");
  c.width = c.height = size;
  c.getContext("2d").drawImage(src, (w - s) / 2, (h - s) / 2, s, s, 0, 0, size, size);
  return c.toDataURL("image/jpeg", 0.85);
}
export async function identifyModel(src) {
  const image = cropSquare(src);
  if (!image) throw new Error("görüntü yok");
  return call("/api/vision", { image }, 60000);
}
export async function ragChat(question, context) { return call("/api/chat", { question, context }, 60000); }

// ---------- Ortak sonuç bileşeni (Tara + Planım) ----------
// res: proxy /api/vision yanıtı. typeHint: plan satırında cihaz türü (liste o türe süzülür).
// onApply({ entryId, label, ai, corrected }, type) — scan'de listeye ekler, plan'da satıra yazar.
export const SEND_NOTE = "Düğmeye basıp onaylarsan görüntünün ortasından kırpılan bir kare, yerel proxy üzerinden IBM watsonx.ai'ye gönderilir. Onaylamazsan hiçbir görüntü gönderilmez.";
const pct = (c) => (c == null ? "?" : "%" + Math.round(c * 100));

// Her model değerinin yanında doğrulanabilir kaynak: rapor bağlantısı + sayfa + kayıt kimliği.
export function modelSourceLine(entry) {
  if (!entry || !entry.url) return "";
  const brand = entry.brand ? `${entry.brand} ` : "";
  return `<p class="a-src wx-source">Kaynağı kendin kontrol et: ${ext(entry.url, esc(`${brand}resmî çevre raporu (PDF)`))}${entry.page ? ` · sayfa ${esc(String(entry.page).replace(/^s\./, ""))}` : ""} · “${esc(entry.model || entry.name)}” satırı${entry.src && entry.src[0] ? ` · kayıt ${esc(entry.src[0])}` : ""}</p>`;
}
export function modelInfoLine(entry, path = "reuse") {
  const im = entry && modelImpact(entry, path);
  const tot = modelTotalNote(entry, path);
  const lines = im ? [im.footprint, im.avoided].filter(Boolean) : tot ? [tot] : [];
  if (!lines.length) return "";
  return `<div class="wx-imp">${lines.map((l) => `<p>${icon("i-info")}<span>${esc(l)}</span></p>`).join("")}${modelSourceLine(entry)}</div>`;
}

// Gönderim öncesi açık onay. Dönüş: Promise<boolean>
export const CONFIRM_TEXT = "Fotoğraf model tahmini için IBM watsonx'e gönderilecek. Devam?";
export function confirmSend(box) {
  return new Promise((resolve) => {
    box.innerHTML = `<div class="wx-confirm" role="alertdialog" aria-labelledby="${box.id}-cf"><p id="${box.id}-cf"><b>${esc(CONFIRM_TEXT)}</b></p>
      <p class="fine">Görüntünün ortasından kırpılan tek bir kare, bilgisayarındaki yerel proxy üzerinden gönderilir. Vazgeçersen hiçbir şey gönderilmez.</p>
      <div class="alts"><button type="button" class="btn primary sm" data-yes>Gönder</button><button type="button" class="btn secondary sm" data-no>Vazgeç</button></div></div>`;
    const done = (v) => { if (!v) box.innerHTML = ""; resolve(v); };
    box.querySelector("[data-yes]").onclick = () => done(true);
    box.querySelector("[data-no]").onclick = () => done(false);
    box.querySelector("[data-yes]").focus();
  });
}

export function renderModelResult(box, res, { typeHint = null, onApply } = {}) {
  const guess = [res.brand, res.model].filter(Boolean).join(" ") || "Bilinmeyen model";
  let entry = matchModel(MODEL_INDEX, res);
  const typed = MODEL_INDEX.filter((m) => !typeHint || !m.type || m.type === typeHint);
  const sameBrand = res.brand ? typed.filter((m) => m.brand.toLowerCase() === res.brand.toLowerCase()) : [];
  const list = [...(sameBrand.length ? sameBrand : typed)].sort((a, b) => a.name.localeCompare(b.name, "tr", { numeric: true }));               // marka okunduysa liste o markaya süzülür
  const draw = (corrected) => {
    const type = (entry && entry.type && BY_ID[entry.type] ? entry.type : typeHint) || null;
    const dname = type ? BY_ID[type].name : null;
    box.innerHTML = `<div class="wx-res">
      <p class="wx-warn">${icon("i-info")}<b>AI tahmini; doğrula.</b> ${res.mock ? "<span class='wx-mock'>MOCK yanıt (gerçek watsonx değil)</span>" : ""}</p>
      <p class="wx-guess"><b>${esc(guess)}</b>${res.year_guess ? ` · tahmini yıl ${esc(res.year_guess)}` : ""} · güven ${pct(res.confidence)}</p>
      ${res.condition_notes ? `<p class="wx-cond">${esc(res.condition_notes)}</p>` : ""}
      ${entry ? `<p class="wx-db">Veritabanında: <b>${esc(entry.name)}</b>${corrected ? " (sen seçtin)" : ""}</p>${modelInfoLine(entry) || `<p class="wx-db">Bu model için üretim değeri okunamadı; cihaz türünün genel aralığı kullanılır.</p>`}`
              : `<p class="wx-db">${res.model ? "Bu model veri setimizde yok." : res.brand ? "Marka okundu; model fotoğraftan ayırt edilemedi." : "Fotoğraftan marka ya da model ayırt edilemedi."} <b>Aşağıdaki listeden modelini seç.</b> Seçmezsen cihaz türünün genel aralığı kullanılır.</p>`}
      <div class="alts">
        ${dname ? `<button type="button" class="btn secondary sm" data-apply>${icon("i-check")}${typeHint ? (entry ? "Bu modeli kullan" : "Genel aralıkla devam et") : `Listeye ekle: ${esc(dname)}`}</button>` : ""}
        ${!dname ? Object.keys(BY_ID).filter((t) => ["phone", "tablet", "laptop", "desktop", "tv", "headphones"].includes(t)).map((t) => `<button type="button" class="chip" data-type="${t}">${icon("i-plus")}${esc(BY_ID[t].name)}</button>`).join("") : ""}
      </div>
      <details class="wx-fix"${entry ? "" : " open"}><summary>${entry ? "Model bu değil" : "Modeli listeden sen seç"}</summary>
        <label class="sr" for="wx-sel-${box.id}">Doğru modeli seç</label>
        <select id="wx-sel-${box.id}"><option value="">Listede yok (tür aralığını kullan)</option>
          ${list.map((m) => `<option value="${esc(m.id)}" ${entry && entry.id === m.id ? "selected" : ""}>${esc(m.name)}</option>`).join("")}</select>
      </details>
      <p class="why">${esc(res.model_id || "")} · watsonx</p></div>`;
    const info = () => ({ entryId: entry ? entry.id : null, label: entry ? entry.name : guess, ai: { guess, confidence: res.confidence }, corrected: !!corrected });
    box.querySelector("[data-apply]")?.addEventListener("click", () => onApply && onApply(info(), type));
    box.querySelectorAll("[data-type]").forEach((b) => b.addEventListener("click", () => onApply && onApply(info(), b.dataset.type)));
    const sel = box.querySelector("select");
    sel.addEventListener("change", () => { entry = sel.value ? MODEL_INDEX.find((m) => m.id === sel.value) : null;
      if (typeHint && entry && onApply) { onApply({ ...info(), entryId: entry.id, label: entry.name, corrected: true }, entry.type); return; }   // plan satırı: seçim hemen işlenir
      draw(true); box.querySelector("details").open = true; });
  };
  draw(false);
}
