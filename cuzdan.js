// Uyandır — teslim anı (kutlama + tahmini etki + puan) ve İyilik Cüzdanı sayfası (#/cuzdan). D-017.
import { $, icon, esc, ext, toast, REDUCED } from "./core.js";
import { BY_ID, PATHS, POINTS, SOURCES, impactFor, IMPACT_META } from "./data.js";
import * as W from "./wallet.js";
import { modelById } from "./watsonx.js";
import { modelImpact, modelTotalNote, totalUpperBound } from "./modelmatch.js";
import { modelSourceLine } from "./watsonx.js";

const unit = () => IMPACT_META.unit.replace("CO2", "CO₂");
const pathName = (path, d) => (path === "reuse" && d && !d.hasData ? PATHS.reuse.titleNoData : PATHS[path].title);

// ---------- Plan: "Teslim ettim / verdim" ----------
export function markDelivered(it, path) {
  if (it.delivered) undoDelivered(it);     // yol değiştiyse eski bekleyen kayıt silinir
  const r = W.addEntry(W.load(), { type: it.type, path });
  W.save(r.w);
  it.delivered = { path, walletId: r.entry && r.entry.id };
}
export function undoDelivered(it) {
  if (it.delivered && it.delivered.walletId) W.save(W.removePending(W.load(), it.delivered.walletId));
  it.delivered = null;
}
function entryStatus(id) { const e = W.load().entries.find((x) => x.id === id); return e ? e.status : null; }

export function impactBox(it, d, just) {
  const path = it.delivered.path, im = impactFor(it.type, path);
  const mim = it.model && it.model.entryId ? modelImpact(modelById(it.model.entryId), path) : null;
  const st = entryStatus(it.delivered.walletId);
  const burst = just && !REDUCED ? `<svg class="burst" viewBox="0 0 120 60" aria-hidden="true">${[...Array(9)].map((_, i) => {
    const a = Math.PI * (0.08 + i * 0.105), x2 = 60 + Math.cos(a) * 54, y2 = 58 - Math.sin(a) * 54;
    return `<line x1="${60 + Math.cos(a) * 22}" y1="${58 - Math.sin(a) * 22}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" style="--d:${i * 40}ms"/>`;
  }).join("")}<path d="M38 58a22 22 0 0 1 44 0"/></svg>` : "";
  const srcLinks = (ids) => ids.filter((s) => SOURCES[s]).map((s) => ext(SOURCES[s].url, esc(SOURCES[s].short))).join(" · ");
  const body = mim
    ? `${mim.footprint ? `<p class="im-line">${esc(mim.footprint)}</p>` : ""}
       <p class="im-line">Yeniden kullanımla tahmini kaçınılan:</p>
       <p class="im-val"><span class="im-tag">Tahmini</span><b>${mim.range[0]}–${mim.range[1]} ${unit()}</b><span class="datatag">${icon("i-info")}Model: ${esc(it.model.label)} · ${it.model.ai && !it.model.corrected ? "AI tahmini; doğrula" : "sen seçtin"}</span></p>
       <p class="im-note">${esc(mim.avoidedNote)}. Kesin değer değildir.</p>
       ${modelSourceLine(modelById(it.model.entryId))}`
    : im.kind === "numeric"
    ? `<p class="im-val"><span class="im-tag">Tahmini</span><b>${im.range[0]}–${im.range[1]} ${unit()}</b><span class="datatag">${icon("i-info")}İkame varsayımı: %${IMPACT_META.substitution[0] * 100}–${IMPACT_META.substitution[1] * 100}</span></p>
       <p class="im-note">${esc(im.note)}</p>
       <p class="a-src">Kaynak: üretici çevre raporları · ${im.src.map((s) => ext(SOURCES[s].url, esc(SOURCES[s].short))).join(" · ")}</p>`
    : `<p class="im-note">${esc(im.text)}</p><p class="a-src">Nitel ifade; bu cihaz ve yol için sayısal tahmin vermiyoruz.</p>`;
  const m = !mim && it.model && it.model.entryId ? modelById(it.model.entryId) : null;
  const tot = modelTotalNote(m, path), max = path === "reuse" ? totalUpperBound(m) : null;
  // Model toplamı biliniyorsa genel tür aralığı GÖSTERİLMEZ (aralık modelin toplamını aşabilir).
  const shown = max != null
    ? `<p class="im-val"><span class="im-tag">Tahmini</span><b>en fazla ${max} ${unit()}</b><span class="datatag">${icon("i-info")}Model: ${esc(it.model.label)}</span></p>
       <p class="im-note">${esc(tot)} Kesin değer değildir.</p>
       ${modelSourceLine(m)}`
    : `${tot ? `<p class="im-line">${esc(tot)}</p>` : ""}${body}`;
  const pickHint = !(it.model && it.model.entryId) && path === "reuse" && ["phone", "tablet", "laptop"].includes(it.type)
    ? `<p class="im-line im-pick">${icon("i-info")}<b>Model seçili değil:</b> aşağıdaki sayı genel ${esc(d.name.toLocaleLowerCase("tr-TR"))} aralığıdır. Kendi modelin için yukarıdaki “Modelini seç” listesini kullan.</p>` : "";
  return `<div class="deliver ${just ? "just" : ""}">
    ${burst}
    <p class="dl-h" tabindex="-1">${icon("i-check")}${esc(d.name)} çekmeceden çıktı. Teşekkürler!</p>
    <div class="impact"><p class="im-h">Tahmini çevresel yarar</p>${pickHint}${shown}</div>
    <p class="dl-pts">${st === "confirmed" ? `<b>+${POINTS[path]} puan</b> · onaylandı` : st === "pending" ? `<b>+${POINTS[path]} puan</b> · beklemede (teslim noktasında QR ile onaylanır)` : "Puan kaydı yok"}
      · <a href="#/cuzdan">İyilik Cüzdanı</a>${st !== "confirmed" ? ` · <button type="button" class="linkbtn" data-undo="${it.uid}">Geri al</button>` : ""}</p>
  </div>`;
}
export const deliverButton = (it) =>
  `<div class="pr-done"><button type="button" class="btn secondary sm" data-done="${it.uid}">${icon("i-check")}Teslim ettim / verdim</button></div>`;

// ---------- İyilik Cüzdanı ----------
const ST = { pending: "Beklemede", confirmed: "Onaylandı" };
export function enterWallet() { renderWallet(); }
function renderWallet() {
  const w = W.load(), t = W.totals(w);
  const rows = [...w.entries].reverse();
  $("#wallet-page").innerHTML = `
    <div class="w-head"><h1 id="wallet-h1">İyilik Cüzdanı</h1><span class="datatag">${icon("i-info")}Demo hesabı</span></div>
    <p class="sub">Bir cihazı verdiğinde, onarttığında ya da doğru yere bıraktığında puan biriktir. Puanlar yalnızca bu tarayıcıda saklanır.</p>
    ${W.storageOK ? "" : `<p class="note">${icon("i-info")}<span>Tarayıcın kayıt yapmaya izin vermiyor; puanlar sayfa yenilenince kaybolur.</span></p>`}
    <div class="w-stats">
      <div class="card w-stat"><span class="ws-l">Beklemede</span><span class="ws-v">${t.pending}</span></div>
      <div class="card w-stat"><span class="ws-l">Onaylandı</span><span class="ws-v">${t.confirmed}</span></div>
      <div class="card w-stat hi"><span class="ws-l">Kullanılabilir</span><span class="ws-v">${t.available}</span></div>
    </div>
    <section class="card"><h2>Hareketler</h2>
      ${rows.length ? `<ul class="w-list">${rows.map((e) => { const d = BY_ID[e.type];
        return `<li><span class="wl-dev">${icon(d ? d.icon : "i-box")}${esc(d ? d.name : e.type)}<small>${esc(pathName(e.path, d))}</small></span>
          <span class="wl-pts">+${e.pts}</span><span class="wl-st ${e.status}">${ST[e.status]}</span>
          ${e.status === "pending" ? `<button type="button" class="btn secondary sm" data-qr="${e.id}">${icon("i-scan")}QR'ı okut (demo)</button>` : ""}</li>`; }).join("")}</ul>
        <p class="fine"><b>Simülasyon:</b> gerçek bir QR okunmaz. Gerçek üründe puan, teslim noktasındaki görevli QR'ı okuttuğunda onaylanır.</p>`
      : `<p>Henüz puan yok. Planındaki bir cihazı “Teslim ettim / verdim” diye işaretle.</p><p><a class="btn secondary sm" href="#/plan">Planım${icon("i-arrow-right")}</a></p>`}
    </section>
    <section class="card"><div class="w-head"><h2>${icon("i-heart")}Puanını kullan: Bağış fonu</h2><span class="datatag">${icon("i-info")}Örnek / konsept</span></div>
      <p>Onaylı puanını, ihtiyacı olan bir öğrencinin cihaz yenileme fonuna aktar.</p>
      <p class="fine">Gerçek bir fon yoktur; puan paraya dönüşmez ve hiçbir yere gönderilmez. Bu bölüm ürün fikrini gösterir.</p>
      <p class="w-act"><button type="button" class="btn primary" id="btn-donate" ${t.available ? "" : "disabled"}>${t.available ? `${t.available} puanı fona aktar` : "Aktarılacak onaylı puan yok"}</button>
        ${t.donated ? `<span class="w-don">Toplam aktarılan: <b>${t.donated}</b> puan (örnek)</span>` : ""}</p>
    </section>
    <section class="card"><h2>Puan kuralları</h2>
      <table class="w-rules"><tbody>${["reuse", "repair", "recycle"].map((p) => `<tr><td>${PATHS[p].title}</td><td>${POINTS[p]} puan</td></tr>`).join("")}</tbody></table>
      <p class="fine">Bunlar Uyandır'ın sabit ürün kurallarıdır; çevresel etkinin ölçüsü değildir. Önce yeniden kullanımı ödüllendirir.</p>
    </section>
    <p><button type="button" class="linkbtn" id="btn-wreset">Demo verisini sıfırla</button></p>`;
  const page = $("#wallet-page");
  page.querySelectorAll("[data-qr]").forEach((b) => (b.onclick = () => { W.save(W.confirmEntry(W.load(), b.dataset.qr)); toast("QR okundu (simülasyon). Puan onaylandı."); renderWallet(); $("#wallet-h1").focus(); }));
  $("#btn-donate").onclick = () => { const r = W.donate(W.load()); W.save(r.w); toast(`${r.moved} puan örnek bağış fonuna aktarıldı.`, "i-heart"); renderWallet(); $("#wallet-h1").focus(); };
  $("#btn-wreset").onclick = () => { W.reset(); toast("Demo cüzdanı sıfırlandı.", "i-info"); renderWallet(); $("#wallet-h1").focus(); };
}
