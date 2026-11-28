// Uyandır — karar motoru (MIMARI_A §3, AKIS_A §3.6). Saf fonksiyon, DOM'suz; Node ile test edilir (tests/decide_test.mjs).
// Sıra: önce yeniden kullanım → onarım → resmî geri dönüşüm. Yönetmelik yeniden kullanıma hazırlamayı öncelikli sayar (S-044 Md. 5).
// Onarım yolu niteldir: maliyet, süre ya da tasarruf rakamı YOK (D-015).
//
// Beklenen çıktılar (tests/decide_test.mjs bunları doğrular):
// | Cihaz   | Çalışıyor mu | Veri silindi mi | Yol     | Adımlar (tür sırası)        |
// |---------|--------------|-----------------|---------|-----------------------------|
// | phone   | evet         | evet            | reuse   | go                          |
// | phone   | evet         | hayır           | reuse   | wipe, go                    |
// | phone   | evet         | bilmiyorum      | reuse   | wipe, go   (Bilmiyorum = Hayır) |
// | phone   | sorunlu      | hayır           | repair  | go, wipe, go                |
// | phone   | hayır        | (sorulmaz, W2)  | recycle | cards, go, warn             |
// | charger | evet         | —               | reuse   | go                          |
// | charger | hayır        | —               | recycle | go, warn                    |
// | tv      | hayır        | (sorulmaz)      | recycle | cards, go, warn             |
// | remote  | hayır        | —               | recycle | go, warn  (pil adımı: kaynak gerekli, eklenmedi) |
// | phone   | evet, kullanıcı "Geri dönüştür"ü seçti, veri hayır | recycle | wipe, go, warn |

export const WORKS_OPTIONS = {
  three: [["evet", "Evet, çalışıyor"], ["sorunlu", "Açılıyor ama sorunlu"], ["hayır", "Hayır, açılmıyor"]],
  two: [["evet", "Evet, çalışıyor"], ["hayır", "Hayır, çalışmıyor"]],
};
export const WIPED_OPTIONS = [["evet", "Evet, sildim"], ["hayır", "Hayır"], ["bilmiyorum", "Bilmiyorum"]];

export function worksOptions(dev) { return dev.repairable ? WORKS_OPTIONS.three : WORKS_OPTIONS.two; }

// W2: açılmayan cihazda "Veriler silindi mi?" sorulmaz
export function asksWiped(dev, answers) {
  return !!dev.hasData && answers.works !== "hayır";
}

export function recommendedPath(dev, works) {
  if (works === "evet") return "reuse";
  if (works === "sorunlu") return dev.repairable ? "repair" : "recycle";
  if (works === "hayır") return "recycle";
  return null;
}

export function availablePaths(dev) {
  return dev.repairable ? ["reuse", "repair", "recycle"] : ["reuse", "recycle"];
}

export function wipeHref(dev) { return "#/veri-sil" + (dev.wipe ? "?cihaz=" + dev.wipe : ""); }

// item: { type, answers: {works, wiped}, choice? }  ·  dev: katalog kaydı
export function decide(item, dev) {
  const a = item.answers || {};
  const askWiped = asksWiped(dev, a);
  const missing = (a.works ? 0 : 1) + (askWiped && !a.wiped ? 1 : 0);
  if (!a.works || (askWiped && !a.wiped)) {
    return { status: "eksik", missing, path: null, recommended: null, askWiped, needWipe: false, steps: [] };
  }
  const recommended = recommendedPath(dev, a.works);
  const path = item.choice && availablePaths(dev).includes(item.choice) ? item.choice : recommended;
  const needWipe = askWiped && (a.wiped === "hayır" || a.wiped === "bilmiyorum");
  const wipeLink = { href: wipeHref(dev), label: "Veri silme rehberi" };
  const where = (yol, label) => ({ href: "#/nereye?yol=" + yol, label });
  const steps = [];

  if (path === "reuse") {
    if (needWipe) steps.push({ kind: "wipe", text: "Verini sil.", link: wipeLink });
    steps.push(dev.hasData
      ? { kind: "go", text: "Bir yakınına ya da bir bağış kampanyasına ver, ya da ikinci el sat.", link: where("ver", "Nereye götürürüm? (Ver ya da sat)") }
      : { kind: "go", text: "Kullanan birine ver; çekmecede değil, kullanımda olsun.", link: where("ver", "Nereye götürürüm? (Ver)") });
  } else if (path === "repair") {
    steps.push({ kind: "go", text: "Yetkili servisten ya da güvendiğin bir tamirciden fiyat iste.", link: where("onar", "Nereye götürürüm? (Onar)") });
    if (needWipe) steps.push({ kind: "wipe", text: "Teslim etmeden önce verini yedekle ve mümkünse sil.", link: wipeLink });
    steps.push({ kind: "go", text: "Onarım sana uygun gelmezse geri dönüşüme ver.", link: where("geri", "Nereye götürürüm? (Geri dönüştür)") });
  } else {
    if (dev.hasData && a.works === "hayır") {
      steps.push({ kind: "cards", text: dev.cards
        ? "Cihaz açılmıyorsa SIM ve hafıza kartını çıkar; teslim ederken veri güvenliğini sor."
        : "Cihaz açılmıyorsa teslim ederken veri güvenliğini sor." });
    }
    if (needWipe) steps.push({ kind: "wipe", text: "Önce verini sil.", link: wipeLink });
    steps.push({ kind: "go", text: "Diğer çöplerden ayrı tut, resmî bir toplama noktasına bırak.", link: where("geri", "Nereye götürürüm? (Geri dönüştür)") });
    steps.push({ kind: "warn", text: "Kayıt dışı toplayıcıya verme.", source: "S-044" });
  }
  return { status: "hazir", missing: 0, path, recommended, askWiped, needWipe, steps };
}
