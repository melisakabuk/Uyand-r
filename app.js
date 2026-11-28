// Uyandır v2 — ana uygulama. Tüm yapay zekâ çıkarımı tarayıcıda, yerel modellerle çalışır.
// Model 1: MediaPipe EfficientDet-Lite0 (canlı nesne tespiti, COCO)
// Model 2: MobileCLIP-S0 (ai.js; ortadaki nesneyi tanıma + telefon ekranı ipucu)
import { ObjectDetector, FilesetResolver } from "./vendor/mediapipe/vision_bundle.mjs";
import { loadClip, clipReady, identifyCenter, phoneCondition, classifyBox } from "./ai.js";
import {
  COCO_MAP, DEVICES, MANUAL_TYPES, WIPE_STEPS, WIPE_LINKS, TAGS, SCHOOL_SAMPLE, MY_CLASS,
} from "./data.js";

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
const DEBUG = params.has("debug");
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const icon = (id, cls = "ic") => `<svg class="${cls}"><use href="#${id}"/></svg>`;

const state = {
  detector: null, mode: null, stream: null, running: false,
  history: [], camCounts: {}, manual: [], removed: {}, firstSeen: {},
  devices: [], lastVideoTime: -1, lastDetections: [], image: null,
  source: null,            // aktif görüntü kaynağı (video veya img)
  xray: true, aim: 0,      // aim: ortadaki nesne tanıma çerçevesinin gösterim zamanı
  prevKeys: new Set(),
  verdicts: [],           // Model 2 doğrulamaları: {box, type, t}
  verifyBusy: false,
};
const HISTORY = 15;

// ---------- Model 2 ile doğrulama (telefon ↔ kumanda karışıklığı) ----------
// Model 1 telefonun arkasını sıkça "kumanda" sanıyor. Bu sınıflardaki kutular Model 2'ye
// yeniden sordurulur; sonuç kutu takibiyle önbelleğe alınır.
const NEEDS_VERIFY = new Set(["phone", "remote"]);
const VERIFY_KEYS = ["phone", "remote", "none"];   // telefon ↔ kumanda; "none" = cihaz değil
const VERIFY_TTL = 3000;
let clipFailed = false;   // Model 2 yüklenemezse Model 1'in kararına dönülür
function startClip() {
  return loadClip().catch((e) => { clipFailed = true; console.warn("CLIP yüklenemedi", e); throw e; });
}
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
    // bayatken göster, arkada yenile (kesik çizgi titremesini önler)
    v.box = d.boundingBox;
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
    const r = await classifyBox(source, box, VERIFY_KEYS);
    const top = r[0];
    let type = coco;                                   // emin değilse Model 1'in kararı kalır
    if (top.p >= 0.6) type = top.key === "none" ? null : top.key;   // null = cihaz değil, sayılmaz
    state.verdicts = state.verdicts.filter((v) => performance.now() - v.t < VERIFY_TTL * 3 && iou(v.box, box) <= 0.5);
    state.verdicts.push({ box, type, t: performance.now(), p: top.p });
    if (DEBUG) console.log("VERIFY", coco, "->", type, JSON.stringify(r.slice(0, 3)));
  } catch (e) { console.warn("doğrulama hatası", e); state.verdicts.push({ box, type: coco, t: performance.now() }); }
  state.verifyBusy = false;
}

// ---------- Model 1 ----------
async function loadDetector() {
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

// ---------- Ekranlar ----------
const ORDER = ["scan", "review", "result"];
function show(name) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
  $(`#screen-${name}`).classList.add("active");
  document.body.classList.toggle("at-home", name === "home");
  const idx = ORDER.indexOf(name);
  document.querySelectorAll("#steps li[data-step]").forEach((li) => {
    const i = ORDER.indexOf(li.dataset.step);
    li.classList.toggle("on", i === idx);
    li.classList.toggle("done", i < idx);
    li.querySelector(".num").innerHTML = i < idx ? icon("i-check") : i + 1;
  });
  if (name !== "scan") stopCamera();
}
function toast(msg, ic = "i-check") {
  const t = $("#toast");
  t.innerHTML = `${icon(ic)}<span>${msg}</span>`;
  t.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove("show"), 2200);
}

// ---------- Kamera ----------
async function startCamera(reset = true) {
  if (reset) resetScan(); else stopCamera();
  show("scan");
  $("#hud-txt").textContent = "CANLI · Yapay zekâ cihazında çalışıyor";
  try {
    state.stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false,
    });
  } catch (e) {
    toast("Kameraya erişilemedi. Fotoğraf yükleyebilirsin.", "i-info");
    show("home");
    return;
  }
  const video = $("#video");
  video.srcObject = state.stream;
  await video.play();
  await setMode("VIDEO");
  state.source = video;
  state.running = true;
  renderFound();
  requestAnimationFrame(loop);
}
function stopCamera() {
  state.running = false;
  if (state.stream) { state.stream.getTracks().forEach((t) => t.stop()); state.stream = null; }
}
function loop() {
  if (!state.running || state.source !== $("#video")) return;
  const video = $("#video");
  if (video.readyState >= 2 && video.currentTime !== state.lastVideoTime) {
    state.lastVideoTime = video.currentTime;
    const res = state.detector.detectForVideo(video, performance.now());
    state.lastDetections = res.detections || [];
    updateCounts(state.lastDetections);
  }
  draw(video, video.videoWidth, video.videoHeight, state.lastDetections);
  requestAnimationFrame(loop);
}

// ---------- Fotoğraf ----------
async function analyzePhoto(file) {
  if (!state.detector) { toast("Yapay zekâ henüz hazır değil.", "i-info"); return; }
  resetScan();
  const img = new Image();
  img.src = URL.createObjectURL(file);
  await img.decode();
  state.image = img;
  state.source = img;
  await setMode("IMAGE");
  const dets = state.detector.detect(img).detections || [];
  state.lastDetections = dets;
  try {
    await startClip();
    for (const d of dets) {
      const coco = COCO_MAP[d.categories[0].categoryName];
      if (NEEDS_VERIFY.has(coco)) await verifyBox(img, d.boundingBox, coco);
    }
  } catch (e) { console.warn("Model 2 yok, doğrulamasız devam", e); }
  state.camCounts = countByType(dets);
  const now = performance.now();
  Object.keys(state.camCounts).forEach((t) => (state.firstSeen[t] = now));
  show("scan");
  $("#hud-txt").textContent = "FOTOĞRAF · Yapay zekâ cihazında çalışıyor";
  renderFound();
  state.running = true;
  const still = () => {
    if (!state.running || state.source !== img) return;
    draw(img, img.naturalWidth, img.naturalHeight, dets);
    requestAnimationFrame(still);
  };
  requestAnimationFrame(still);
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
  if (changed) renderFound();
}

// ---------- Çizim: röntgen v2 ----------
function draw(source, w, h, dets) {
  const canvas = $("#overlay");
  if (!w || !h) return;
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const ctx = canvas.getContext("2d");
  const shown = Math.min(canvas.clientWidth / w, canvas.clientHeight / h) || 1;
  const k = 1 / shown;                       // görünür piksel -> canvas pikseli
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
    // 1) dış alanı karart
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    for (const { d } of boxes) {
      const { originX: x, originY: y, width: bw, height: bh } = d.boundingBox;
      ctx.rect(x + bw, y, -bw, bh);         // ters yön → delik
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
      // 2) kutu içi röntgen: ortadan açılır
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
      ctx.fillStyle = "rgba(75,227,176,.10)";
      for (let ly = y; ly < y + bh; ly += 6 * k) ctx.fillRect(x, ly, bw, 1 * k);
      const sy = y + ((t / 1400) % 1) * bh;
      const g = ctx.createLinearGradient(0, sy - 40 * k, 0, sy);
      g.addColorStop(0, "rgba(75,227,176,0)");
      g.addColorStop(1, "rgba(75,227,176,.55)");
      ctx.fillStyle = g;
      ctx.fillRect(x, sy - 40 * k, bw, 40 * k);
      ctx.restore();
    }

    // 3) köşe braketleri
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

  // ortadaki nesne tanıma çerçevesi
  if (state.aim && t - state.aim < 1800) {
    const s = Math.min(w, h) * 0.6, ax = (w - s) / 2, ay = (h - s) / 2;
    const a = 1 - Math.max(0, (t - state.aim - 1200) / 600);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.setLineDash([12 * k, 10 * k]);
    ctx.lineDashOffset = -t / 30;
    ctx.strokeStyle = "#F2F6F8";
    ctx.lineWidth = 2 * k;
    ctx.strokeRect(ax, ay, s, s);
    ctx.restore();
  }
}

function drawCard(ctx, dev, d, x, y, bw, bh, w, h, k, t, type) {
  const fs = 17 * k, fsTitle = 15 * k, fsNote = 13.5 * k, pad = 12 * k, lh = fs * 1.5;
  const rows = dev.xray.slice(0, 3);
  ctx.font = `600 ${fs}px Inter, Segoe UI, sans-serif`;
  let cw = 0;
  rows.forEach((r) => (cw = Math.max(cw, ctx.measureText(`${r.label}   ${r.value}`).width)));
  ctx.font = `500 ${fsNote}px Inter, Segoe UI, sans-serif`;
  if (dev.xrayNote) cw = Math.max(cw, ctx.measureText(dev.xrayNote).width + 20 * k);
  cw += pad * 2 + 8 * k;
  const ch = pad * 2 + fsTitle * 1.6 + rows.length * lh + (dev.xrayNote ? fsNote * 1.8 : 0);
  // konum: sağda yer varsa sağ, yoksa sol, yoksa alt
  let cx, cy;
  if (x + bw + 16 * k + cw < w) { cx = x + bw + 16 * k; cy = y; }
  else if (x - 16 * k - cw > 0) { cx = x - 16 * k - cw; cy = y; }
  else { cx = Math.min(Math.max(8 * k, x), w - cw - 8 * k); cy = y + bh + 12 * k; }
  cy = Math.min(Math.max(8 * k, cy), h - ch - 8 * k);
  const appear = REDUCED ? 1 : Math.min(1, (t - (state.firstSeen[type] || 0) - 360) / 250);
  ctx.save();
  ctx.globalAlpha = Math.max(0, appear);
  // bağlantı çizgisi
  ctx.strokeStyle = "rgba(75,227,176,.7)";
  ctx.lineWidth = 1.5 * k;
  ctx.beginPath();
  const fromX = cx > x ? x + bw : x, toX = cx > x ? cx : cx + cw;
  ctx.moveTo(fromX, Math.min(y + 24 * k, y + bh / 2)); ctx.lineTo(toX, cy + 20 * k);
  ctx.stroke();
  // kart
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
  state.manual.forEach((m, idx) => list.push({ type: m.type, source: m.source, idx, key: `m-${m.id}` }));
  return list;
}
function renderFound() {
  const ul = $("#found-list");
  const list = currentList();
  ul.innerHTML = "";
  if (!list.length) ul.innerHTML = `<li class="empty">${icon("i-phone")}Henüz uyanan cihaz yok</li>`;
  const keys = new Set();
  for (const item of list) {
    const d = DEVICES[item.type];
    keys.add(item.key);
    const li = document.createElement("li");
    if (!state.prevKeys.has(item.key)) li.classList.add("new");
    const src = item.source === "camera" ? "Yapay zekâ buldu" : item.source === "clip" ? "Yapay zekâ tanıdı" : "Elle eklendi";
    li.innerHTML = `${icon(d.icon)}<span class="nm">${d.name}</span><span class="src">${src}</span>
      <button class="rm" aria-label="${d.name} listeden kaldır">${icon("i-x")}</button>`;
    li.querySelector(".rm").onclick = () => {
      if (item.source === "camera") state.removed[item.type] = (state.removed[item.type] || 0) + 1;
      else state.manual.splice(item.idx, 1);
      renderFound();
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
  btn.innerHTML = list.length ? `${list.length} cihaz için karar ver${icon("i-arrow-right")}` : "Önce bir cihaz bulalım";
  $("#stage-hint").textContent = list.length ? "Başka cihaz var mı? Kameraya göster" : "Cihazları kameraya göster";
}
let manualId = 0;
function addManual(type, source = "manual") {
  state.manual.push({ type, source, id: ++manualId });
  renderFound();
}
function renderManualChips() {
  $("#manual-chips").innerHTML = MANUAL_TYPES.map((t) =>
    `<button class="chip" data-t="${t}">${icon("i-plus")}${DEVICES[t].name}</button>`).join("");
  $("#manual-chips").querySelectorAll(".chip").forEach((b) => (b.onclick = () => addManual(b.dataset.t)));
}
function resetScan() {
  stopCamera();
  Object.assign(state, { history: [], camCounts: {}, manual: [], removed: {}, firstSeen: {}, lastDetections: [], lastVideoTime: -1, verdicts: [], verifyBusy: false });
  state.prevKeys = new Set();
  $("#ai-result").innerHTML = "";
  renderFound();
}

// ---------- Model 2: ortadaki nesneyi tanı ----------
async function identify() {
  const src = state.source;
  if (!src) return;
  const btn = $("#btn-identify");
  const box = $("#ai-result");
  btn.disabled = true;
  state.aim = performance.now();
  box.innerHTML = `<div>Yapay zekâ bakıyor…</div>`;
  try {
    const res = await identifyCenter(src);
    const top = res[0];
    const pct = (p) => `%${Math.round(p * 100)}`;
    const cands = res.filter((r) => r.key !== "none" && DEVICES[r.key]).slice(0, 3);
    const margin = top.p - (res[1] ? res[1].p : 0);
    if (top.key !== "none" && DEVICES[top.key] && top.p >= 0.55 && margin >= 0.25) {
      addManual(top.key, "clip");
      toast(`${DEVICES[top.key].name} uyandı`, DEVICES[top.key].icon);
      box.innerHTML = `<div><b>${DEVICES[top.key].name}</b> olarak tanındı ve eklendi.</div>
        <div class="why">Güven ${pct(top.p)} · ${res.ms} ms · görsel-dil modeli (MobileCLIP)</div>`;
    } else {
      box.innerHTML = `<div>Emin olamadım. En yakın tahminler:</div>
        <div class="alts">${cands.map((c) => `<button class="chip" data-t="${c.key}">${icon("i-plus")}${DEVICES[c.key].name} ${pct(c.p)}</button>`).join("")}</div>
        <div class="why">Nesneyi ekranın ortasına, yakına tut.</div>`;
      box.querySelectorAll(".chip").forEach((b) => (b.onclick = () => { addManual(b.dataset.t); box.innerHTML = ""; }));
    }
  } catch (e) {
    console.error(e);
    box.innerHTML = `<div>İkinci model yüklenemedi. Elle ekleyebilirsin.</div>`;
  }
  btn.disabled = false;
}

// ---------- Karar ----------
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
function toReview() {
  const snap = snapshot();
  const phoneBoxes = state.lastDetections.filter((d) => resolveType(d) === "phone");
  state.devices = currentList().map((it, i) => ({ id: i, type: it.type, source: it.source, works: null, wiped: null, hint: null }));
  renderRows();
  show("review");
  // Model 2: telefon ekranı ipucu (yalnız kameranın kutuladığı telefonlar)
  if (snap && phoneBoxes.length) {
    const phones = state.devices.filter((d) => d.type === "phone" && d.source === "camera");
    (async () => {
      for (let i = 0; i < Math.min(phones.length, phoneBoxes.length); i++) {
        try {
          const c = await phoneCondition(snap, phoneBoxes[i].boundingBox);
          // Yalnız güçlü çatlak ipucu gösterilir; "sağlam" ipucu ekran olmayan görüntüde de çıktığı için kaldırıldı (CV §1.3).
          if (c.cracked > 0.85) phones[i].hint = `Ekranda çatlak olabilir, kontrol et`;
          if (phones[i].hint) updateRow(phones[i], false);
        } catch (e) { console.warn(e); }
      }
    })();
  }
}
function route(dev) {
  const d = DEVICES[dev.type];
  if (dev.works === null || (d.hasData && dev.wiped === null)) return null;
  return { kind: dev.works === "evet" ? "donate" : "recycle", needWipe: d.hasData && dev.wiped === "hayır", hasData: d.hasData };
}
function wipeHtml(extra = "") {
  return `<details><summary>Veri nasıl silinir? (${WIPE_STEPS.length} adım)</summary>
    <ol>${WIPE_STEPS.map((s) => `<li>${s}</li>`).join("")}</ol>
    ${extra}<div>${WIPE_LINKS.map((l) => `<a href="${l.url}" target="_blank" rel="noopener">${l.label}</a>`).join(" · ")}</div></details>`;
}
function routeHtml(dev) {
  const r = route(dev);
  if (!r) return `<div class="route pending">Bekliyor…</div>`;
  const shield = r.needWipe ? `<span class="badge">${icon("i-shield")}Önce veriyi sil</span>` : "";
  if (r.kind === "donate") {
    if (!r.hasData) return `<div class="route donate"><div class="rt">${icon("i-heart")}Yeniden kullanıma</div>Çekmecede değil, kullanımda olmalı.</div>`;
    return `<div class="route donate"><div class="rt">${icon("i-heart")}Bağışa hazır</div>
      ${r.needWipe ? "Verini sildikten sonra bir öğrenciye ulaşabilir." : "Bir öğrencinin işine yarayabilir."}
      ${shield}${r.needWipe ? wipeHtml() : ""}</div>`;
  }
  return `<div class="route recycle"><div class="rt">${icon("i-recycle")}Lisanslı geri dönüşüme</div>
    ${r.needWipe ? "" : "Değerli metaller geri kazanılır, zararlı maddeler doğaya karışmaz."}
    ${shield}${r.needWipe ? wipeHtml("<div>Cihaz açılmıyorsa SIM ve hafıza kartını çıkar; teslim ederken veri güvenliğini sor.</div>") : ""}</div>`;
}
function seg(dev, field, label) {
  return `<div class="q"><label>${label}</label><div class="seg" role="radiogroup" aria-label="${label}">${["evet", "hayır"].map((o) =>
    `<button role="radio" aria-checked="${dev[field] === o}" data-f="${field}" data-v="${o}" class="${dev[field] === o ? "sel" : ""}">${icon("i-check")}${o === "evet" ? "Evet" : "Hayır"}</button>`).join("")}</div></div>`;
}
function rowInner(dev) {
  const d = DEVICES[dev.type];
  return `<div><div class="dname">${icon(d.icon)}${d.name}</div>
      ${dev.hint ? `<div class="hint">${icon("i-sparkle")}${dev.hint}</div>` : ""}</div>
    ${seg(dev, "works", "Çalışıyor mu?")}
    ${d.hasData ? seg(dev, "wiped", "Veriler silindi mi?") : `<div class="q"><label>&nbsp;</label><span class="na">Veri taşımaz</span></div>`}
    ${routeHtml(dev)}`;
}
function updateRow(dev, animate = true) {
  const el = document.querySelector(`.row[data-id="${dev.id}"]`);
  const wasAwake = el.classList.contains("awake");
  const open = [...el.querySelectorAll("details")].some((x) => x.open);
  el.innerHTML = rowInner(dev);
  if (open) el.querySelectorAll("details").forEach((x) => (x.open = true));
  const awake = !!route(dev);
  el.classList.toggle("awake", awake);
  el.classList.toggle("sleeping", !awake);
  if (awake && !wasAwake && animate) { el.classList.remove("awake-now"); void el.offsetWidth; el.classList.add("awake-now"); }
  bindRow(el, dev);
  updateReviewMeta();
}
function bindRow(el, dev) {
  el.querySelectorAll(".seg button").forEach((b) => (b.onclick = () => { dev[b.dataset.f] = b.dataset.v; updateRow(dev); }));
}
function renderRows() {
  const box = $("#rows");
  box.innerHTML = "";
  for (const dev of state.devices) {
    const el = document.createElement("div");
    el.className = "row sleeping";
    el.dataset.id = dev.id;
    el.innerHTML = rowInner(dev);
    box.appendChild(el);
    bindRow(el, dev);
  }
  updateReviewMeta();
}
function updateReviewMeta() {
  const n = state.devices.length, k = state.devices.filter(route).length;
  $("#progress").textContent = `${k} / ${n} hazır`;
  const btn = $("#btn-to-result");
  btn.disabled = k < n;
  btn.innerHTML = k < n ? `Sonucu gör · ${n - k} cihaz kaldı` : `Sonucu gör${icon("i-arrow-right")}`;
  const kinds = new Set(state.devices.map((d) => route(d)?.kind).filter(Boolean));
  $("#review-tags").innerHTML = [kinds.has("donate") && TAGS.donate, kinds.has("recycle") && TAGS.recycle]
    .filter(Boolean).map((t) => `<span class="datatag">${icon("i-info")}${t}</span>`).join("");
}

// ---------- Sonuç ----------
function countUp(el, to, ms = 900, fmt = (v) => v, delay = 0) {
  if (REDUCED) { el.textContent = fmt(to); return; }
  el.textContent = fmt(0);
  setTimeout(() => {
    const t0 = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(Math.round(to * e));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, delay);
}
function toResult() {
  const donate = state.devices.filter((d) => route(d).kind === "donate");
  const recycle = state.devices.filter((d) => route(d).kind === "recycle");
  const total = state.devices.length;
  const names = (arr) => arr.map((d) => DEVICES[d.type].name).join(" · ") || "—";
  $("#res-split").textContent = `${donate.length} cihaz ikinci hayata, ${recycle.length} cihaz lisanslı geri dönüşüme yönlendirildi.`;
  $("#kpi-donate").className = "kpi donate";
  $("#kpi-donate").innerHTML = `<div class="kh">${icon("i-heart")}İkinci hayat</div><div class="kn" id="kn-d">0</div>
    <div class="kl">${names(donate)}</div><span class="datatag">${icon("i-info")}${TAGS.donate}</span>`;
  $("#kpi-recycle").className = "kpi";
  $("#kpi-recycle").innerHTML = `<div class="kh">${icon("i-recycle")}Güvenli geri dönüşüm</div><div class="kn" id="kn-r">0</div>
    <div class="kl">${names(recycle)}</div><span class="datatag">${icon("i-info")}${TAGS.recycle}</span>`;
  const phones = state.devices.filter((d) => d.type === "phone").length;
  $("#kpi-metal").className = "kpi";
  $("#kpi-metal").innerHTML = phones
    ? `<div class="kh">${icon("i-gem")}Çekmecedeki küçük maden</div>
       <div class="kn sm">≈<span id="kn-au">0</span> mg altın</div><div class="kn sm">≈<span id="kn-ag">0</span> mg gümüş</div>
       <span class="datatag">${icon("i-info")}${phones} telefon × bir örnek telefondaki değer (Plymouth Üniv., 2019)</span>`
    : `<div class="kh">${icon("i-gem")}Çekmecedeki küçük maden</div>
       <div class="kl">Rakamlı metal değeri şimdilik yalnızca telefon için kaynaklı olarak gösteriliyor.</div>`;
  show("result");
  countUp($("#res-total"), total, 900);
  countUp($("#kn-d"), donate.length, 700, undefined, 300);
  countUp($("#kn-r"), recycle.length, 700, undefined, 450);
  if (phones) { countUp($("#kn-au"), phones * 36, 900, undefined, 600); countUp($("#kn-ag"), phones * 90, 900, undefined, 600); }
  renderBoard(total);
}
function renderBoard(add) {
  const ol = $("#board");
  const before = [...SCHOOL_SAMPLE].sort((a, b) => b.count - a.count);
  const after = SCHOOL_SAMPLE.map((r) => ({ ...r, count: r.count + (r.cls === MY_CLASS ? add : 0) })).sort((a, b) => b.count - a.count);
  const max = Math.max(...after.map((r) => r.count));
  const rankBefore = before.findIndex((r) => r.cls === MY_CLASS), rankAfter = after.findIndex((r) => r.cls === MY_CLASS);
  const li = (r) => `<li data-cls="${r.cls}" class="${r.cls === MY_CLASS ? "me" : ""}"><span>${r.cls}${r.cls === MY_CLASS ? " (sınıfın)" : ""}</span>
      <span class="bar"><i style="width:${(r.count / max) * 100}%"></i></span><span class="cnt">${r.count}</span></li>`;
  ol.innerHTML = before.map(li).join("");
  $("#board-note").textContent = "";
  setTimeout(() => {
    const tops = {};
    ol.querySelectorAll("li").forEach((el) => (tops[el.dataset.cls] = el.getBoundingClientRect().top));
    ol.innerHTML = after.map(li).join("");
    const me = ol.querySelector("li.me");
    me.querySelector(".cnt").innerHTML = `${after[rankAfter].count}<span class="plus">+${add}</span>`;
    const bar = me.querySelector(".bar > i"), target = bar.style.width;
    bar.style.width = `${(before[rankBefore].count / max) * 100}%`;
    ol.querySelectorAll("li").forEach((el) => {
      const dy = tops[el.dataset.cls] - el.getBoundingClientRect().top;
      if (dy && !REDUCED) { el.style.transition = "none"; el.style.transform = `translateY(${dy}px)`; }
    });
    requestAnimationFrame(() => requestAnimationFrame(() => {
      ol.querySelectorAll("li").forEach((el) => { el.style.transition = ""; el.style.transform = ""; });
      bar.style.width = target;
    }));
    const up = rankBefore - rankAfter;
    $("#board-note").textContent = up > 0 ? `Sınıfın ${up} basamak yükseldi.` : `Sınıfına ${add} cihaz eklendi.`;
  }, 1100);
}

// ---------- Olaylar ----------
$("#btn-start").onclick = () => { if (!state.detector) { toast("Yapay zekâ henüz hazır değil.", "i-info"); return; } startCamera(); };
$("#file-input").onchange = (e) => { const f = e.target.files[0]; if (f) analyzePhoto(f); e.target.value = ""; };
$("#btn-finish-scan").onclick = toReview;
$("#btn-back-scan").onclick = () => startCamera(false);
$("#btn-to-result").onclick = toResult;
$("#btn-restart").onclick = () => { resetScan(); show("home"); };
$("#btn-identify").onclick = identify;
$("#xray-toggle").onclick = (e) => {
  state.xray = !state.xray;
  const b = e.currentTarget;
  b.setAttribute("aria-pressed", state.xray);
  b.querySelector("span").textContent = `Röntgen: ${state.xray ? "Açık" : "Kapalı"}`;
};
async function loadDemo() {
  const name = params.get("img") || "demo/cekmece.jpg";
  const r = await fetch(name);
  if (!r.ok) { toast("Demo fotoğrafı bulunamadı (demo/cekmece.jpg).", "i-info"); return; }
  await analyzePhoto(await r.blob());
}
document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.target.closest("button, a, summary, input")) {
    const active = document.querySelector(".screen.active");
    const btn = active && active.querySelector(".btn.primary:not(:disabled)");
    if (btn) { e.preventDefault(); btn.click(); }
  }
  if (e.key === "D" && e.shiftKey && state.detector) loadDemo();
});

document.body.classList.add("at-home");
renderManualChips();
renderFound();
loadDetector()
  .then(async () => {
    $("#model-status").innerHTML = `<span class="pulse"></span><span class="txt">Yapay zekâ hazır · Cihazında, internetsiz çalışır</span>`;
    $("#drawer").classList.add("awake");
    startClip().catch(() => {});   // arka planda
    if (params.get("img")) {
      await loadDemo();
      // Geliştirici testi: &manual=phone,tablet&flow=review|result
      (params.get("manual") || "").split(",").filter((t) => DEVICES[t]).forEach((t) => addManual(t));
      const flow = params.get("flow");
      if (flow === "identify") await identify();
      if (flow === "review" || flow === "result") {
        toReview();
        state.devices.forEach((d, i) => { d.works = i % 2 ? "hayır" : "evet"; d.wiped = flow === "result" || i === 0 ? "hayır" : null; });
        renderRows();
        state.devices.forEach((d) => updateRow(d, false));
        if (flow === "result") toResult();
      }
      document.title = "DONE " + JSON.stringify(state.camCounts);
    }
  })
  .catch((e) => {
    console.error(e);
    $("#model-status").innerHTML = `<span class="pulse error"></span><span class="txt">Model yüklenemedi. Sayfayı yerel sunucuyla aç (README).</span>`;
  });
