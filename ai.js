// Uyandır — ikinci yapay zekâ katmanı: MobileCLIP (sıfır-atış görüntü sınıflandırma).
// 1) identify: tek bir nesneyi tanır (COCO modelinin bilmediği tablet, şarj aleti, kablo vb.)
// 2) condition: telefon ekranında görünür kırık var mı?
// Metin gömmeleri önceden hesaplandı (vendor/models/clip_text_embeds.json); tarayıcı yalnızca
// görüntü kodlayıcısını (fp16, ~23 MB) yükler. Not: q8 sürümü bozuk sonuç verdi (her şeye "telefon"), kullanılmaz. Tamamen yerel, internetsiz.
import {
  env, AutoProcessor, CLIPVisionModelWithProjection, RawImage,
} from "./vendor/transformers/transformers.min.js";

const base = new URL("./vendor/", import.meta.url).href;
env.allowRemoteModels = false;
env.allowLocalModels = true;
env.localModelPath = base + "models/";
env.backends.onnx.wasm.wasmPaths = base + "transformers/";
env.backends.onnx.wasm.numThreads = 1;

const MODEL_ID = "Xenova/mobileclip_s0";
let processor = null;
let vision = null;
let embeds = null;
let loading = null;

export function clipReady() { return !!vision; }

export function loadClip() {
  if (loading) return loading;
  loading = (async () => {
    const [p, v, e] = await Promise.all([
      AutoProcessor.from_pretrained(MODEL_ID),
      CLIPVisionModelWithProjection.from_pretrained(MODEL_ID, { dtype: "fp16", device: "wasm" }),
      fetch(base + "models/clip_text_embeds.json").then((r) => r.json()),
    ]);
    processor = p; vision = v; embeds = e;
  })();
  return loading;
}

function norm(a) {
  let n = 0;
  for (const x of a) n += x * x;
  n = Math.sqrt(n);
  return a.map((x) => x / n);
}

// canvas (veya video/görüntü) üzerinden bir bölgeyi kırpıp gömme üretir
async function embedRegion(source, rect) {
  const sw = source.videoWidth || source.naturalWidth || source.width;
  const sh = source.videoHeight || source.naturalHeight || source.height;
  const r = rect || { x: 0, y: 0, w: sw, h: sh };
  // biraz pay bırak
  const pad = 0.08;
  const x = Math.max(0, r.x - r.w * pad), y = Math.max(0, r.y - r.h * pad);
  const w = Math.min(sw - x, r.w * (1 + 2 * pad)), h = Math.min(sh - y, r.h * (1 + 2 * pad));
  // CLIP işlemcisi merkezden kare kırpar; uzun kutuların uçları kesilmesin diye kareye tamamla (letterbox).
  const S = 256;
  const c = document.createElement("canvas");
  c.width = S; c.height = S;
  const g = c.getContext("2d");
  g.fillStyle = "#808080";
  g.fillRect(0, 0, S, S);
  const k = S / Math.max(w, h), dw = w * k, dh = h * k;
  g.drawImage(source, x, y, w, h, (S - dw) / 2, (S - dh) / 2, dw, dh);
  const img = await RawImage.fromCanvas(c);
  const { image_embeds } = await vision(await processor(img));
  return norm(Array.from(image_embeds.data));
}

function rank(imgEmb, group) {
  const scores = Object.entries(embeds[group]).map(([k, t]) => {
    let s = 0;
    for (let i = 0; i < t.length; i++) s += t[i] * imgEmb[i];
    return [k, s * 100];
  });
  const mx = Math.max(...scores.map((s) => s[1]));
  const ex = scores.map(([k, s]) => [k, Math.exp(s - mx)]);
  const z = ex.reduce((a, [, v]) => a + v, 0);
  return ex.map(([k, v]) => ({ key: k, p: v / z })).sort((a, b) => b.p - a.p);
}

// Ekranın ortasındaki nesneyi tanır. Dönüş: [{key, p}, ...]
export async function identifyCenter(source, frac = 0.6) {
  await loadClip();
  const sw = source.videoWidth || source.naturalWidth || source.width;
  const sh = source.videoHeight || source.naturalHeight || source.height;
  const s = Math.min(sw, sh) * frac;
  const rect = { x: (sw - s) / 2, y: (sh - s) / 2, w: s, h: s };
  const t0 = performance.now();
  const res = rank(await embedRegion(source, rect), "identify");
  res.ms = Math.round(performance.now() - t0);
  res.rect = rect;
  return res;
}

// Model 1'in kutusunu yalnız verilen sınıflar arasında yeniden sınıflandırır
// (ör. telefon arkası ↔ kumanda karışıklığı). Dönüş: [{key, p}, ...]
export async function classifyBox(source, box, keys) {
  await loadClip();
  const emb = await embedRegion(source, { x: box.originX, y: box.originY, w: box.width, h: box.height });
  const sub = {};
  keys.forEach((k) => (sub[k] = embeds.identify[k]));
  embeds._sub = sub;
  return rank(emb, "_sub");
}

// Telefon kutusu için ekran durumu: {cracked: p, intact: p}
export async function phoneCondition(source, box) {
  await loadClip();
  const r = rank(await embedRegion(source, { x: box.originX, y: box.originY, w: box.width, h: box.height }), "condition");
  const out = {};
  r.forEach(({ key, p }) => (out[key] = p));
  return out;
}
