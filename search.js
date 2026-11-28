// Uyandır — Türkçe karakterden bağımsız cihaz araması (MIMARI_A §2.5). DOM'suz; Node ile test edilebilir.
const FOLD = { "ç": "c", "ğ": "g", "ı": "i", "ö": "o", "ş": "s", "ü": "u", "â": "a", "î": "i", "û": "u" };

export function normalizeTR(s) {
  return String(s || "")
    .toLocaleLowerCase("tr-TR")
    .replace(/̇/g, "")
    .replace(/[çğıöşüâîû]/g, (c) => FOLD[c])
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function buildIndex(catalog) {
  return catalog.map((c, order) => ({
    id: c.id, order,
    terms: [...new Set([c.name, ...c.terms].map(normalizeTR).filter(Boolean))],
  }));
}

function scoreTerm(q, qWords, term) {
  if (q === term) return 100;
  if (q.length >= 2 && term.startsWith(q)) return 80;
  const tWords = term.split(" ");
  if (qWords.every((w) => tWords.some((t) => t.startsWith(w)))) return 60;
  if (term.length >= 4 && (" " + q + " ").includes(" " + term) ) return 50;   // "eski telefonum" ⊃ "telefon"
  if (q.length >= 3 && term.includes(q)) return 40;
  return 0;
}

// Dönüş: [{id, score, term}] puana göre sıralı, en fazla `limit`
export function search(index, query, limit = 5) {
  const q = normalizeTR(query);
  if (!q) return [];
  const qWords = q.split(" ");
  const out = [];
  for (const rec of index) {
    let best = 0, bestTerm = null;
    for (const t of rec.terms) {
      const s = scoreTerm(q, qWords, t);
      if (s > best) { best = s; bestTerm = t; }
    }
    if (best > 0) out.push({ id: rec.id, score: best, term: bestTerm, order: rec.order });
  }
  out.sort((a, b) => b.score - a.score || a.order - b.order);
  return out.slice(0, limit);
}
