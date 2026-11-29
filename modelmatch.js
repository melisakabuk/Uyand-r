// Uyandır — watsonx model tahmini ↔ MODEL_DB eşleştirme ve model bazlı etki (D-018). DOM'suz; Node ile test edilir.
// MODEL_DB (models_db.js) Karbon ve İklim Uzmanı'nındır; şeması bu modülün yazıldığı anda bilinmiyordu. Bu yüzden
// alan adları hoşgörülü okunur (entryInfo). Eşleşme bilerek tutucudur: yalnızca tam (normalize) alias eşitliği.
// "iPhone 11 Pro" tahmini, DB'de yalnızca "iPhone 11" varsa EŞLEŞMEZ; kullanıcı "Model bu değil" ile seçer.
import { normalizeTR } from "./search.js";
import { IMPACT_META, SOURCES } from "./data.js";

const norm = (s) => normalizeTR(String(s ?? "").replace(/\+/g, " plus ")).replace(/[^a-z0-9]+/g, " ").trim();   // "S23+" ≠ "S23" (BK v5 K-01)
const compact = (s) => norm(s).replace(/ /g, "");
const first = (...v) => v.find((x) => x !== undefined && x !== null && x !== "");
const num = (v) => (typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v.replace(",", ".")) : NaN);

export function entryInfo(e) {
  const name = first(e.name, e.label, [e.brand, e.model].filter(Boolean).join(" ")) || String(e.id);
  const kg = num(first(e.production_kg, e.prod_kg, e.manufacturing_kg, e.production_kgco2e, e.kg_co2e_production,
    e.production && e.production.kg, e.kg));
  const range = Array.isArray(e.reuse) && e.reuse.length === 2 ? e.reuse.map(Number) : null;
  const src = [].concat(first(e.src, e.sources, e.source_ids, e.source_id) || []);
  return {
    id: String(first(e.id, name)), name, brand: e.brand || "", model: e.model || "", year: first(e.year, e.release_year) || null,
    type: first(e.type, e.device_type, e.category) || null,
    kg: Number.isFinite(kg) ? kg : null, range, total: Number.isFinite(num(e.total_kgco2e)) ? num(e.total_kgco2e) : null,
    calc: e.total_kgco2e != null && e.production_share != null,                       // toplam × üretim payı
    inferred: /çıkarım/i.test(String(e.read_level || "")),
    srcLabel: first(e.source_label, e.src_label, e.source_name, e.sourceLabel, src[0] && SOURCES[src[0]] && SOURCES[src[0]].short,
      e.brand && `${e.brand} ürün çevre raporu${src[0] ? `, ${src[0]}` : ""}`) || null, src,
    url: first(e.source_url, e.url) || null,
    page: e.page || null,
    aliases: [].concat(e.aliases || []),
  };
}

// db: MODEL_DB dizisi → arama dizini
export function buildModelIndex(db) {
  return (db || []).map((e) => {
    const inf = entryInfo(e);
    const keys = new Set([inf.name, inf.model, [inf.brand, inf.model].join(" "), ...inf.aliases].filter(Boolean).map(compact).filter((k) => k.length >= 3));
    return { ...inf, _keys: keys };
  });
}

// guess: { brand, model } (watsonx çıktısı). Dönüş: dizin kaydı ya da null.
export function matchModel(index, guess) {
  if (!guess || !guess.model) return null;
  const b = compact(guess.brand), m = compact(guess.model);
  const qs = new Set([m, b + m, m.startsWith(b) ? m : null].filter((x) => x && x.length >= 3));
  if (b && m.startsWith(b)) qs.add(m.slice(b.length));
  for (const q of [...qs]) {                       // seri önekleri ve "5G" eki: "Galaxy A54" → a54 / galaxya545g, "ThinkPad E14 Gen 4" → e14gen4
    const bare = q.replace(/^(galaxy|thinkpad|ideapad|pixel(?=\d))/, "");
    if (bare.length >= 3) qs.add(bare);
    qs.add(q + "5g"); if (bare.length >= 3) qs.add(bare + "5g");
  }
  for (const it of index) for (const q of qs) if (it._keys.has(q)) return it;
  return null;
}

// Metinde (soru) geçen modeller — RAG bağlamı için. Sözcük sınırında, en uzun alias.
// En uzun eşleşme önce; daha uzun bir eşleşmenin içinde kalan kısa eşleşme atılır ("iPhone 14 Pro Max" → yalnız Pro Max, BK v5 K-02).
export function modelsInText(index, text, max = 2) {
  const t = ` ${norm(text)} `, hits = [];
  for (const it of index) {
    let best = "";
    for (const a of [it.name, it.model, ...it.aliases]) { const n = norm(a); if (compact(a).length >= 4 && n.length > best.length && t.includes(` ${n} `)) best = n; }
    if (best) hits.push({ it, best });
  }
  hits.sort((x, y) => y.best.length - x.best.length);
  const out = [], spans = [];
  for (const h of hits) {
    if (spans.some((s) => ` ${s} `.includes(` ${h.best} `))) continue;
    out.push(h.it); spans.push(h.best);
    if (out.length >= max) break;
  }
  return out;
}

const fmt = (x) => (Math.round(x * 10) / 10).toLocaleString("tr-TR");
const U = () => IMPACT_META.unit.replace("CO2", "CO₂");
// Üretim payı okunamayan modellerde raporun TOPLAM yaşam döngüsü değeri gösterilir (kaçınılan hesabında KULLANILMAZ).
export function modelTotalNote(it, path) {
  if (!it || it.kg != null || it.total == null) return null;
  const v = (Math.round(it.total * 100) / 100).toLocaleString("tr-TR");
  const base = `Bu modelin toplam yaşam döngüsü ayak izi: ${v} ${U()} (${it.srcLabel || "üretici raporu"}). Raporda üretim payı okunamadı.`;
  if (path !== "reuse") return base;
  const hi = IMPACT_META.substitution[1], max = totalUpperBound(it);
  return `${base} Üretim emisyonu toplamı aşamayacağı için yeniden kullanımla tahmini kaçınılan en fazla ${max} ${U()} (ikame en çok %${Math.round(hi * 100)} varsayımı; alt sınır bilinmiyor).`;
}
// Üst sınır: toplam × en yüksek ikame varsayımı, yukarı yuvarlanır.
export const totalUpperBound = (it) => (it && it.kg == null && it.total != null ? Math.ceil(it.total * IMPACT_META.substitution[1]) : null);
// Model bazlı etki: yalnızca ver/sat (reuse) yolunda (onarım nitel kalır, BK v4 K-01).
// İki değer AYRI verilir (yeşil aklamayı önlemek için): (1) modelin üretim ayak izi (üretici beyanı),
// (2) yeniden kullanımla tahmini kaçınılan = benzer yeni bir cihazın üretimi × ikame %30–60 (VARSAYIM).
// Kaçınılan değer tanınan modelin üretim değeri esas alınarak hesaplanır; bu açıkça yazılır.
export function modelImpact(it, path) {
  if (!it || path !== "reuse") return null;
  let range = it.range, derived = false;
  if (!range && it.kg != null) { range = IMPACT_META.substitution.map((s) => Math.round(it.kg * s)); derived = true; }
  if (!range) return null;
  const sub = IMPACT_META.substitution.map((s) => Math.round(s * 100));
  const how = it.calc ? "üretici raporundan hesaplandı (toplam × üretim payı)" : "üretici raporundan";          // BK v5 K-04
  const footprint = it.kg != null ? `Bu modelin üretim ayak izi: ${fmt(it.kg)} ${U()} (${how}${it.srcLabel ? `; ${it.srcLabel}` : ""}${it.inferred ? "; çıkarım" : ""})` : null;
  const avoidedNote = `benzer yeni bir cihazın üretimi yerine; yeni cihaz alımının kısmen önlendiği varsayımı %${sub[0]}–${sub[1]}${derived ? `; ${it.name} üretim değeri esas alındı` : ""}`;
  const avoided = `Yeniden kullanımla tahmini kaçınılan: ${range[0]}–${range[1]} ${U()} (${avoidedNote})`;
  return { range, kg: it.kg, inferred: it.inferred, footprint, avoided, avoidedNote, src: it.src, url: it.url, srcLabel: it.srcLabel };
}
