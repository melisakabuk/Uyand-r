// Uyandır — tek veri kaynağı: cihaz kataloğu, kanal türleri, veri silme rehberleri, kaynaklar.
// Kurallar:
// - Sayısal değer yalnızca kaynaklıysa gösterilir (şu an yalnızca telefon röntgeni, S-036). Diğerleri niteldir.
// - "Örnek" etiketi taşıyan her şey gerçek bir kurum, ortaklık veya ölçüm değildir.
// - Her olgusal cümle aşağıdaki SOURCES içindeki bir kimliğe (SOURCE_REGISTER.md) bağlanır.
//   Arayüzde S-kimliği gösterilmez; okunur ad gösterilir (AKIS_A §3.8).
// - "[kaynak gerekli]" işaretli cümleler (AKIS_A §7) burada YOKTUR; kaynak bulunana kadar eklenmez.
// Sözleşme: 05_prototip/mimari/MIMARI_A.md §2.

// ---------- Kaynaklar (SOURCE_REGISTER.md'den; yalnızca sitede kullanılanlar) ----------
export const SOURCES = {
  "S-044": { name: "Elektronik atık yönetmeliği (Resmî Gazete, 26.12.2022, sayı 32055)", short: "Elektronik atık yönetmeliği",
    url: "https://www.resmigazete.gov.tr/eskiler/2022/12/20221226-1.htm", topic: "Nereye bırakılır, kayıt dışı toplayıcı, yeniden kullanım önceliği" },
  "S-042": { name: "Apple Destek (Türkçe): iPhone veya iPad'inizi satmadan önce yapmanız gerekenler", short: "Apple Destek",
    url: "https://support.apple.com/tr-tr/109511", topic: "Veri silme: iPhone / iPad" },
  "S-043": { name: "Google Android Yardım (Türkçe): Android cihazınızı fabrika ayarlarına sıfırlama", short: "Google Android Yardım",
    url: "https://support.google.com/android/answer/6088915?hl=tr", topic: "Veri silme: Android" },
  "S-061": { name: "Samsung Türkiye Destek: Galaxy cihazımdaki tüm kişisel bilgilerimi nasıl silerim?", short: "Samsung Türkiye Destek",
    url: "https://www.samsung.com/tr/support/mobile-devices/how-do-i-delete-all-of-my-personal-information-from-my-device/", topic: "Veri silme: Samsung Galaxy" },
  "S-036": { name: "Plymouth Üniversitesi basın bülteni (2019): bir telefonun içindeki metaller", short: "Plymouth Üniv., 2019",
    url: "https://www.plymouth.ac.uk/news/scientists-use-a-blender-to-reveal-whats-in-our-smartphones", topic: "Telefondaki altın ve gümüş (tek örnek telefon)" },
  "S-019": { name: "AA haberi (2024): Elazığ'da bir öğretmen kurumların atıl bilgisayarlarını yenileyip okullara veriyor", short: "AA haberi, 2024",
    url: "https://www.haberler.com/guncel/harun-ogretmen-kurumlarin-atil-bilgisayarlarini-18010831-haberi/", topic: "Bağış girişimi örneği" },
  "S-059": { name: "TRT World: İstanbul Gönüllüleri okullar için bilgisayar bağışı", short: "TRT World",
    url: "https://www.trtworld.com/article/12872547", topic: "Bağış girişimi örneği" },
  "S-052": { name: "Getmobil (ana sayfa)", short: "Getmobil", url: "https://www.getmobil.com/", topic: "İkinci el / yenileme platformu örneği" },
  "S-053": { name: "EasyCep (ana sayfa)", short: "EasyCep", url: "https://www.easycep.com/", topic: "İkinci el / yenileme platformu örneği" },
  "S-040": { name: "Turkcell: Eğitime Dönüştür nedir?", short: "Turkcell", url: "https://www.turkcell.com.tr/kampanya/egitime-donustur/egitime-donustur-nedir/", topic: "Operatör toplama kutusu örneği" },
  "S-051": { name: "DonanımHaber (2026): Vodafone \"Dünya İçin Lazım\" projesi", short: "DonanımHaber", url: "https://www.donanimhaber.com/vodafone-dunya-icin-lazim-projesiyle-37-ton-e-atigi-donusturdu--206312", topic: "Operatör toplama kutusu örneği" },
  "S-048": { name: "Cumhuriyet (2026): MediaMarkt ve Mol-e elektronik atık geri dönüşümü", short: "Cumhuriyet", url: "https://www.cumhuriyet.com.tr/cumhuriyet-in-egesi/elektronik-atik-geri-donusum-izmir-de-basladi-2498905", topic: "Mağaza toplama uygulaması örneği" },
  // Etki aralıkları (06_etki_analizi/ETKI_DEGERLERI_v1.md tablo 2; SOURCE_REGISTER S-064–S-074, erişim 28.11.2026)
  "S-064": { name: "Apple, iPhone 11 Product Environmental Report (2019)", short: "Apple, iPhone 11 (2019)", url: "https://www.apple.com/environment/pdf/products/iphone/iPhone_11_PER_sept2019.pdf", topic: "Tahmini etki: telefon üretim emisyonu" },
  "S-065": { name: "Apple, iPhone 13 Product Environmental Report (2021)", short: "Apple, iPhone 13 (2021)", url: "https://www.apple.com/environment/pdf/products/iphone/iPhone_13_PER_Sept2021.pdf", topic: "Tahmini etki: telefon üretim emisyonu" },
  "S-066": { name: "Apple, iPhone 16 / 16 Plus Product Environmental Report (2024)", short: "Apple, iPhone 16 (2024)", url: "https://www.apple.com/environment/pdf/products/iphone/iPhone_16_and_iPhone_16_Plus_PER_Sept2024.pdf", topic: "Tahmini etki: telefon üretim emisyonu" },
  "S-067": { name: "Apple, iPhone 16e Product Environmental Report (2025)", short: "Apple, iPhone 16e (2025)", url: "https://www.apple.com/environment/pdf/products/iphone/iPhone_16e_PER_Feb2025.pdf", topic: "Tahmini etki: telefon üretim emisyonu" },
  "S-068": { name: "Google, Pixel 8 Product Environmental Report (2023)", short: "Google, Pixel 8 (2023)", url: "https://www.gstatic.com/gumdrop/sustainability/pixel-8-product-enviromental-report.pdf", topic: "Tahmini etki: telefon üretim emisyonu" },
  "S-069": { name: "Apple, iPad (8. nesil) Product Environmental Report (2020)", short: "Apple, iPad 8. nesil (2020)", url: "https://www.apple.com/environment/pdf/products/ipad/iPad_PER_sept2020.pdf", topic: "Tahmini etki: tablet üretim emisyonu" },
  "S-070": { name: "Apple, iPad (A16) Product Environmental Report (2025)", short: "Apple, iPad A16 (2025)", url: "https://www.apple.com/environment/pdf/products/ipad/iPad_A16_PER_MAR2025.pdf", topic: "Tahmini etki: tablet üretim emisyonu" },
  "S-071": { name: "Apple, iPad mini Product Environmental Report (2024)", short: "Apple, iPad mini (2024)", url: "https://www.apple.com/environment/pdf/products/ipad/iPad_mini_PER_Oct2024.pdf", topic: "Tahmini etki: tablet üretim emisyonu" },
  "S-072": { name: "Apple, 13-inch MacBook Air (M1) Product Environmental Report (2020)", short: "Apple, MacBook Air M1 (2020)", url: "https://www.apple.com/environment/pdf/products/notebooks/13-inch_MacBookAir_PER_Nov2020.pdf", topic: "Tahmini etki: dizüstü üretim emisyonu" },
  "S-073": { name: "Apple, MacBook Air (M3) Product Environmental Report (2024)", short: "Apple, MacBook Air M3 (2024)", url: "https://www.apple.com/environment/pdf/products/notebooks/M3_MacBook_Air_PER_March2024.pdf", topic: "Tahmini etki: dizüstü üretim emisyonu" },
  "S-074": { name: "Apple, MacBook Air (M4) Product Environmental Report (2025)", short: "Apple, MacBook Air M4 (2025)", url: "https://www.apple.com/environment/pdf/products/notebooks/M4_MacBook_Air_PER_March2025.pdf", topic: "Tahmini etki: dizüstü üretim emisyonu" },
};
// Kaynakların erişim (son kontrol) tarihi: SOURCE_REGISTER.md "Erişim tarihi" sütunu
export const CHECKED = "28.11.2026";

// ---------- Cihaz kataloğu (AKIS_A §3.2 sırası) ----------
// detect.coco: EfficientDet sınıfı · detect.clip: clip_text_embeds.json "identify" anahtarı · verify: telefon↔kumanda doğrulaması
// repairable=false ise "Açılıyor ama sorunlu" seçeneği yok (AKIS_A §3.6.1: şarj aleti ve kablo)
// cards=true: çalışmıyorsa "SIM ve hafıza kartını çıkar" adımı (W2)
export const CATALOG = [
  { id: "phone", name: "Telefon", icon: "i-phone",
    terms: ["telefon", "cep", "cep telefonu", "akıllı telefon", "iphone", "android", "mobil", "gsm", "eski telefon", "samsung", "xiaomi"],
    detect: { coco: "cell phone", clip: "phone", verify: true },
    hasData: true, repairable: true, cards: true, wipe: "android",
    xray: [
      { label: "Altın", value: "≈36 mg", sourced: true },
      { label: "Gümüş", value: "≈90 mg", sourced: true },
    ],
    xrayNote: "Bir örnek telefonda (Plymouth Üniv., 2019)", xrayNote2: "Miktar model, yıl ve boyuta göre değişir.", xraySource: "S-036",
    sources: ["S-036", "S-042", "S-043", "S-061", "S-044"] },
  { id: "tablet", name: "Tablet", icon: "i-tablet",
    terms: ["tablet", "ipad", "tab", "galaxy tab"],
    detect: { coco: null, clip: "tablet", verify: false },
    hasData: true, repairable: true, cards: true, wipe: "android",
    xray: [{ label: "Devre kartı", value: "altın, bakır", sourced: false }, { label: "Batarya", value: "lityum, kobalt", sourced: false }],
    sources: ["S-042", "S-043", "S-061", "S-044"] },
  { id: "laptop", name: "Dizüstü bilgisayar", icon: "i-laptop",
    terms: ["dizüstü", "dizüstü bilgisayar", "laptop", "notebook", "macbook", "bilgisayar"],
    detect: { coco: "laptop", clip: "laptop", verify: false },
    hasData: true, repairable: true, cards: false, wipe: "bilgisayar",
    xray: [{ label: "Ana kart", value: "altın, bakır", sourced: false }, { label: "Batarya", value: "lityum, kobalt", sourced: false }],
    sources: ["S-044"] },
  { id: "desktop", name: "Masaüstü bilgisayar", icon: "i-desktop",
    terms: ["masaüstü", "masaüstü bilgisayar", "kasa", "pc", "bilgisayar"],
    detect: null,
    hasData: true, repairable: true, cards: false, wipe: "bilgisayar",
    xray: [{ label: "Ana kart", value: "altın, bakır", sourced: false }],
    sources: ["S-044"] },
  { id: "tv", name: "Monitör / TV", icon: "i-monitor",
    terms: ["monitör", "ekran", "televizyon", "tv", "tüplü", "tüplü televizyon"],
    detect: { coco: "tv", clip: null, verify: false },
    hasData: true, repairable: true, cards: false, wipe: null,
    xray: [{ label: "Devre kartı", value: "bakır, altın", sourced: false }, { label: "Kasa", value: "plastik, alüminyum", sourced: false }],
    sources: ["S-044"] },
  { id: "charger", name: "Şarj aleti", icon: "i-charger",
    terms: ["şarj aleti", "şarj", "şarj cihazı", "adaptör", "şarj adaptörü", "fiş"],
    detect: { coco: null, clip: "charger", verify: false },
    hasData: false, repairable: false, cards: false,
    xray: [{ label: "Kablo", value: "bakır", sourced: false }], sources: ["S-044"] },
  { id: "cable", name: "Kablo", icon: "i-cable",
    terms: ["kablo", "şarj kablosu", "usb", "usb kablosu", "data kablosu", "hdmi", "uzatma"],
    detect: { coco: null, clip: "cable", verify: false },
    hasData: false, repairable: false, cards: false,
    xray: [{ label: "İletken", value: "bakır", sourced: false }], sources: ["S-044"] },
  { id: "headphones", name: "Kulaklık", icon: "i-headphones",
    terms: ["kulaklık", "airpods", "kablosuz kulaklık", "bluetooth kulaklık"],
    detect: { coco: null, clip: "headphones", verify: false },
    hasData: false, repairable: true, cards: false,
    xray: [{ label: "Mıknatıs ve devre", value: "metal", sourced: false }], sources: ["S-044"] },
  { id: "powerbank", name: "Powerbank", icon: "i-battery",
    terms: ["powerbank", "taşınabilir şarj", "yedek batarya", "harici batarya"],
    detect: { coco: null, clip: "powerbank", verify: false },
    hasData: false, repairable: true, cards: false,
    xray: [{ label: "Batarya", value: "lityum", sourced: false }], sources: ["S-044"] },
  { id: "remote", name: "Kumanda", icon: "i-remote",
    terms: ["kumanda", "uzaktan kumanda", "tv kumandası"],
    detect: { coco: "remote", clip: "remote", verify: true },
    hasData: false, repairable: true, cards: false,
    // "Pil: ayrı toplanmalı" ifadesi kaynak gerektirdiği için kaldırıldı (AKIS_A §7)
    xray: [{ label: "Pil", value: "çıkarılabilir", sourced: false }, { label: "Devre", value: "bakır", sourced: false }],
    sources: ["S-044"] },
  { id: "keyboard", name: "Klavye", icon: "i-keyboard",
    terms: ["klavye"],
    detect: { coco: "keyboard", clip: "keyboard", verify: false },
    hasData: false, repairable: true, cards: false,
    xray: [{ label: "Devre", value: "bakır", sourced: false }, { label: "Gövde", value: "plastik", sourced: false }], sources: ["S-044"] },
  { id: "mouse", name: "Fare", icon: "i-mouse",
    terms: ["fare", "mouse"],
    detect: { coco: "mouse", clip: "mouse", verify: false },
    hasData: false, repairable: true, cards: false,
    xray: [{ label: "Devre", value: "bakır", sourced: false }, { label: "Gövde", value: "plastik", sourced: false }], sources: ["S-044"] },
];
export const BY_ID = Object.fromEntries(CATALOG.map((c) => [c.id, c]));

// ---------- Tarama kodunun eski arayüzü (türetilmiş; scan.js değişmeden kullanır) ----------
export const DEVICES = BY_ID;
export const COCO_MAP = Object.fromEntries(CATALOG.filter((c) => c.detect && c.detect.coco).map((c) => [c.detect.coco, c.id]));
// Elle ekle çipleri: kameranın tanımadıkları + kaçırabileceği ana cihazlar (DEMO_TEST_v2 T-08)
export const MANUAL_TYPES = ["phone", "laptop", "tablet", "charger", "cable", "headphones", "powerbank"];

// ---------- Yollar ----------
export const PATHS = {
  reuse: { title: "Ver ya da sat", titleNoData: "Kullanan birine ver", icon: "i-heart", filter: "ver" },
  repair: { title: "Onar", icon: "i-tool", filter: "onar" },
  recycle: { title: "Geri dönüştür", icon: "i-recycle", filter: "geri" },
};

// ---------- Kanal türleri: "Nereye götürürüm?" (AKIS_A §3.8; MIMARI_A §2.2) ----------
// fits: hangi filtrelerde görünür (ver = çalışıyor, onar = sorunlu, geri = çalışmıyor)
// examples: yönlendirilen gerçek kanallar, YALNIZCA örnek. Ortaklık yoktur (D-016). Nokta listesi kazınmaz.
export const CHANNELS = [
  { id: "donation", icon: "i-heart", title: "Bağış girişimleri", fit: "Ver", fits: ["ver"],
    text: "Okullar, gönüllü kuruluşlar ve dönemsel kampanyalar çalışan cihazları kabul edebilir.",
    how: "Okuluna, muhtarlığına ya da belediyene güncel bir kampanya olup olmadığını sor. Vermeden önce verini sil.",
    sources: ["S-019", "S-059"], sourceLabel: "Örnek girişimler: AA haberi (2024), TRT World" },
  { id: "refurb", icon: "i-swap", title: "İkinci el ve yenileme platformları", fit: "Sat", fits: ["ver", "onar"],
    text: "Çalışan cihazını satmak için.",
    how: "Teklif cihazın durumuna göre değişir. Satmadan önce verini sil.",
    examples: [{ name: "Getmobil", source: "S-052" }, { name: "EasyCep", source: "S-053" }],
    sources: ["S-052", "S-053"], sourceLabel: "Platformların kendi siteleri" },
  { id: "service", icon: "i-tool", title: "Yetkili servis ve tamirciler", fit: "Onar", fits: ["onar"],
    text: "Sorun çıkaran cihaz için fiyat sor.",
    how: "Cihazının markasının yetkili servisine ya da güvendiğin bir tamirciye danış. Teslim etmeden önce verini yedekle.",
    sources: [], sourceLabel: "Genel öneri" },
  { id: "municipal", icon: "i-building", title: "Belediye atık getirme merkezi", fit: "Geri dönüştür", fits: ["geri"],
    text: "Belediyeler sabit ve mobil atık getirme merkezi kurar.",
    how: "Belediyenin sitesine bak ya da belediyeni arayıp elektronik atık noktasını sor.",
    sources: ["S-044"], sourceLabel: "Elektronik atık yönetmeliği, Md. 8" },
  { id: "seller", icon: "i-return", title: "Satıcıya geri ver", fit: "Geri dönüştür", fits: ["geri"],
    text: "Yeni bir cihaz alırken satıcı, aynı türden eskisini ücretsiz geri almakla yükümlüdür. Büyük elektronik mağazalarında küçük atıklar için toplama kabı bulunur.",
    how: "Yeni cihazı alırken eskisini getireceğini söyle.",
    sources: ["S-044"], sourceLabel: "Elektronik atık yönetmeliği, Md. 10" },
  { id: "operator", icon: "i-box", title: "Operatör ve mağaza kutuları", fit: "Geri dönüştür", fits: ["geri"],
    text: "Bazı operatör ve elektronik mağazaları e-atık toplama kutusu ya da uygulaması sunar.",
    how: "Kutunun bulunduğu mağazayı ilgili şirketin sitesinden kontrol et.",
    examples: [
      { name: "Turkcell Eğitime Dönüştür", source: "S-040" },
      { name: "Vodafone Dünya İçin Lazım", source: "S-051", note: "haber" },
      { name: "MediaMarkt ve Mol-e", source: "S-048", note: "haber" },
    ],
    sources: ["S-040", "S-051", "S-048"], sourceLabel: "Şirket sayfası ve haberler" },
];
export const INFORMAL_WARNING = {
  title: "Kayıt dışı toplayıcıya verme",
  text: "Yönetmelik, elektronik atığın kayıt dışı toplayıcılara verilmemesini ister.",
  sources: ["S-044"], sourceLabel: "Elektronik atık yönetmeliği, Md. 11",
};
// Pilot nokta listesi: kullanıcı kararıyla (D-016) YAPILMAZ. Şema MIMARI_A §2.2'de; dizi bilerek yok.

// ---------- Veri silme (AKIS_A §3.9) ----------
export const WIPE_STEPS = [
  "Fotoğraf ve dosyalarını yedekle.",
  "Hesaplarından çıkış yap (Apple Kimliği, Google hesabı vb.).",
  "Cihazı fabrika ayarlarına sıfırla (ilk aldığın hâline döndür).",
  "SIM kartını ve hafıza kartını çıkar.",
];
// Resmî Türkçe sayfalar: Apple S-042, Google S-043, Samsung S-061. Bilgisayar için doğrulanmış resmî sayfa yok → bağlantı yok.
export const WIPE_GUIDES = [
  { id: "apple", tab: "iPhone / iPad",
    summary: "Apple, satmadan ya da başkasına vermeden önce yedeklemeyi ve kişisel bilgilerini cihazdan kaldırmayı önerir.",
    linkText: "Apple'ın rehberini aç", source: "S-042" },
  { id: "android", tab: "Android",
    summary: "Google, fabrika ayarlarına sıfırlamadan önce hesabını doğrulamanı ve verilerini yedeklemeni önerir. Sıfırlama telefondaki tüm verileri siler.",
    linkText: "Google'ın rehberini aç", source: "S-043" },
  { id: "samsung", tab: "Samsung Galaxy",
    summary: "Samsung; yedeklemeyi, Google hesabını kaldırmayı ve fabrika ayarlarına sıfırlamayı anlatır. Hafıza kartı sıfırlamayla silinmez.",
    linkText: "Samsung'un rehberini aç", source: "S-061" },
  { id: "bilgisayar", tab: "Bilgisayar",
    summary: "Dosyalarını yedekle, hesaplarından çıkış yap ve bilgisayarı sıfırla.",
    linkText: null, source: null },
];

// ---------- Etiketler ----------
export const TAGS = {
  sample: "Örnek veri",
  metal: "Bir örnek telefonda (Plymouth Üniv., 2019)",
};

// ---------- Topluluklar: okul panosu, tamamen örnek veri (statik; kullanıcının planı eklenmez) ----------
export const SCHOOL_SAMPLE = [
  { cls: "9-A", count: 14 },
  { cls: "10-C", count: 12 },
  { cls: "9-B", count: 9 },
  { cls: "11-A", count: 7 },
  { cls: "10-A", count: 5 },
];

// ---------- Etki değerleri (D-017) ----------
// Kaynak: 06_etki_analizi/ETKI_DEGERLERI_v1.md §6 (Karbon ve İklim Uzmanı, taslak). Bloklar AYNEN alındı; yalnızca `export` eklendi.
// Uyandır – ETKI_DEGERLERI_v1 (2026-11-28). kg CO2e/cihaz. ikame 0.3–0.6 (VARSAYIM).
// reuse/repair: [min, max]; null = nitel göster. repair brüt (parça hariç).
export const IMPACT_META = {
  substitution: [0.3, 0.6], unit: "kg CO2e", version: "v1",
  note: "Yeni cihaz üretim emisyonu × ikame oranı; üretici raporları; kesin değer değildir."
};
export const IMPACT = {
  phone:      { reuse: [11, 34], repair: null, recycle: null, mode: "numeric",
                src: ["S-064","S-065","S-066","S-067","S-068"] },
  tablet:     { reuse: [16, 35], repair: null, recycle: null, mode: "numeric",
                src: ["S-069","S-070","S-071"] },
  laptop:     { reuse: [30, 73], repair: null, recycle: null, mode: "numeric",
                src: ["S-072","S-073","S-074"] },
  desktop:    { reuse: null, repair: null, recycle: null, mode: "qualitative", src: [] },
  tv:         { reuse: null, repair: null, recycle: null, mode: "qualitative", src: [] },
  charger:    { reuse: null, repair: null, recycle: null, mode: "qualitative", src: [] },
  cable:      { reuse: null, repair: null, recycle: null, mode: "qualitative", src: [] },
  headphones: { reuse: null, repair: null, recycle: null, mode: "qualitative", src: [] },
  powerbank:  { reuse: null, repair: null, recycle: null, mode: "qualitative", src: [] },
  remote:     { reuse: null, repair: null, recycle: null, mode: "qualitative", src: [] },
  keyboard:   { reuse: null, repair: null, recycle: null, mode: "qualitative", src: [] },
  mouse:      { reuse: null, repair: null, recycle: null, mode: "qualitative", src: [] }
};
export const IMPACT_TEXT = {
  reuseNote:  "Yeni bir cihazın üretim emisyonuna ve ikinci el cihazın yeni alımı kısmen önlediği varsayımına (%30–60) dayanır. Kesin değer değildir.",
  repairNote: "Yeni cihaz alımı ertelenirse. Yedek parçanın etkisi düşülmemiştir.",
  repairQual: "Onarım yeni bir cihaz alımını erteleyebilir. Ertelemenin süresi ve parçanın etkisi bilinmediği için sayı vermiyoruz.",
  qualitative:"Bu cihaz için güvenilir bir sayı vermiyoruz. Yeniden kullanmak, yeni bir cihazın üretilmesine gerek bırakmayabilir.",
  recycle:    "Lisanslı bir geri dönüşüm noktasında cihazdaki malzemeler geri kazanılabilir ve sonraki ürünlerde kullanılabilir. Bunun için cihazı kayıt dışı toplayıcıya değil, resmî bir noktaya ver."
};
// Arayüz için: cihaz + yol → { kind: "numeric", range, note, src } | { kind: "qual", text }. Geri dönüşüm her zaman nitel.
export function impactFor(type, path) {
  const e = IMPACT[type];
  const r = e && e.mode === "numeric" && (path === "reuse" || path === "repair") ? e[path] : null;
  if (r) return { kind: "numeric", range: r, unit: IMPACT_META.unit, note: path === "repair" ? IMPACT_TEXT.repairNote : IMPACT_TEXT.reuseNote, src: e.src };
  return { kind: "qual", text: path === "recycle" ? IMPACT_TEXT.recycle : path === "repair" ? IMPACT_TEXT.repairQual : IMPACT_TEXT.qualitative };
}

// ---------- İyilik Cüzdanı puan kuralları (D-017) ----------
// Sabit ÜRÜN kuralıdır; çevresel etkinin ölçüsü DEĞİLDİR.
export const POINTS = { reuse: 30, repair: 20, recycle: 10 };

// ---------- Kaynaklı soru-cevap (D-017) ----------
// Üretken yapay zekâ değil: qa.js soruyu bu listedeki niyetlerle eşleştirir (search.js normalizasyonu).
// Her cevap yalnızca bu dosyadaki kaynaklı içerikten türetilir; kaynağı olmayan cevap "Genel öneri" ya da
// "Uyandır hakkında" olarak etiketlenir. keys: güçlü ifadeler (×2), also: bağlam sözcükleri (×1),
// need: varsa bu sözcüklerden biri soruda geçmeli (marka/cihaza özel cevaplar).
const ch = (id) => CHANNELS.find((c) => c.id === id);
const wg = (id) => WIPE_GUIDES.find((g) => g.id === id);
const PH = CATALOG[0];
const lower1 = (s) => s.charAt(0).toLocaleLowerCase("tr-TR") + s.slice(1);
const WIPE_KEYS = ["veri sil", "verimi sil", "verileri sil", "silinir", "silerim", "sifirla", "fabrika ayar", "satmadan once", "vermeden once"];
export const QA = [
  { id: "nereye", q: "Eski elektronik cihazımı nereye atarım?",
    keys: ["nereye~", "atarim", "atabilir", "birakirim", "cope", "cop", "e atik", "elektronik atik", "atik"], also: ["eski", "cihaz", "elektronik"],
    a: "Çalışmayan cihaz çöpe atılmaz. Diğer çöplerden ayrı tut ve resmî bir toplama noktasına bırak: belediyenin atık getirme merkezi, yeni cihaz alırken satıcı ya da operatör ve mağaza kutuları. Kayıt dışı toplayıcıya verme. Çalışıyorsa önce başkasına vermeyi ya da satmayı düşün.",
    sources: ["S-044"], srcNote: "Md. 8, 10, 11", link: { href: "#/nereye?yol=geri", label: "Nereye götürürüm?" } },
  { id: "belediye", q: "Belediye elektronik atık topluyor mu?",
    keys: ["belediye", "atik getirme", "getirme merkezi", "mobil atik"], also: [],
    a: `${ch("municipal").text} ${ch("municipal").how}`,
    sources: ["S-044"], srcNote: "Md. 8", link: { href: "#/nereye?yol=geri", label: "Geri dönüşüm kanalları" } },
  { id: "satici", q: "Yeni cihaz alırken eskisini satıcıya verebilir miyim?",
    keys: ["satici", "geri alir", "geri alim", "yeni alirken", "yeni cihaz", "eskisini", "magazaya geri", "magazaya ver", "magazaya birak", "geri ver", "satin aldigim"], also: ["magaza", "yeni"],
    a: `${ch("seller").text} ${ch("seller").how}`,
    sources: ["S-044"], srcNote: "Md. 10", link: { href: "#/nereye?yol=geri", label: "Geri dönüşüm kanalları" } },
  { id: "operator", q: "Operatör ya da mağaza toplama kutusu var mı?",
    keys: ["operator", "turkcell", "vodafone", "mediamarkt", "mol e", "toplama kutusu", "kutu"], also: ["magaza"],
    a: `${ch("operator").text} Örnekler (ortaklığımız yoktur): ${ch("operator").examples.map((x) => x.name).join(", ")}. ${ch("operator").how}`,
    sources: ["S-040", "S-051", "S-048"], link: { href: "#/nereye?yol=geri", label: "Geri dönüşüm kanalları" } },
  { id: "kayitdisi", q: "Hurdacıya ya da sokak toplayıcısına verebilir miyim?",
    keys: ["hurdaci", "hurda", "toplayici", "kayit disi", "eskici", "sokak"], also: ["verebilir"],
    a: `Hayır. ${INFORMAL_WARNING.text} Çalışmayan cihazı resmî bir toplama noktasına bırak.`,
    sources: ["S-044"], srcNote: "Md. 11", link: { href: "#/nereye?yol=geri", label: "Resmî kanallar" } },
  { id: "yonetmelik", q: "Yönetmelik ne diyor?",
    keys: ["yonetmelik", "kanun", "yasa", "mevzuat", "resmi gazete", "hukuk", "yasal", "zorunlu"], also: [],
    a: "Elektronik atık yönetmeliğine (Resmî Gazete, 26.12.2022) göre: belediyeler sabit ve mobil atık getirme merkezi kurar (Md. 8); yeni cihaz alırken satıcı aynı türden eskisini ücretsiz geri almakla yükümlüdür (Md. 10); elektronik atık kayıt dışı toplayıcılara verilmemelidir (Md. 11). Bu bilgi amaçlıdır; hukuki yorum değildir.",
    sources: ["S-044"], link: { href: "#/hakkinda#kaynaklar", label: "Kaynakları gör" } },
  { id: "oncelik", q: "Neden önce yeniden kullanım öneriyorsunuz?",
    keys: ["neden once", "oncelik", "siralama", "hangi yol", "nasil karar"], also: ["neden"],
    a: "Uyandır önce cihazın yeniden kullanılmasını, sonra onarımı, en son geri dönüşümü önerir. Bunun nedeni, kullanılmaya devam eden bir cihazın yeni bir cihaz üretimine gerek bırakmayabilmesidir. Kararı senin cevapların belirler.",
    sources: [], srcLabel: "Uyandır hakkında", link: { href: "#/sec", label: "Bir cihazla dene" } },
  { id: "silgenel", q: "Vermeden önce verimi nasıl silerim?",
    keys: [...WIPE_KEYS, "kisisel veri", "kisisel bilgi", "hesaptan cik", "hesap cikis", "yedekle"], also: ["veri", "fotograf"],
    a: `Herkes için ${WIPE_STEPS.length} adım: ${WIPE_STEPS.map((s, i) => `(${i + 1}) ${s}`).join(" ")} Kesin adımlar için cihazının üreticisinin resmî sayfasına bak.`,
    sources: ["S-042", "S-043", "S-061"], srcNote: "üretici rehberleri", link: { href: "#/veri-sil", label: "Veri silme rehberi" } },
  { id: "silapple", q: "iPhone ya da iPad verisini nasıl silerim?",
    keys: WIPE_KEYS, also: ["iphone", "ipad", "apple", "icloud", "ios"], need: ["iphone", "ipad", "apple", "icloud", "ios"],
    a: wg("apple").summary, sources: ["S-042"], link: { href: "#/veri-sil?cihaz=apple", label: "iPhone / iPad rehberi" } },
  { id: "silandroid", q: "Android telefonun verisini nasıl silerim?",
    keys: WIPE_KEYS, also: ["android", "google hesab", "xiaomi", "huawei", "oppo"], need: ["android", "google hesab", "xiaomi", "huawei", "oppo"],
    a: wg("android").summary, sources: ["S-043"], link: { href: "#/veri-sil?cihaz=android", label: "Android rehberi" } },
  { id: "silsamsung", q: "Samsung Galaxy verisini nasıl silerim?",
    keys: WIPE_KEYS, also: ["samsung", "galaxy"], need: ["samsung", "galaxy"],
    a: wg("samsung").summary, sources: ["S-061"], link: { href: "#/veri-sil?cihaz=samsung", label: "Samsung rehberi" } },
  { id: "silpc", q: "Bilgisayarımı vermeden önce ne yapmalıyım?",
    keys: WIPE_KEYS, also: ["bilgisayar", "laptop", "dizustu", "macbook", "windows", "pc", "masaustu"], need: ["bilgisayar", "laptop", "dizustu", "macbook", "windows", "pc", "masaustu"],
    a: `${wg("bilgisayar").summary} Bilgisayarlar için doğrulanmış bir resmî Türkçe rehber bağlantısı eklemedik.`,
    sources: [], srcLabel: "Genel öneri", link: { href: "#/veri-sil?cihaz=bilgisayar", label: "Bilgisayar için adımlar" } },
  { id: "kart", q: "SIM ve hafıza kartını ne yapayım?",
    keys: ["sim", "hafiza karti", "sd kart", "micro sd"], also: ["kart"],
    a: `${WIPE_STEPS[3]} Samsung'un rehberine göre hafıza kartı sıfırlamayla silinmez.`,
    sources: ["S-061"], link: { href: "#/veri-sil", label: "Veri silme rehberi" } },
  { id: "acilmiyor", q: "Telefonum bozuk, açılmıyor. Ne yapayım?",
    keys: ["acilmiyor", "acilmayan", "calismiyor", "calismayan", "bozuk", "bozuldu", "sarj olmuyor"], also: ["telefon", "cihaz"],
    a: "Açılmayan cihazda verini kendin silemeyebilirsin; bu yüzden SIM ve hafıza kartını çıkar, teslim ederken veri güvenliğini sor. Sonra diğer çöplerden ayrı tut ve resmî bir toplama noktasına bırak. Kayıt dışı toplayıcıya verme.",
    sources: ["S-044"], srcNote: "Md. 11", link: { href: "#/sec", label: "Cihazın için plan yap" } },
  { id: "sorunlu", q: "Ekranı kırık ama açılıyor. Ne yapayım?",
    keys: ["kirik", "catlak", "sorunlu", "yavas", "sarj tutmuyor", "donuyor", "arizali"], also: ["ekran", "aciliyor"],
    a: "Açılıyor ama sorun çıkarıyorsa önce onarımı düşün. Yetkili servisten ya da güvendiğin bir tamirciden fiyat iste; teslim etmeden önce verini yedekle ve mümkünse sil. Onarım sana uygun gelmezse geri dönüşüme ver.",
    sources: [], srcLabel: "Genel öneri", link: { href: "#/nereye?yol=onar", label: "Onarım kanalları" } },
  { id: "onarim", q: "Nerede tamir ettirebilirim?",
    keys: ["tamir", "servis", "yetkili servis", "onarim", "onart", "onar"], also: [],
    a: `${ch("service").text} ${ch("service").how}`,
    sources: [], srcLabel: "Genel öneri", link: { href: "#/nereye?yol=onar", label: "Onarım kanalları" } },
  { id: "maliyet", q: "Onarım ne kadar tutar, cihazım kaç para eder?",
    keys: ["ne kadar", "kac para", "fiyat", "maliyet", "ucret", "kac lira"], also: ["eder"],
    a: "Uyandır maliyet, süre ya da fiyat rakamı vermez; bunlar cihazına ve durumuna göre değişir. Onarım için yetkili servisten ya da tamirciden fiyat iste. Satış teklifi de cihazın durumuna göre değişir; platformların kendi sitelerine bakabilirsin.",
    sources: [], srcLabel: "Uyandır hakkında", link: { href: "#/nereye?yol=ver", label: "Satış kanalları" } },
  { id: "sat", q: "Eski telefonumu nasıl satarım?",
    keys: ["sat", "ikinci el", "getmobil", "easycep", "yenileme"], also: ["para"],
    a: `${ch("refurb").text} ${ch("refurb").how} Örnek platformlar (ortaklığımız yoktur): ${ch("refurb").examples.map((x) => x.name).join(", ")}.`,
    sources: ["S-052", "S-053"], link: { href: "#/nereye?yol=ver", label: "Ver ya da sat kanalları" } },
  { id: "bagis", q: "Cihazımı nereye bağışlayabilirim?",
    keys: ["bagis", "ihtiyac sahib", "ihtiyaci olan", "ogrenci", "okula", "hediye"], also: ["vermek", "ver"],
    a: `${ch("donation").text} ${ch("donation").how}`,
    sources: ["S-019", "S-059"], srcNote: "örnek girişimler", link: { href: "#/nereye?yol=ver", label: "Bağış kanalları" } },
  { id: "pil", q: "Pil ya da powerbank'i nereye atarım?",
    keys: ["pil", "piller", "powerbank", "batarya", "aku", "yedek batarya"], also: [],
    a: "Çalışmayan powerbank'i diğer çöplerden ayrı tut, resmî bir toplama noktasına bırak ve kayıt dışı toplayıcıya verme. Pillere özel toplama kuralları için kaynaklı bir bilgi henüz eklemedik; bırakmadan önce noktanın kabul edip etmediğini sor.",
    sources: ["S-044"], srcNote: "Md. 11", link: { href: "#/ara?q=powerbank", label: "Powerbank için plan yap" } },
  { id: "aksesuar", q: "Şarj aleti, kablo ya da kulaklıkla ne yapayım?",
    keys: ["sarj aleti", "sarj cihazi", "kablo", "adaptor", "kulaklik", "aksesuar"], also: ["sarj"],
    a: "Çalışıyorsa kullanan birine ver; çekmecede değil, kullanımda olsun. Çalışmıyorsa diğer çöplerden ayrı tut, resmî bir toplama noktasına bırak. Büyük elektronik mağazalarında küçük atıklar için toplama kabı bulunur.",
    sources: ["S-044"], srcNote: "Md. 10", link: { href: "#/sec", label: "Listeden seç" } },
  { id: "tv", q: "Eski televizyonu ya da monitörü ne yapayım?",
    keys: ["televizyon", "tv", "monitor", "tuplu"], also: ["ekran"],
    a: `Çalışıyorsa önce başkasına vermeyi düşün. Çalışmıyorsa: ${ch("seller").text} Ayrıca ${lower1(ch("municipal").text)}`,
    sources: ["S-044"], srcNote: "Md. 8, 10", link: { href: "#/ara?q=televizyon", label: "Monitör / TV için plan yap" } },
  { id: "yakin", q: "En yakın toplama noktası nerede?",
    keys: ["en yakin", "yakinimda", "yakin", "harita", "adres", "konum", "nokta listesi"], also: ["nokta", "nerede"],
    a: "Türkiye geneli için açık bir toplama noktası listesi bulamadık; bu yüzden harita göstermiyoruz. Belediyenin sitesine bak ya da belediyeni arayıp elektronik atık noktasını sor. Bırakmadan önce noktanın açık olduğunu teyit et.",
    sources: ["S-044"], srcNote: "Md. 8", link: { href: "#/nereye", label: "Nereye götürürüm?" } },
  { id: "altin", q: "Telefonun içinde altın var mı?",
    keys: ["altin", "gumus", "degerli metal", "maden", "metal"], also: ["icinde", "telefon"],
    a: `Bir örnek telefonda ${PH.xray[0].value} altın ve ${PH.xray[1].value} gümüş bulunmuş (Plymouth Üniv., 2019). ${PH.xrayNote2}`,
    sources: ["S-036"], link: { href: "#/tara", label: "Kamerayla tara" } },
  { id: "gizlilik", q: "Uyandır verimi bir yere gönderiyor mu?",
    keys: ["gonder", "gizlilik", "sunucu", "kamera goruntu", "takip", "kaydediyor", "verimi gonder"], also: ["veri", "kamera", "fotograf"],
    a: "Hayır. Kamera görüntüsü ve yüklediğin fotoğraf yalnızca tarayıcında işlenir; hiçbir sunucuya gönderilmez. Bu asistan da sorularını cihazında yanıtlar. İyilik Cüzdanı puanları yalnızca bu tarayıcıda saklanır. Gerçek bir hesap ya da kayıt yoktur.",
    sources: [], srcLabel: "Uyandır hakkında (ağ isteği testi)", link: { href: "#/hakkinda", label: "Gizlilik" } },
  { id: "nedir", q: "Uyandır nedir?",
    keys: ["uyandir nedir", "ne ise yarar", "nasil calisir", "nasil kullan", "kimsin", "bu site"], also: ["uyandir"],
    a: "Elindeki eski, bozuk ya da kullanmadığın elektronik cihaz için doğru adımı gösteren ücretsiz bir rehber: ver ya da sat, onar ya da doğru yere bırak. Cihazını listeden seç, adını yaz ya da kamerayla tara; iki kısa soruyu yanıtla. Bir hackathon prototipidir.",
    sources: [], srcLabel: "Uyandır hakkında", link: { href: "#/", label: "Başla" } },
  { id: "yapayzeka", q: "Bu asistan yapay zekâ mı?",
    keys: ["yapay zeka", "chatgpt", "bot", "asistan", "llm", "gpt", "uretken"], also: [],
    a: "Hayır, üretken yapay zekâ değil. Soruyu Uyandır'daki kaynaklı cevaplarla eşleştirir; uygun cevap yoksa bilmediğini söyler. Kameradaki cihaz tanıma ise tarayıcında çalışan gerçek modellerle yapılır; doğruluğu henüz ölçülmedi.",
    sources: [], srcLabel: "Uyandır hakkında", link: { href: "#/hakkinda", label: "Hakkında" } },
  { id: "kamera", q: "Kamera cihazımın çalışıp çalışmadığını anlar mı?",
    keys: ["kamera", "tarama", "tanir mi", "taniyor mu"], also: ["tara"],
    a: "Hayır. Kamera yalnızca cihazın türünü tahmin eder; çalışıp çalışmadığını bilemez. Kararı senin cevapların belirler. Kamera kullanmak istemezsen cihazını listeden seçebilir ya da adını yazabilirsin.",
    sources: [], srcLabel: "Uyandır hakkında", link: { href: "#/tara", label: "Kamerayla tara" } },
  { id: "tarafsiz", q: "Bu şirketlerle ortak mısınız?",
    keys: ["ortak", "sponsor", "reklam", "tarafsiz", "komisyon", "para kazan"], also: [],
    a: "Hayır. Uyandır hiçbir markaya, operatöre ya da mağazaya bağlı değildir. Sayfalarda adı geçen şirketler yalnızca örnek kanal olarak anılır.",
    sources: [], srcLabel: "Uyandır hakkında", link: { href: "#/hakkinda", label: "Hakkında" } },
  { id: "kampanya", q: "Okulumda ya da ofisimde kampanya nasıl başlatırım?",
    keys: ["kampanya", "okulumda", "ofis", "apartman", "toplu", "etkinlik"], also: ["okul"],
    a: "Bir toplama haftası seçin; herkes cihazını Uyandır'da seçer ya da tarar ve verisini siler; sonra birlikte götürün: çalışanları bağışa, bozukları resmî toplama noktasına.",
    sources: [], srcLabel: "Genel öneri", link: { href: "#/topluluklar", label: "Topluluklar" } },
  { id: "puan", q: "İyilik Cüzdanı puanı nasıl kazanılır?",
    keys: ["puan", "cuzdan", "iyilik", "odul", "qr"], also: [],
    a: `Planındaki bir cihazı "Teslim ettim / verdim" diye işaretleyince puan kazanırsın: ver ya da sat ${POINTS.reuse}, onar ${POINTS.repair}, geri dönüştür ${POINTS.recycle} puan. Puan önce beklemededir; teslim noktasında QR okutulunca onaylanır (demoda simülasyon). Bunlar ürün kuralıdır, çevresel etkinin ölçüsü değildir.`,
    sources: [], srcLabel: "Uyandır ürün kuralı (demo)", link: { href: "#/cuzdan", label: "İyilik Cüzdanı" } },
  { id: "etki", q: "Bunun çevreye etkisi ne?",
    keys: ["karbon", "co2", "emisyon", "cevre", "etki", "fayda", "sera gazi", "iklim"], also: [],
    a: `Ver ya da sat yolunda tahmini aralıklar (cihaz başına): telefon ${IMPACT.phone.reuse.join("–")}, tablet ${IMPACT.tablet.reuse.join("–")}, dizüstü bilgisayar ${IMPACT.laptop.reuse.join("–")} ${IMPACT_META.unit.replace("CO2", "CO₂")}. ${IMPACT_TEXT.reuseNote} Onarımda: ${IMPACT_TEXT.repairQual} Telefon, tablet ve dizüstü dışındaki cihazlar için güvenilir bir sayı vermiyoruz. Geri dönüşümde sayı vermiyoruz: ${IMPACT_TEXT.recycle}`,
    sources: [...IMPACT.phone.src, ...IMPACT.tablet.src, ...IMPACT.laptop.src], srcNote: "üretici çevre raporları; ikame oranı varsayım", link: { href: "#/plan", label: "Planım" } },
  { id: "selam", q: "Merhaba, neler sorabilirim?",
    keys: ["merhaba", "selam", "yardim", "neler sorabilirim", "ne sorabilirim"], also: [],
    a: "Merhaba. Elektronik cihazını nereye bırakacağını, verini nasıl sileceğini, onarım, bağış ve satış seçeneklerini ya da yönetmeliğin ne dediğini sorabilirsin. Yalnızca kaynaklı bilgisi olan sorulara cevap veririm.",
    sources: [], srcLabel: "Uyandır hakkında", link: null },
];
// Asistanda başlangıç önerileri (QA kimlikleri)
export const QA_SUGGEST = ["nereye", "silgenel", "acilmiyor", "bagis", "pil", "gizlilik"];
