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
  const words = normalizeTR(query).split(" ").filter((w) => w && !STOP.has(w));
  if (!words.length) return null;
  let top = null;
  for (const it of index) {
    if (it._need.length && !it._need.some((ph) => ph.every((kw) => words.some((qw) => wordScore(qw, kw, 1) > 0)))) continue;
    const best = words.map(() => 0);
    let strong = false;
    for (const [ph, w] of it._k) if (applyPhrase(words, ph, w, best) && w > 1) strong = true;
    if (!strong) continue;                           // yalnızca bağlam sözcüğüyle cevap verilmez
    const score = best.reduce((a, b) => a + b, 0);
    if (score >= QA_THRESHOLD && (!top || score > top.score + 1e-9)) top = { item: it, score };
  }
  return top;
}
