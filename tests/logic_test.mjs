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

console.log(`${pass} geçti, ${fail} hata`);
process.exit(fail ? 1 : 0);
