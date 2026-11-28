// Uyandır — veri ve içerik tanımları.
// Etiket kuralı: sayısal değerler yalnızca kaynaklıysa gösterilir; diğerleri niteldir.
// "Örnek" etiketi taşıyan her şey gerçek bir kurum, ortaklık veya ölçüm değildir.
// Kaynak doğrulaması: 03_arastirma/KANIT_UYANDIR_DOGRULAMA.md

// COCO sınıfı (EfficientDet-Lite0) -> uygulama cihaz türü
export const COCO_MAP = {
  "cell phone": "phone",
  laptop: "laptop",
  keyboard: "keyboard",
  mouse: "mouse",
  remote: "remote",
  tv: "tv",
};

// icon: index.html içindeki SVG sembol id'si. hasData: veri silme sorusu sorulur mu
export const DEVICES = {
  phone: {
    name: "Telefon", icon: "i-phone", hasData: true,
    xray: [
      { label: "Altın", value: "≈36 mg", sourced: true },
      { label: "Gümüş", value: "≈90 mg", sourced: true },
      { label: "Batarya", value: "lityum, kobalt", sourced: false },
    ],
    xrayNote: "Bir örnek telefonda (Plymouth Üniv., 2019)",
  },
  tablet: {
    name: "Tablet", icon: "i-tablet", hasData: true,
    xray: [
      { label: "Devre kartı", value: "altın, bakır", sourced: false },
      { label: "Batarya", value: "lityum, kobalt", sourced: false },
    ],
  },
  laptop: {
    name: "Dizüstü", icon: "i-laptop", hasData: true,
    xray: [
      { label: "Ana kart", value: "altın, bakır", sourced: false },
      { label: "Batarya", value: "lityum, kobalt", sourced: false },
    ],
  },
  tv: {
    name: "Monitör / TV", icon: "i-monitor", hasData: true,
    xray: [
      { label: "Devre kartı", value: "bakır, altın", sourced: false },
      { label: "Kasa", value: "plastik, alüminyum", sourced: false },
    ],
  },
  keyboard: {
    name: "Klavye", icon: "i-keyboard", hasData: false,
    xray: [
      { label: "Devre", value: "bakır", sourced: false },
      { label: "Gövde", value: "plastik", sourced: false },
    ],
  },
  mouse: {
    name: "Fare", icon: "i-mouse", hasData: false,
    xray: [
      { label: "Devre", value: "bakır", sourced: false },
      { label: "Gövde", value: "plastik", sourced: false },
    ],
  },
  remote: {
    name: "Kumanda", icon: "i-remote", hasData: false,
    xray: [
      { label: "Pil", value: "ayrı toplanmalı", sourced: false },
      { label: "Devre", value: "bakır", sourced: false },
    ],
  },
  charger: {
    name: "Şarj aleti", icon: "i-charger", hasData: false,
    xray: [{ label: "Kablo", value: "bakır", sourced: false }],
  },
  cable: {
    name: "Kablo", icon: "i-cable", hasData: false,
    xray: [{ label: "İletken", value: "bakır", sourced: false }],
  },
  headphones: {
    name: "Kulaklık", icon: "i-headphones", hasData: false,
    xray: [{ label: "Mıknatıs ve devre", value: "metal", sourced: false }],
  },
  powerbank: {
    name: "Powerbank", icon: "i-battery", hasData: false,
    xray: [{ label: "Batarya", value: "lityum", sourced: false }],
  },
};

// Kameranın (EfficientDet) tanımadığı, elle veya 2. yapay zekâyla eklenen türler
export const MANUAL_TYPES = ["tablet", "charger", "cable", "headphones", "powerbank"];

// Veri silme: genel adımlar + doğrulanmış resmî sayfalar (S-044)
export const WIPE_STEPS = [
  "Fotoğraf ve dosyalarını yedekle.",
  "Hesaplarından çıkış yap (Apple Kimliği / Google hesabı vb.).",
  "Cihazı fabrika ayarlarına sıfırla.",
  "SIM kartını ve hafıza kartını çıkar.",
];
export const WIPE_LINKS = [
  { label: "Apple resmî rehberi", url: "https://support.apple.com/tr-tr/109511" },
  { label: "Android resmî rehberi", url: "https://support.google.com/android/answer/6088915?hl=tr" },
];

export const TAGS = {
  donate: "Örnek eşleştirme — gerçek kurum değil",
  recycle: "Örnek veri — gerçek nokta listesi değil",
  board: "Örnek veri",
};

// Okul panosu — tamamen örnek veri
export const SCHOOL_SAMPLE = [
  { cls: "9-A", count: 14 },
  { cls: "10-C", count: 12 },
  { cls: "9-B", count: 9 },
  { cls: "11-A", count: 7 },
  { cls: "10-A", count: 5 },
];
export const MY_CLASS = "9-B";
