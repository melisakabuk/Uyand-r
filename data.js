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
      { label: "Batarya", value: "lityum, kobalt", sourced: false },
    ],
    xrayNote: "Bir örnek telefonda (Plymouth Üniv., 2019)", xraySource: "S-036",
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
