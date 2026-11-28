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

console.log(`${pass} geçti, ${fail} hata`);
process.exit(fail ? 1 : 0);
