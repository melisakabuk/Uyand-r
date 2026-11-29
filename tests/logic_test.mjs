// Uyandır — arama ve karar motoru testleri. Çalıştır: node tests/logic_test.mjs
import { CATALOG, BY_ID, COCO_MAP } from "../data.js";
import { buildIndex, search, normalizeTR } from "../search.js";
import { decide } from "../decide.js";

let fail = 0, pass = 0;
const ok = (cond, msg) => { if (cond) pass++; else { fail++; console.log("HATA:", msg); } };

// --- Arama (MIMARI_A §2.5 test listesi + kabul kriteri 2) ---
const idx = buildIndex(CATALOG);
const cases = [
  ["telefon", "phone"], ["cep", "phone"], ["laptop", "laptop"], ["dizüstü", "laptop"], ["dizustu", "laptop"],
  ["şarj", "charger"], ["sarj", "charger"], ["ŞARJ", "charger"], ["adaptör", "charger"], ["kablo", "cable"],
  ["şarj kablosu", "cable"], ["tablet", "tablet"], ["IPHONE", "phone"], ["eski telefonum", "phone"],
  ["bilgisayar", "laptop"], ["pc", "desktop"], ["ipad", "tablet"], ["mouse", "mouse"], ["Kumanda", "remote"],
];
for (const [q, want] of cases) {
  const r = search(idx, q);
  ok(r[0] && r[0].id === want, `ara "${q}" → ${r[0] && r[0].id} (beklenen ${want})`);
}
ok(search(idx, "akıllı süpürge").length === 0, "akıllı süpürge eşleşmemeli");
ok(search(idx, "bilgisayar").map((r) => r.id).includes("desktop"), "bilgisayar masaüstünü de getirmeli");
ok(normalizeTR("İĞDIR Şarj") === "igdir sarj", "normalizeTR");
ok(Object.keys(COCO_MAP).length === 6, "COCO_MAP 6 sınıf");

// --- Karar (decide.js başındaki tablo) ---
const k = (type, works, wiped, choice) => decide({ type, answers: { works, wiped }, choice }, BY_ID[type]);
const kinds = (d) => d.steps.map((s) => s.kind).join(",");
const T = [
  [k("phone", "evet", "evet"), "reuse", "go"],
  [k("phone", "evet", "hayır"), "reuse", "wipe,go"],
  [k("phone", "evet", "bilmiyorum"), "reuse", "wipe,go"],
  [k("phone", "sorunlu", "hayır"), "repair", "go,wipe,go"],
  [k("phone", "hayır", null), "recycle", "cards,go,warn"],
  [k("charger", "evet", null), "reuse", "go"],
  [k("charger", "hayır", null), "recycle", "go,warn"],
  [k("tv", "hayır", null), "recycle", "cards,go,warn"],
  [k("remote", "hayır", null), "recycle", "go,warn"],
  [k("phone", "evet", "hayır", "recycle"), "recycle", "wipe,go,warn"],
];
T.forEach(([d, path, st], i) => {
  ok(d.status === "hazir" && d.path === path, `karar ${i}: yol ${d.path} (beklenen ${path})`);
  ok(kinds(d) === st, `karar ${i}: adımlar ${kinds(d)} (beklenen ${st})`);
});
ok(k("phone", null, null).status === "eksik" && k("phone", null, null).missing === 2, "telefon boş: 2 soru kaldı");
ok(k("phone", "evet", null).status === "eksik", "telefon evet + veri boş: eksik");
ok(k("charger", null, null).missing === 1, "şarj aleti: 1 soru");
ok(k("phone", "hayır", null).askWiped === false, "W2: açılmayan telefonda veri sorusu yok");
ok(k("charger", "sorunlu", null).path === "recycle", "onarılamaz cihazda sorunlu → geri dönüşüm (savunma)");
ok(k("phone", "evet", "evet").recommended === "reuse", "öneri reuse");
ok(!T.flatMap((t) => t[0].steps.map((s) => s.text)).join(" ").match(/\d/),"karar adımlarında rakam yok");

// --- Soru-cevap (D-017) ---
const { QA, SOURCES, IMPACT, impactFor, POINTS } = await import("../data.js");
const { buildQA, answerQA } = await import("../qa.js");
const W = await import("../wallet.js");
const qi = buildQA(QA);
ok(QA.length >= 25 && QA.length <= 40, `QA sayısı ${QA.length} (25–40)`);
ok(new Set(QA.map((x) => x.id)).size === QA.length, "QA kimlikleri tekil");
ok(QA.every((x) => x.sources.every((s) => SOURCES[s])), "QA kaynakları SOURCES'ta");
ok(QA.every((x) => x.sources.length || x.srcLabel), "kaynaksız cevap etiketli");
ok(QA.every((x) => !/undefined|NaN/.test(x.a)), "cevap metninde undefined yok");
const qcases = [
  ["Eski telefonumu nereye atarım?", "nereye"], ["çöpe atabilir miyim", "nereye"],
  ["iPhone verimi nasıl silerim", "silapple"], ["Android telefonu sıfırlama", "silandroid"],
  ["samsung galaxy verileri silmek", "silsamsung"], ["verimi nasıl silerim", "silgenel"],
  ["laptopu satmadan önce", "silpc"], ["telefonum bozuk açılmıyor", "acilmiyor"],
  ["ekranı kırık", "sorunlu"], ["powerbank nereye", "pil"], ["pilleri ne yapayım", "pil"],
  ["bağış yapmak istiyorum", "bagis"], ["tamirci nerede", "onarim"], ["yönetmelik ne diyor", "yonetmelik"],
  ["Uyandır verimi gönderiyor mu?", "gizlilik"], ["hurdacıya verebilir miyim", "kayitdisi"],
  ["ikinci el satmak", "sat"], ["satıcı eskisini geri alır mı", "satici"], ["belediye topluyor mu", "belediye"],
  ["telefonda altın var mı", "altin"], ["karbon etkisi", "etki"], ["puan nasıl kazanılır", "puan"],
  ["en yakın toplama noktası", "yakin"], ["SIM kartı ne yapayım", "kart"], ["merhaba", "selam"],
  ["televizyon", "tv"], ["sarj aleti", "aksesuar"], ["bu bir yapay zeka mı", "yapayzeka"],
];
for (const [q, want] of qcases) { const r = answerQA(qi, q); ok(r && r.item.id === want, `sor "${q}" → ${r && r.item.id} (beklenen ${want})`); }
for (const q of ["akıllı süpürge", "hava durumu nasıl", "bitcoin", "samsung", "", "eski"]) ok(answerQA(qi, q) === null, `sor "${q}" eşleşmemeli`);

ok(answerQA(qi, "Eski telefonumu mağazaya geri verebilir miyim?")?.item.id === "satici", "mağazaya geri verme → satici");
{ const { citedSources: cs } = await import("../qa.js"); const c = [{ id: "QA:satici", sources: ["S-044"] }, { id: "QA:x", sources: ["S-040"] }];
  ok(cs("Evet. [QA:satici]", ["S-044","S-040"], null, c).join() === "S-044", "kayıt atfı → yalnız o kaydın kaynağı");
  ok(cs("Bunu bilmiyorum [QA:satici]", ["S-044"], null, c).length === 0, "bilmiyorum → kaynak yok"); }
{ const M = await import("../modelmatch.js"); const e = { kg: null, total: 21.25, srcLabel: "x" };
  ok(M.totalUpperBound(e) === 13, "üretim yoksa üst sınır toplam × 0,6 (13)");
  ok(/en fazla 13/.test(M.modelTotalNote(e, "reuse")) && !/en fazla/.test(M.modelTotalNote(e, "recycle")), "üst sınır yalnız ver/sat yolunda"); }
// --- Etki (ETKI_DEGERLERI_v1) ---
ok(impactFor("phone", "reuse").kind === "numeric" && impactFor("phone", "reuse").range.join("-") === "11-34", "telefon reuse 11–34");
ok(impactFor("laptop", "repair").kind === "qual" && /erteleyebilir/.test(impactFor("laptop", "repair").text), "dizüstü onarım: nitel (BK v4 K-01)");
ok(impactFor("phone", "recycle").kind === "qual", "geri dönüşüm nitel");
ok(impactFor("charger", "reuse").kind === "qual" && impactFor("desktop", "reuse").kind === "qual", "diğer cihazlar nitel");
ok(Object.values(IMPACT).every((e) => e.src.every((s) => e.mode !== "numeric" || SOURCES[s])), "sayısal etki kaynakları SOURCES'ta");

// --- Cüzdan ---
let w = W.emptyWallet(), e1, e2;
({ w, entry: e1 } = W.addEntry(w, { type: "phone", path: "reuse", at: 1 }));
({ w, entry: e2 } = W.addEntry(w, { type: "cable", path: "recycle", at: 2 }));
ok(W.totals(w).pending === POINTS.reuse + POINTS.recycle && W.totals(w).confirmed === 0, "iki kayıt beklemede");
w = W.confirmEntry(w, e1.id);
ok(W.totals(w).confirmed === 30 && W.totals(w).pending === 10 && W.totals(w).available === 30, "QR onayı");
ok(W.removePending(w, e1.id).entries.length === 2, "onaylı kayıt geri alınamaz");
ok(W.removePending(w, e2.id).entries.length === 1, "bekleyen kayıt geri alınır");
let d = W.donate(w); ok(d.moved === 30 && W.totals(d.w).available === 0 && d.w.donated === 30, "bağış fonuna aktar");
ok(W.donate(d.w).moved === 0, "aktarılacak puan kalmadı");
ok(W.addEntry(w, { type: "phone", path: "yok" }).entry === null, "bilinmeyen yol puansız");
ok(W.load().entries.length === 0, "localStorage yoksa (Node) boş cüzdan, hata yok");

// --- D-018: watsonx yardımcıları (saf; gerçek watsonx çağrısı burada YOK) ---
const MM = await import("../modelmatch.js");
const Q2 = await import("../qa.js");
const FAKE_DB = [   // sentetik test verisi; models_db.js'nin şeması bilinmediği için alan adları çeşitlendirildi
  { id: "iphone-11", brand: "Apple", model: "iPhone 11", type: "phone", production_kg: 56.9, source_label: "Apple raporu", src: ["S-064"], aliases: ["iPhone11", "Apple iPhone 11"] },
  { id: "iphone-11-pro", brand: "Apple", model: "iPhone 11 Pro", type: "phone", prod_kg: "62,5", aliases: [] },
  { id: "x", name: "Galaxy S10", device_type: "phone", reuse: [12, 20] },
];
const MI = MM.buildModelIndex(FAKE_DB);
ok(MM.matchModel(MI, { brand: "Apple", model: "iPhone 11" })?.id === "iphone-11", "model eşleşir (tam)");
ok(MM.matchModel(MI, { brand: "apple", model: "IPHONE-11" })?.id === "iphone-11", "model eşleşir (büyük/küçük, tire)");
ok(MM.matchModel(MI, { brand: "Apple", model: "Apple iPhone 11 Pro" })?.id === "iphone-11-pro", "marka önekli model");
ok(MM.matchModel(MI, { brand: "Apple", model: "iPhone 12" }) === null, "iPhone 12 eşleşmez");
ok(MM.matchModel(MI, { brand: "Samsung", model: null }) === null, "model yoksa null");
ok(MM.matchModel([], { brand: "Apple", model: "iPhone 11" }) === null, "boş MODEL_DB → null (tür aralığı)");
const im1 = MM.modelImpact(MI[0], "reuse");
ok(im1 && im1.range[0] === 17 && im1.range[1] === 34, `iPhone 11 56,9 × %30–60 → 17–34 (${im1 && im1.range})`);
ok(im1.footprint.includes("üretim ayak izi: 56,9 kg CO₂e") && im1.footprint.includes("üretici raporundan; Apple raporu") && !im1.footprint.includes("beyan"), "ayak izi satırı ayrı (K-04)");
ok(im1.avoided.includes("kaçınılan: 17–34") && im1.avoided.includes("benzer yeni bir cihazın") && im1.avoided.includes("%30–60"), "kaçınılan satırı ve varsayım");
ok(MM.modelImpact(MI[0], "repair") === null && MM.modelImpact(MI[0], "recycle") === null, "onarım/geri dönüşümde model sayısı yok (K-01)");
ok(MI[1].kg === 62.5 && MM.modelImpact(MI[2], "reuse").range.join() === "12,20" && MM.modelImpact(MI[2], "reuse").footprint === null, "hoşgörülü alanlar");
ok(MM.modelsInText(MI, "iphone 11 kaç kg karbon").map((m) => m.id).includes("iphone-11"), "soruda model bulunur");
const r5 = Q2.rankQA(qi, "bozuk telefonu nereye atarım", 5);
ok(r5.length >= 1 && r5.length <= 5 && r5[0].item.id === answerQA(qi, "bozuk telefonu nereye atarım").item.id, "rankQA[0] = answerQA");
ok(r5.every((x, i) => !i || r5[i - 1].score >= x.score - 1e-9), "rankQA azalan");
ok(Q2.rankQA(qi, "bitcoin", 5).length === 0, "ilgisiz soruda bağlam boş → Granite çağrılmaz");
const ctx = Q2.buildRagContext(r5, [MI[0]], 5);
ok(ctx.length <= 6 && ctx[0].id.startsWith("QA:") && ctx.some((c) => c.id === "MODEL:iphone-11"), "RAG bağlamı QA + model");
ok(Q2.citedSources("Belediyeye ver [S-044].", ["S-044", "S-042"], SOURCES).join() === "S-044", "atıf: yalnızca anılan");
ok(Q2.citedSources("[S-999] uydurma", ["S-044"], SOURCES).length === 0, "bağlam dışı atıf gösterilmez");
ok(Q2.citedSources("Belediyeye ver.", ["S-044"], SOURCES).length === 0 && Q2.citedSources("Bunu bilmiyorum. [S-044]", ["S-044"], SOURCES).length === 0, "atıfsız / bilmiyorum → kaynak yok (K-03)");

// Gerçek models_db.js (varsa) ile uyum: şema okunuyor mu?
try {
  const { MODEL_DB } = await import("../models_db.js");
  const RI = MM.buildModelIndex(MODEL_DB);
  const i11 = MM.matchModel(RI, { brand: "Apple", model: "iPhone 11" });
  ok(i11 && i11.kg === 56.9 && i11.type === "phone" && i11.url, "models_db: iPhone 11 → 56,9 kg, tür, kaynak URL");
  ok(MM.modelImpact(i11, "reuse").range.join("–") === "17–34", "models_db: iPhone 11 kaçınılan 17–34");
  ok(RI.every((e) => e.kg === null || e.kg > 0), "models_db: kg null ya da pozitif (null sıfır sayılmaz)");
  ok(RI.filter((e) => e.kg === null).every((e) => MM.modelImpact(e, "reuse") === null), "models_db: kg null → model sayısı yok, tür aralığına düşer");
  const g = (b, m) => MM.matchModel(RI, { brand: b, model: m })?.id;
  ok(g("Samsung", "Galaxy S23") === "samsung-galaxy-s23" && g("Samsung", "Galaxy S23+") === "samsung-galaxy-s23-plus", "S23 ≠ S23+ (K-01)");
  ok(MM.modelsInText(RI, "iPhone 14 Pro Max karbon")[0]?.model === "iPhone 14 Pro Max" && MM.modelsInText(RI, "iPhone 14 Pro Max karbon").length === 1, "en uzun eşleşme (K-02)");
  ok(g("Samsung", "Galaxy A54") === "samsung-galaxy-a54-5g", "Galaxy A54 → A54 5G");
  ok(g("Lenovo", "ThinkPad E14 Gen 4")?.startsWith("lenovo-thinkpad-e14-gen-4"), "ThinkPad E14 Gen 4 → " + g("Lenovo", "ThinkPad E14 Gen 4"));
  const a54 = RI.find((e) => e.id === "samsung-galaxy-a54-5g");
  ok(a54.inferred && (MM.modelImpact(a54, "reuse")?.footprint || "; çıkarım").includes("; çıkarım"), "read_level çıkarım etiketi (K-04)");
  ok(MM.modelImpact(i11, "reuse").footprint.includes("hesaplandı (toplam × üretim payı)"), "toplam × pay ifadesi (K-04)");
} catch (e) { console.log("models_db.js uyum testi hata:", e.message); fail++; }
console.log(`${pass} geçti, ${fail} hata`);
process.exit(fail ? 1 : 0);
