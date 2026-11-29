// Uyandır — Tara yolu: canlı tespit, doğrulama, röntgen (görsel temsil), kamera, fotoğraf, ortadaki nesneyi tanı, elle ekle.
// Modeller YALNIZCA bu yolda (veya ?warm=1 / Tara kartına odak) dinamik import ile tembel yüklenir (MIMARI_A §1.4).
// Model 1: MediaPipe EfficientDet-Lite0 (COCO) · Model 2: MobileCLIP-S0 (ai.js). Tamamen tarayıcıda, yerel dosyalarla.
// A1 CV düzeltmeleri (letterbox, "none" sınıfı, Model 2 hazır olana dek bekleme, önbellek) davranışı korunarak taşındı.
import { $, icon, esc, toast, DEBUG, REDUCED, store, newItem, addItem, removeItem, getItem, emit, hooks } from "./core.js";
import { COCO_MAP, DEVICES, MANUAL_TYPES } from "./data.js";
import { onWx, wxOnline, identifyModel, renderModelResult, confirmSend, SEND_NOTE } from "./watsonx.js";

let AI = null;                     // ai.js modülü (dinamik)
const clipReady = () => !!(AI && AI.clipReady());

const state = {
  detector: null, mode: null, stream: null, running: false,
  history: [], camCounts: {}, manual: [], removed: {}, firstSeen: {},
  lastVideoTime: -1, lastDetections: [], image: null,
  source: null, kind: null,          // kind: "camera" | "photo" | null
  xray: true, aim: 0,
  prevKeys: new Set(),
  verdicts: [], verifyBusy: false,
  camBusy: false, photoBusy: false, pendingFile: null, active: false,
};
export const models = { det: "idle", clip: "idle" };   // idle | loading | ready | error
const modelListeners = new Set();
export function onModelChange(fn) { modelListeners.add(fn); fn(models); }
function setModel(k, v) { models[k] = v; modelListeners.forEach((fn) => fn(models)); renderStage(); }

const HISTORY = 15;

// ---------- Model yükleme (tek paylaşılan söz) ----------
let detPromise = null, clipPromise = null;
let clipFailed = false;
export function ensureModels() {
  if (!detPromise) {
    setModel("det", "loading");
    detPromise = loadDetector()
      .then(() => { setModel("det", "ready"); startClip().catch(() => {}); if (state.pendingFile) { const f = state.pendingFile; state.pendingFile = null; analyzePhoto(f); } })
      .catch((e) => { console.error("Model 1 yüklenemedi", e); setModel("det", "error"); throw e; });
  }
  return detPromise;
}
function startClip() {
  if (!clipPromise) {
    setModel("clip", "loading");
    clipPromise = import("./ai.js")
      .then((m) => { AI = m; return m.loadClip(); })
      .then(() => setModel("clip", "ready"))
      .catch((e) => { clipFailed = true; setModel("clip", "error"); console.warn("CLIP yüklenemedi", e); throw e; });
  }
  return clipPromise;
}
async function loadDetector() {
  const { ObjectDetector, FilesetResolver } = await import("./vendor/mediapipe/vision_bundle.mjs");
  const vision = await FilesetResolver.forVisionTasks(new URL("./vendor/mediapipe/wasm", import.meta.url).href);
  const opts = (delegate) => ({
    baseOptions: { modelAssetPath: new URL("./vendor/models/efficientdet_lite0.tflite", import.meta.url).href, delegate },
    scoreThreshold: 0.3, maxResults: 10, runningMode: "VIDEO",
    categoryAllowlist: Object.keys(COCO_MAP),
  });
  try { state.detector = await ObjectDetector.createFromOptions(vision, opts("GPU")); }
  catch (e) { console.warn("GPU yok, CPU", e); state.detector = await ObjectDetector.createFromOptions(vision, opts("CPU")); }
  state.mode = "VIDEO";
}
async function setMode(mode) {
  if (state.mode !== mode) { await state.detector.setOptions({ runningMode: mode }); state.mode = mode; }
}

// ---------- Model 2 ile doğrulama (telefon ↔ kumanda; "none" = cihaz değil) ----------
// Model 1 COCO'da olmayan küçük cihazları (kulaklık, şarj aleti, powerbank…) en yakın sınıfa, sıklıkla
// "kumanda", "telefon" veya "fare"ye koyar. Bu kutular Model 2'ye bu türler arasında yeniden sordurulur.
const NEEDS_VERIFY = new Set(["phone", "remote", "mouse"]);
const VERIFY_KEYS = ["phone", "remote", "mouse", "headphones", "charger", "powerbank", "cable", "none"];
const VERIFY_TTL = 3000;
function iou(a, b) {
  const x1 = Math.max(a.originX, b.originX), y1 = Math.max(a.originY, b.originY);
  const x2 = Math.min(a.originX + a.width, b.originX + b.width), y2 = Math.min(a.originY + a.height, b.originY + b.height);
  const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  return inter / (a.width * a.height + b.width * b.height - inter || 1);
}
function findVerdict(box) {
  let best = null, bi = 0.35;
  for (const v of state.verdicts) { const o = iou(v.box, box); if (o > bi) { best = v; bi = o; } }
  return best;
}
// Dönüş: cihaz türü, "pending" (doğrulanıyor) veya null (cihaz değil)
function resolveType(d) {
  const coco = COCO_MAP[d.categories[0].categoryName];
  if (!coco || !NEEDS_VERIFY.has(coco)) return coco || null;
  if (!clipReady()) return clipFailed ? coco : "pending";   // Model 2 hazır değilken ham karar sayılmaz
  const v = findVerdict(d.boundingBox);
  if (v) {
    v.box = d.boundingBox;                                 // bayatken göster, arkada yenile (titreme önlenir)
    const stale = state.source !== state.image && performance.now() - v.t > VERIFY_TTL;
    if (stale && !state.verifyBusy && state.source) verifyBox(state.source, d.boundingBox, coco);
    return v.type;
  }
  if (!state.verifyBusy && state.source) verifyBox(state.source, d.boundingBox, coco);
  return "pending";
}
async function verifyBox(source, box, coco) {
  state.verifyBusy = true;
  try {
    const r = await AI.classifyBox(source, box, VERIFY_KEYS);
    const top = r[0];
    let type = coco;
    if (top.p >= 0.6) type = top.key === "none" ? null : top.key;
    state.verdicts = state.verdicts.filter((v) => performance.now() - v.t < VERIFY_TTL * 3 && iou(v.box, box) <= 0.5);
    state.verdicts.push({ box, type, t: performance.now(), p: top.p });
    if (DEBUG) console.log("VERIFY", coco, "->", type, JSON.stringify(r.slice(0, 3)));
  } catch (e) { console.warn("doğrulama hatası", e); state.verdicts.push({ box, type: coco, t: performance.now() }); }
  state.verifyBusy = false;
}

// ---------- Sahne durumu (boşta / hata / yükleniyor) ----------
let stageCard = null;   // { kind: "idle" | "error", title }
function renderStage() {
  if (!$("#stage")) return;
  const pill = $("#stage-pill"), card = $("#stage-card");
  let pillHtml = "";
  if (state.kind && models.det === "loading") pillHtml = `Yapay zekâ hazırlanıyor, birkaç saniye… <a href="#/sec">Beklemek istemiyorsan listeden seç</a>`;
  else if (state.kind && models.det === "error") pillHtml = `Tanıma şu an çalışmıyor. <a href="#/sec">Listeden seçebilirsin.</a>`;
  if (state.kind && models.det === "error" && $("#hud-txt")) $("#hud-txt").textContent = "Tanıma kapalı · Listeden seçebilirsin";
  else if (state.photoBusy) pillHtml = "Yapay zekâ bakıyor…";
  pill.innerHTML = pillHtml;
  pill.hidden = !pillHtml;

  if (stageCard) {
    card.hidden = false;
    if (stageCard.kind === "error") {
      card.innerHTML = `<div class="sc-ic">${icon("i-camera-off")}</div><h2 id="stage-card-title" tabindex="-1">${esc(stageCard.title)}</h2>
        <p>Sorun değil. Cihazını listeden seçebilir ya da çekmecenin bir fotoğrafını yükleyebilirsin.</p>
        <div class="sc-actions"><a class="btn primary" href="#/sec" data-pick-return>Listeden seç${icon("i-arrow-right")}</a>
        <label class="btn secondary" for="file-input">${icon("i-upload")}Fotoğraf yükle</label></div>
        <p class="sc-help">Kamerayı sonra açmak istersen tarayıcının adres çubuğundaki kilit simgesinden izin verebilirsin.</p>
        <button class="btn link" id="btn-cam-retry">Tekrar dene</button>`;
      card.querySelector("#btn-cam-retry").onclick = () => startCamera();
    } else {
      card.innerHTML = `<div class="sc-ic">${icon("i-scan")}</div><h2>Cihazlarını kameraya göster</h2>
        <p>Birden çok cihazın varsa hepsini birlikte tara. Kamera izni ister; istersen bir fotoğraf da yükleyebilirsin.</p>
        <div class="sc-actions"><button class="btn primary" id="btn-cam-open">${icon("i-camera")}Kamerayı aç</button>
        <label class="btn secondary" for="file-input">${icon("i-upload")}Fotoğraf yükle</label></div>
        <p class="sc-help"><a href="#/sec" data-pick-return>Kamera olmadan: listeden seç</a></p>`;
      card.querySelector("#btn-cam-open").onclick = () => startCamera();
    }
  } else { card.hidden = true; card.innerHTML = ""; }
  updateSourceButtons();
}
function updateSourceButtons() {
  const cam = $("#btn-src-cam"), ph = $("#lbl-src-photo");
  if (!cam) return;
  cam.hidden = state.kind === "camera" || !state.kind;
  ph.hidden = !state.kind;
  ph.lastChild.textContent = state.kind === "photo" ? "Başka fotoğraf" : "Fotoğraf yükle";
  $("#hud").hidden = !state.kind;
  $("#xray-toggle").hidden = !state.kind;
  $("#stage-hint").hidden = !state.kind || state.photoBusy;
}

// ---------- Kamera ----------
export async function startCamera() {
  if (state.camBusy) return;                 // T-10: çift tık koruması
  state.camBusy = true;
  try {
    stopCamera();
    if (state.kind === "photo") resetScan();  // fotoğraftan kameraya geçiş yeni tarama başlatır
    stageCard = null;
    state.kind = "camera";
    $("#hud-txt").textContent = "CANLI · Yapay zekâ cihazında çalışıyor";
    renderStage();
    ensureModels().catch(() => {});
    let stream;
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw Object.assign(new Error("no mediaDevices"), { name: "NotFoundError" });
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false,
      });
    } catch (e) {
      state.kind = null;
      const title = e.name === "NotAllowedError" ? "Kameraya izin verilmedi" : e.name === "NotFoundError" ? "Bu cihazda kamera bulunamadı" : "Kamera açılamadı";
      stageCard = { kind: "error", title };
      renderStage(); renderFound();
      setTimeout(() => $("#stage-card-title")?.focus(), 50);
      return;
    }
    if (!state.active) { stream.getTracks().forEach((t) => t.stop()); return; }   // bu arada sayfadan çıkıldı
    state.stream = stream;
    const video = $("#video");
    video.srcObject = stream;
    try { await video.play(); } catch (e) { console.warn("video.play", e); }
    state.source = video;
    state.running = true;
    renderFound();
    requestAnimationFrame(loop);
  } finally { state.camBusy = false; }
}
export function stopCamera() {
  state.running = false;
  if (state.stream) { state.stream.getTracks().forEach((t) => t.stop()); state.stream = null; }
  const v = $("#video"); if (v) v.srcObject = null;
}
async function loop() {
  if (!state.running || state.kind !== "camera" || state.source !== $("#video")) return;
  const video = $("#video");
  if (state.detector && video.readyState >= 2 && video.currentTime !== state.lastVideoTime) {
    await setMode("VIDEO");
    state.lastVideoTime = video.currentTime;
    const res = state.detector.detectForVideo(video, performance.now());
    state.lastDetections = res.detections || [];
    updateCounts(state.lastDetections);
  }
  draw(video, video.videoWidth, video.videoHeight, state.detector ? state.lastDetections : []);
  requestAnimationFrame(loop);
}

// ---------- Fotoğraf ----------
export async function analyzePhoto(file) {
  const img = new Image();
  img.src = URL.createObjectURL(file);
  try { await img.decode(); }
  catch (e) {                                              // T-11: önceki tarama korunur
    toast("Bu fotoğraf açılamadı. JPG ya da PNG dene (HEIC desteklenmiyor olabilir).", "i-info");
    return;
  }
  stopCamera();
  resetScan();
  stageCard = null;
  state.kind = "photo";
  state.image = img; state.source = img;
  $("#hud-txt").textContent = "FOTOĞRAF · Yapay zekâ cihazında çalışıyor";
  state.photoBusy = true;
  renderStage(); renderFound();
  state.running = true;
  const still = () => {
    if (!state.running || state.source !== img) return;
    draw(img, img.naturalWidth, img.naturalHeight, state.photoBusy ? [] : state.lastDetections);
    requestAnimationFrame(still);
  };
  requestAnimationFrame(still);                            // T-09: fotoğraf hemen görünür
  if (!state.detector) {
    try { await ensureModels(); } catch { state.photoBusy = false; renderStage(); renderFound(); return; }
    if (state.source !== img) return;
  }
  await setMode("IMAGE");
  const dets = state.detector.detect(img).detections || [];
  try {
    await startClip();
    for (const d of dets) {
      const coco = COCO_MAP[d.categories[0].categoryName];
      if (NEEDS_VERIFY.has(coco)) await verifyBox(img, d.boundingBox, coco);
    }
  } catch (e) { console.warn("Model 2 yok, doğrulamasız devam", e); }
  if (state.source !== img) return;
  state.lastDetections = dets;
  state.camCounts = countByType(dets);
  const now = performance.now();
  Object.keys(state.camCounts).forEach((t) => (state.firstSeen[t] = now));
  state.photoBusy = false;
  renderStage(); renderFound();
}

// ---------- Sayım ----------
function countByType(dets) {
  const c = {};
  for (const d of dets) {
    const type = resolveType(d);
    if (type && type !== "pending") c[type] = (c[type] || 0) + 1;
  }
  return c;
}
function updateCounts(dets) {
  state.history.push(countByType(dets));
  if (state.history.length > HISTORY) state.history.shift();
  if (state.history.length < 6) return;
  const types = new Set(state.history.flatMap((h) => Object.keys(h)));
  let changed = false;
  for (const t of types) {
    const vals = state.history.map((h) => h[t] || 0).sort((a, b) => a - b);
    const median = vals[Math.floor(vals.length / 2)];
    if (median > (state.camCounts[t] || 0)) {
      if (!state.camCounts[t]) { state.firstSeen[t] = performance.now(); toast(`${DEVICES[t].name} uyandı`, DEVICES[t].icon); }
      state.camCounts[t] = median;
      changed = true;
    }
  }
  // Telefonun arkası ilk karelerde "kumanda" sanılabilir. Telefon sayılınca, son 8 sn içinde eklenmiş ve artık
  // görüntüde olmayan kumanda aynı nesnenin ilk yanlış tahmini sayılır ve geri alınır.
  const inView = (t) => state.history.slice(-5).some((h) => h[t]);
  if (state.camCounts.phone && state.camCounts.remote && inView("phone") && !inView("remote")
      && state.firstSeen.phone > state.firstSeen.remote && state.firstSeen.phone - state.firstSeen.remote < 8000) {
    delete state.camCounts.remote; delete state.firstSeen.remote;
    state.history.forEach((h) => delete h.remote);
    changed = true;
  }
  if (changed) renderFound();
}

// ---------- Çizim: "röntgen" görsel temsili (cihazın içi görülmez; filtre efekti + nitel bileşen bilgisi) ----------
function draw(source, w, h, dets) {
  const canvas = $("#overlay");
  if (!w || !h) return;
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const ctx = canvas.getContext("2d");
  const shown = Math.min(canvas.clientWidth / w, canvas.clientHeight / h) || 1;
  const k = 1 / shown;
  const t = performance.now();
  ctx.filter = "none";
  ctx.globalAlpha = 1;
  ctx.drawImage(source, 0, 0, w, h);

  const all = dets.map((d) => ({ d, type: resolveType(d) })).filter((b) => b.type);
  const pending = all.filter((b) => b.type === "pending");
  const boxes = all.filter((b) => b.type !== "pending");
  for (const { d } of pending) {
    const { originX: x, originY: y, width: bw, height: bh } = d.boundingBox;
    ctx.save();
    ctx.setLineDash([8 * k, 8 * k]);
    ctx.strokeStyle = "rgba(242,246,248,.7)";
    ctx.lineWidth = 2 * k;
    ctx.strokeRect(x, y, bw, bh);
    ctx.restore();
  }

  if (state.xray && boxes.length) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    for (const { d } of boxes) {
      const { originX: x, originY: y, width: bw, height: bh } = d.boundingBox;
      ctx.rect(x + bw, y, -bw, bh);
    }
    ctx.fillStyle = "rgba(4,8,12,.55)";
    ctx.fill("evenodd");
    ctx.restore();
  }

  for (const { d, type } of boxes) {
    const dev = DEVICES[type];
    const { originX: x, originY: y, width: bw, height: bh } = d.boundingBox;
    const p = REDUCED ? 1 : Math.min(1, (t - (state.firstSeen[type] || t - 1000)) / 600);
    const e = 1 - Math.pow(1 - p, 3);

    if (state.xray) {
      ctx.save();
      const cw = bw * e, ch = bh * e;
      ctx.beginPath();
      ctx.rect(x + (bw - cw) / 2, y + (bh - ch) / 2, cw, ch);
      ctx.clip();
      ctx.filter = "grayscale(1) invert(1) contrast(1.6) brightness(1.1)";
      ctx.drawImage(source, 0, 0, w, h);
      ctx.filter = "none";
      ctx.fillStyle = "rgba(4,40,30,.45)";
      ctx.fillRect(x, y, bw, bh);
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = "rgba(75,227,176,.22)";
      ctx.fillRect(x, y, bw, bh);
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "rgba(75,227,176,.07)";
      for (let ly = y; ly < y + bh; ly += 9 * k) ctx.fillRect(x, ly, bw, 1 * k);
      if (!REDUCED) {                                       // GK S6: hareket azaltmada süpürme yok
        const sy = y + ((t / 2800) % 1) * bh;
        const g = ctx.createLinearGradient(0, sy - 40 * k, 0, sy);
        g.addColorStop(0, "rgba(75,227,176,0)");
        g.addColorStop(1, "rgba(168,245,218,.4)");
        ctx.fillStyle = g;
        ctx.fillRect(x, sy - 40 * k, bw, 40 * k);
      }
      ctx.restore();
    }

    const L = Math.min(bw, bh) * 0.18;
    ctx.save();
    ctx.strokeStyle = "#4BE3B0";
    ctx.lineWidth = 3 * k;
    ctx.lineCap = "round";
    ctx.shadowColor = "#4BE3B0";
    ctx.shadowBlur = 16;
    ctx.beginPath();
    [[x, y, 1, 1], [x + bw, y, -1, 1], [x, y + bh, 1, -1], [x + bw, y + bh, -1, -1]].forEach(([cx, cy, sx, sy]) => {
      ctx.moveTo(cx, cy + sy * L); ctx.lineTo(cx, cy); ctx.lineTo(cx + sx * L, cy);
    });
    ctx.stroke();
    ctx.restore();

    if (state.xray && p > 0.6) drawCard(ctx, dev, d, x, y, bw, bh, w, h, k, t, type);
    if (DEBUG) {
      ctx.fillStyle = "#fff"; ctx.font = `${14 * k}px Inter`;
      ctx.fillText(`${Math.round(d.categories[0].score * 100)}%`, x + 4 * k, y + bh - 6 * k);
    }
  }

  if (state.aim && t - state.aim < 1800) {
    const s = Math.min(w, h) * 0.6, ax = (w - s) / 2, ay = (h - s) / 2;
    const a = 1 - Math.max(0, (t - state.aim - 1200) / 600);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.setLineDash([12 * k, 10 * k]);
    ctx.lineDashOffset = REDUCED ? 0 : -t / 30;
    ctx.strokeStyle = "#F2F6F8";
    ctx.lineWidth = 2 * k;
    ctx.strokeRect(ax, ay, s, s);
    ctx.restore();
  }
}

function drawCard(ctx, dev, d, x, y, bw, bh, w, h, k, t, type) {
  const fs = 17 * k, fsTitle = 16 * k, fsNote = 15 * k, pad = 12 * k, lh = fs * 1.5;   // GK S5: 14 px altı yazı yok
  const rows = dev.xray.slice(0, 3);
  ctx.font = `600 ${fs}px Inter, Segoe UI, sans-serif`;
  let cw = 0;
  rows.forEach((r) => (cw = Math.max(cw, ctx.measureText(`${r.label}   ${r.value}`).width)));
  ctx.font = `700 ${fsTitle}px Inter, Segoe UI, sans-serif`;
  cw = Math.max(cw, ctx.measureText(dev.name.toLocaleUpperCase("tr-TR")).width);
  ctx.font = `500 ${fsNote}px Inter, Segoe UI, sans-serif`;
  if (dev.xrayNote) cw = Math.max(cw, ctx.measureText(dev.xrayNote).width + 20 * k);
  if (dev.xrayNote2) cw = Math.max(cw, ctx.measureText(dev.xrayNote2).width + 20 * k);
  cw += pad * 2 + 8 * k;
  const ch = pad * 2 + fsTitle * 1.6 + rows.length * lh + (dev.xrayNote ? fsNote * 1.8 : 0) + (dev.xrayNote2 ? fsNote * 1.4 : 0);
  let cx, cy;
  if (x + bw + 16 * k + cw < w) { cx = x + bw + 16 * k; cy = y; }
  else if (x - 16 * k - cw > 0) { cx = x - 16 * k - cw; cy = y; }
  else { cx = Math.min(Math.max(8 * k, x), w - cw - 8 * k); cy = y + bh + 12 * k; }
  cy = Math.min(Math.max(8 * k, cy), h - ch - 8 * k);
  const appear = REDUCED ? 1 : Math.min(1, (t - (state.firstSeen[type] || 0) - 360) / 250);
  ctx.save();
  ctx.globalAlpha = Math.max(0, appear);
  ctx.strokeStyle = "rgba(75,227,176,.7)";
  ctx.lineWidth = 1.5 * k;
  ctx.beginPath();
  const fromX = cx > x ? x + bw : x, toX = cx > x ? cx : cx + cw;
  ctx.moveTo(fromX, Math.min(y + 24 * k, y + bh / 2)); ctx.lineTo(toX, cy + 20 * k);
  ctx.stroke();
  ctx.fillStyle = "rgba(11,16,21,.93)";
  roundRect(ctx, cx, cy, cw, ch, 10 * k); ctx.fill();
  ctx.strokeStyle = "rgba(75,227,176,.25)"; ctx.lineWidth = 1 * k; ctx.stroke();
  ctx.fillStyle = "#4BE3B0";
  ctx.fillRect(cx, cy + 10 * k, 3 * k, ch - 20 * k);
  ctx.textBaseline = "top";
  ctx.font = `700 ${fsTitle}px Inter, Segoe UI, sans-serif`;
  ctx.fillText(dev.name.toLocaleUpperCase("tr-TR"), cx + pad + 4 * k, cy + pad);
  let ry = cy + pad + fsTitle * 1.6;
  rows.forEach((r, i) => {
    const ra = REDUCED ? 1 : Math.min(1, (t - (state.firstSeen[type] || 0) - 500 - i * 120) / 200);
    ctx.globalAlpha = Math.max(0, Math.min(appear, ra));
    ctx.font = `500 ${fs}px Inter, Segoe UI, sans-serif`;
    ctx.fillStyle = "#AEBCC6";
    ctx.fillText(r.label, cx + pad + 4 * k, ry);
    ctx.font = `${r.sourced ? 750 : 550} ${fs}px Inter, Segoe UI, sans-serif`;
    ctx.fillStyle = "#F2F6F8";
    const vw = ctx.measureText(r.value).width;
    ctx.fillText(r.value, cx + cw - pad - vw, ry);
    ry += lh;
  });
  if (dev.xrayNote) {
    ctx.globalAlpha = Math.max(0, appear);
    ctx.font = `500 ${fsNote}px Inter, Segoe UI, sans-serif`;
    ctx.fillStyle = "#AEBCC6";
    ctx.beginPath(); ctx.arc(cx + pad + 10 * k, ry + fsNote * 0.75, 6 * k, 0, Math.PI * 2);
    ctx.strokeStyle = "#AEBCC6"; ctx.lineWidth = 1.3 * k; ctx.stroke();
    ctx.fillText("i", cx + pad + 8.6 * k, ry + fsNote * 0.15);
    ctx.fillText(dev.xrayNote, cx + pad + 22 * k, ry + fsNote * 0.15);
    if (dev.xrayNote2) ctx.fillText(dev.xrayNote2, cx + pad + 22 * k, ry + fsNote * 1.55);   // "Miktar model, yıl ve boyuta göre değişir."
  }
  ctx.restore();
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// ---------- Bulunanlar ----------
function currentList() {
  const list = [];
  for (const [type, n] of Object.entries(state.camCounts)) {
    const keep = n - (state.removed[type] || 0);
    for (let i = 0; i < keep; i++) list.push({ type, source: "camera", key: `c-${type}-${i}` });
  }
  state.manual.forEach((m, idx) => list.push({ type: m.type, source: m.source, idx, key: `m-${m.id}`, model: m.model || null }));
  return list;
}
export function scanCount() { return currentList().length; }
function renderFound() {
  const ul = $("#found-list");
  if (!ul) return;
  const list = currentList();
  ul.innerHTML = "";
  if (!list.length) ul.innerHTML = `<li class="empty">${icon("i-scan")}Henüz cihaz bulunmadı</li>`;
  const keys = new Set();
  for (const item of list) {
    const d = DEVICES[item.type];
    keys.add(item.key);
    const li = document.createElement("li");
    if (!state.prevKeys.has(item.key)) li.classList.add("new");
    const src = item.source === "camera" ? "Yapay zekâ buldu" : item.source === "clip" ? "Yapay zekâ tanıdı" : item.source === "watsonx" ? "watsonx tahmini" : "Elle eklendi";
    li.innerHTML = `${icon(d.icon)}<span class="nm">${d.name}${item.model ? ` <small class="mdl">${esc(item.model.label)}</small>` : ""}</span><span class="src">${src}</span>
      <button class="rm" aria-label="${d.name} listeden kaldır">${icon("i-x")}</button>`;
    li.querySelector(".rm").onclick = () => {
      if (item.source === "camera") state.removed[item.type] = (state.removed[item.type] || 0) + 1;
      else state.manual.splice(item.idx, 1);
      renderFound();
      $("#btn-finish-scan").focus();
    };
    ul.appendChild(li);
  }
  const counter = $("#counter");
  if (+counter.textContent !== list.length) {
    counter.textContent = list.length;
    counter.classList.add("bump");
    setTimeout(() => counter.classList.remove("bump"), 300);
  }
  state.prevKeys = keys;
  const btn = $("#btn-finish-scan");
  btn.disabled = list.length === 0;
  btn.innerHTML = list.length ? `${list.length} cihaz için devam et${icon("i-arrow-right")}` : "Önce bir cihaz bulalım";
  let hint;
  if (state.kind === "photo") hint = list.length ? "Eksik varsa elle ekle" : "Bu fotoğrafta cihaz göremedim. Başka fotoğraf dene ya da elle ekle.";
  else hint = list.length ? "Başka cihaz var mı? Kameraya göster" : "Cihazları kameraya göster";
  $("#stage-hint").textContent = hint;
}
let manualId = 0;
export function addManual(type, source = "manual", model = null) {
  state.manual.push({ type, source, id: ++manualId, model });
  renderFound();
}
function renderManualChips() {
  $("#manual-chips").innerHTML = MANUAL_TYPES.map((t) =>
    `<button class="chip" data-t="${t}">${icon("i-plus")}${DEVICES[t].name}</button>`).join("") +
    `<a class="chip link" href="#/sec" data-pick-return>${icon("i-grid")}Listeden seç</a>`;
  $("#manual-chips").querySelectorAll("button.chip").forEach((b) => (b.onclick = () => addManual(b.dataset.t)));
}
export function resetScan() {
  stopCamera();
  Object.assign(state, { history: [], camCounts: {}, manual: [], removed: {}, firstSeen: {}, lastDetections: [], lastVideoTime: -1,
    verdicts: [], verifyBusy: false, kind: null, source: null, image: null, photoBusy: false });
  state.prevKeys = new Set();
  scanMap.clear();
  if ($("#ai-result")) $("#ai-result").innerHTML = "";
  if ($("#wx-result")) $("#wx-result").innerHTML = "";
  const c = $("#overlay"); if (c) c.getContext("2d").clearRect(0, 0, c.width, c.height);
  renderFound();
}

// ---------- Model 2: ortadaki nesneyi tanı ----------
async function identify() {
  const src = state.source;
  const box = $("#ai-result");
  if (!src) { box.innerHTML = `<div>Önce kamerayı aç ya da bir fotoğraf yükle.</div>`; return; }
  const btn = $("#btn-identify");
  btn.disabled = true;
  state.aim = performance.now();
  box.innerHTML = `<div>Yapay zekâ bakıyor…</div>`;
  try {
    await ensureModels(); await startClip();
    const res = await AI.identifyCenter(src);
    const top = res[0];
    const pct = (p) => `%${Math.round(p * 100)}`;
    const cands = res.filter((r) => r.key !== "none" && DEVICES[r.key]).slice(0, 3);
    const margin = top.p - (res[1] ? res[1].p : 0);
    if (top.key !== "none" && DEVICES[top.key] && top.p >= 0.55 && margin >= 0.25) {
      const name = DEVICES[top.key].name;
      if (currentList().some((i) => i.type === top.key)) {      // T-05: tekrar eklemesin
        box.innerHTML = `<div><b>${name}</b> zaten listede.</div>
          <div class="alts"><button class="chip" data-t="${top.key}">${icon("i-plus")}Yine de bir ${name.toLocaleLowerCase("tr-TR")} daha ekle</button></div>`;
        box.querySelector(".chip").onclick = () => { addManual(top.key, "clip"); box.innerHTML = ""; $("#btn-finish-scan").focus(); };
      } else {
        addManual(top.key, "clip");
        toast(`${name} uyandı`, DEVICES[top.key].icon);
        box.innerHTML = `<div><b>${name}</b> olarak tanındı ve eklendi.</div>
          <div class="why">Güven ${pct(top.p)} · ${res.ms} ms · görsel-dil modeli (MobileCLIP)</div>`;
      }
    } else {
      box.innerHTML = `<div>Emin olamadım. En yakın tahminler:</div>
        <div class="alts">${cands.map((c) => `<button class="chip" data-t="${c.key}">${icon("i-plus")}${DEVICES[c.key].name} ${pct(c.p)}</button>`).join("")}</div>
        <div class="why">Nesneyi ekranın ortasına, yakına tut.</div>`;
      box.querySelectorAll(".chip").forEach((b) => (b.onclick = () => { addManual(b.dataset.t); box.innerHTML = ""; $("#btn-finish-scan").focus(); }));
    }
  } catch (e) {
    console.error(e);
    box.innerHTML = `<div>İkinci model yüklenemedi. Elle ekleyebilirsin.</div>`;
  }
  btn.disabled = false;
  $("#btn-finish-scan").focus();                              // T-02: Enter ana butona gitsin
}

// ---------- watsonx: marka/model tahmini (yalnızca düğmeye basınca gönderilir) ----------
async function wxIdentify() {
  const box = $("#wx-result"), btn = $("#btn-wx-identify");
  if (!state.source) { box.innerHTML = `<div>Önce kamerayı aç ya da bir fotoğraf yükle.</div>`; return; }
  btn.disabled = true;
  if (!(await confirmSend(box))) { btn.disabled = false; btn.focus(); return; }
  box.innerHTML = `<div>watsonx'e gönderildi, model tahmin ediliyor…</div>`;
  try {
    const res = await identifyModel(state.source);
    renderModelResult(box, res, { onApply: (info, type) => {
      addManual(type, "watsonx", info);
      toast(`${DEVICES[type].name} eklendi (${info.label})`, DEVICES[type].icon);
      box.innerHTML = ""; $("#btn-finish-scan").focus();
    } });
  } catch (e) {
    console.warn("watsonx", e);
    box.innerHTML = `<div>watsonx'e ulaşılamadı (${esc(e.message || "hata")}). Yerel tanıma ve elle ekleme çalışmaya devam eder.</div>`;
  }
  btn.disabled = false;
}

// ---------- Sepete aktarım (tarama partisi → Karar) ----------
const scanMap = new Map();    // tarama anahtarı → sepet uid (geri dönüşte cevaplar korunur, T-06)
function snapshot() {
  const src = state.source;
  if (!src) return null;
  const w = src.videoWidth || src.naturalWidth, h = src.videoHeight || src.naturalHeight;
  if (!w) return null;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  c.getContext("2d").drawImage(src, 0, 0, w, h);
  return c;
}
export function scanToBasket() {
  const list = currentList();
  const keys = new Set(list.map((i) => i.key));
  for (const [key, uid] of scanMap) {
    const it = getItem(uid);
    if (!keys.has(key) || !it || it.type !== list.find((l) => l.key === key)?.type) {
      if (it && !it.inPlan) removeItem(uid);
      scanMap.delete(key);
    }
  }
  const uids = [];
  for (const l of list) {
    let it = scanMap.has(l.key) && getItem(scanMap.get(l.key));
    if (!it) { it = addItem(newItem(l.type, l.source, { scanKey: l.key, model: l.model || null })); scanMap.set(l.key, it.uid); }
    uids.push(it.uid);
  }
  store.review = uids;
  // Model 2: telefon ekranı ipucu (yalnız kameranın kutuladığı telefonlar; karar değil öneri)
  const snap = snapshot();
  const phoneBoxes = state.lastDetections.filter((d) => resolveType(d) === "phone");
  if (snap && phoneBoxes.length && clipReady()) {
    const phones = uids.map(getItem).filter((i) => i.type === "phone" && i.via === "camera");
    (async () => {
      for (let i = 0; i < Math.min(phones.length, phoneBoxes.length); i++) {
        try {
          const c = await AI.phoneCondition(snap, phoneBoxes[i].boundingBox);
          if (c.cracked > 0.85) { phones[i].hint = "Ekranda çatlak olabilir, kontrol et"; emit(); }
        } catch (e) { console.warn(e); }
      }
    })();
  }
  emit();
  return uids;
}

// ---------- Sayfa giriş/çıkış ----------
let bound = false;
function bindOnce() {
  if (bound) return; bound = true;
  renderManualChips();
  $("#btn-identify").onclick = identify;
  $("#btn-wx-identify").onclick = wxIdentify;
  $("#wx-send-note").textContent = SEND_NOTE;
  onWx(() => { const on = wxOnline(); $("#btn-wx-identify").hidden = !on; $("#wx-send-note").hidden = !on; });
  $("#btn-src-cam").onclick = () => startCamera();
  $("#btn-finish-scan").onclick = () => { if (scanCount()) { scanToBasket(); location.hash = "#/karar"; } };
  $("#xray-toggle").onclick = (e) => {
    state.xray = !state.xray;
    const b = e.currentTarget;
    b.setAttribute("aria-pressed", state.xray);
    b.querySelector("span").textContent = `Röntgen görünümü: ${state.xray ? "Açık" : "Kapalı"}`;
  };
  $("#file-input").onchange = (e) => {
    const f = e.target.files[0]; e.target.value = "";
    if (!f) return;
    if (!location.hash.startsWith("#/tara")) location.hash = "#/tara";
    analyzePhoto(f);
  };
}
// opts.camera: kullanıcı hareketiyle geldiyse kamerayı hemen aç
export function enterScan(opts = {}) {
  bindOnce();
  state.active = true;
  if (store.scanConsumed) { resetScan(); store.scanConsumed = false; }
  ensureModels().catch(() => {});
  if (opts.camera) { startCamera(); return; }
  if (state.kind === "camera") { startCamera(); return; }       // geri dönüşte kamera kaldığı yerden
  if (state.kind === "photo" && state.image) {                   // T-06: aynı fotoğrafa dön
    state.source = state.image; state.running = true;
    const img = state.image;
    const still = () => { if (!state.running || state.source !== img) return; draw(img, img.naturalWidth, img.naturalHeight, state.photoBusy ? [] : state.lastDetections); requestAnimationFrame(still); };
    requestAnimationFrame(still);
  } else if (!state.kind && !stageCard) stageCard = { kind: "idle" };
  renderStage(); renderFound();
}
export function leaveScan() {
  state.active = false;
  stopCamera();
  state.running = false;
  if (stageCard && stageCard.kind === "error") stageCard = null;
}
export async function loadDemoPhoto(name) {
  const r = await fetch(name).catch(() => null);
  if (!r || !r.ok) return false;
  await analyzePhoto(await r.blob());
  return true;
}
export function scanDebugState() { return { counts: state.camCounts, n: scanCount(), kind: state.kind, busy: state.photoBusy }; }
export async function identifyNow() { return identify(); }
