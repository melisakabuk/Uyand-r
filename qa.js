// Uyandır — kaynaklı soru-cevap eşleştirici (D-017). Üretken yapay zekâ DEĞİL: soru, data.js QA listesindeki
// niyetlerle sözcük eşleştirmesiyle karşılaştırılır. Eşleşme yoksa null döner ("bunu bilmiyorum").
// DOM'suz; Node ile test edilir (tests/logic_test.mjs). Normalizasyon search.js'den.
import { normalizeTR } from "./search.js";

const STOP = new Set(["ne", "mi", "mu", "bir", "ve", "ile", "ben", "benim", "bu", "su", "o", "icin", "da", "de", "ki", "ya",
  "nasil", "acaba", "lutfen", "ama", "en", "cok", "var", "mi", "miyim", "misin", "musun", "midir", "yapayim", "yapmaliyim", "yapabilirim"]);
export const QA_THRESHOLD = 1.5;

// kWord (anahtar sözcük) soru sözcüğünün başında mı? Kısa anahtarlar (<3) tam eşleşmeli.
function wordScore(qw, kw, weight) {
  if (kw.length < 3 ? qw !== kw : !qw.startsWith(kw)) return 0;
  return weight * (0.5 + 0.5 * Math.min(1, kw.length / qw.length));
}

export function buildQA(qa) {
  return qa.map((x, order) => ({
    ...x, order,
    _k: [...(x.keys || []).map((p) => [normalizeTR(p).split(" "), p.endsWith("~") ? 1.5 : 2]), ...(x.also || []).map((p) => [normalizeTR(p).split(" "), 1])],
    _need: (x.need || []).map((p) => normalizeTR(p).split(" ")),
  }));
}

// Bir ifadenin tüm sözcükleri soruda varsa, her soru sözcüğü için en iyi puanı günceller
function applyPhrase(words, phrase, weight, best) {
  const hits = [];
  for (const kw of phrase) {
    let bi = -1, bs = 0;
    words.forEach((qw, i) => { const s = wordScore(qw, kw, weight); if (s > bs) { bs = s; bi = i; } });
    if (bi < 0) return false;
    hits.push([bi, bs]);
  }
  hits.forEach(([i, s]) => { if (s > best[i]) best[i] = s; });
  return true;
}

// Dönüş: { item, score } ya da null. Sıralama: puan, sonra liste sırası.
export function answerQA(index, query) {
  return rankQA(index, query, 1)[0] || null;
}
// RAG bağlamı (D-018): eşiği geçen en iyi k kayıt, puana göre azalan (eşitlikte liste sırası).
// loose: yalnızca Granite bağlamı için; zayıf eşleşmeler de girer, ilgisizse Granite "bilmiyorum" der.
export function rankQA(index, query, k = 5, loose = false) {
  const words = normalizeTR(query).split(" ").filter((w) => w && !STOP.has(w));
  if (!words.length) return [];
  const out = [];
  for (const it of index) {
    if (it._need.length && !it._need.some((ph) => ph.every((kw) => words.some((qw) => wordScore(qw, kw, 1) > 0)))) continue;
    const best = words.map(() => 0);
    let strong = false;
    for (const [ph, w] of it._k) if (applyPhrase(words, ph, w, best) && w > 1) strong = true;
    if (!strong && !loose) continue;                           // yalnızca bağlam sözcüğüyle cevap verilmez
    const score = best.reduce((a, b) => a + b, 0);
    if (loose ? score > 0 : score >= QA_THRESHOLD) out.push({ item: it, score });
  }
  return out.sort((a, b) => (Math.abs(b.score - a.score) > 1e-9 ? b.score - a.score : a.item.order - b.item.order)).slice(0, k);
}

// RAG bağlamı: QA kayıtları (soru + kaynaklı cevap + kaynak kimlikleri) ve sorudaki modeller (MODEL_DB).
// Yalnızca bu kayıtlar Granite'e gider; Granite yalnızca bunlardan cevap verir (proxy.py SYSTEM_RAG).
export function buildRagContext(ranked, models = [], max = 5) {
  const ctx = ranked.slice(0, max).map(({ item }) => ({
    id: "QA:" + item.id, text: `Soru: ${item.q}\nCevap: ${item.a}`, sources: [...(item.sources || [])],
  }));
  for (const m of models.slice(0, Math.max(1, max - ctx.length))) {      // soruda model geçiyorsa en az biri girer
    ctx.push({ id: "MODEL:" + m.id, text: `${m.name}${m.type ? ` (${m.type})` : ""}: üretim ayak izi ${m.kg != null ? m.kg + " kg CO2e" : "bilinmiyor"}${m.srcLabel ? ` (${m.srcLabel})` : ""}.`, sources: [...(m.src || [])] });
  }
  return ctx;
}

// Granite yanıtındaki [S-xxx] kimlikleri: yalnızca bağlamda verilen ve bilinen kaynaklar. Hiçbiri yoksa ya da cevap
// "bilmiyorum" ise boş dizi → arayüz "Kaynak belirtilmedi" yazar (BK v5 K-03; bağlamın kaynakları yerine konmaz).
// Model bağlam kayıt adını ([QA:satici], [MODEL:...]) yazarsa yalnız O kaydın kaynakları sayılır.
export function citedSources(answer, allowed, known, ctx = []) {
  if (/bilmiyorum/i.test(String(answer))) return [];
  const ok = (id) => allowed.includes(id) && (!known || known[id]);
  const byRecord = ctx.filter((c) => String(answer).includes(`[${c.id}]`)).flatMap((c) => c.sources);
  return [...new Set([...(String(answer).match(/S-\d{3}/g) || []), ...byRecord])].filter(ok);
}
