// Uyandır — ortak yardımcılar ve sepet/plan deposu (MIMARI_A §1.3, §2.6). Plan bellekte tutulur; localStorage yalnızca yazı boyutu ve İyilik Cüzdanı (wallet.js) içindir.
export const $ = (s, root = document) => root.querySelector(s);
export const $$ = (s, root = document) => [...root.querySelectorAll(s)];
export const params = new URLSearchParams(location.search);
export const DEBUG = params.has("debug");
export const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const icon = (id, cls = "ic") => `<svg class="${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const ext = (href, text, srText = "(yeni sekmede açılır)") =>
  `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${text}${icon("i-external", "ic ext")}<span class="sr">${srText}</span></a>`;

export function toast(msg, ic = "i-check") {
  const t = $("#toast");
  t.innerHTML = `${icon(ic)}<span>${esc(msg)}</span>`;
  t.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove("show"), 2400);
}

export function countUp(el, to, ms = 900, delay = 0) {
  if (!el) return;
  if (REDUCED) { el.textContent = to; return; }
  el.textContent = 0;
  setTimeout(() => {
    const t0 = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(to * e);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, delay);
}

// ---------- Sepet / plan ----------
// BasketItem: { uid, type, via: select|search|camera|clip|manual, answers:{works, wiped}, choice, hint, inPlan, scanKey }
export const store = {
  items: [],
  review: [],          // Karar ekranında gösterilen uid'ler (geçerli parti)
  returnTo: null,      // Seç ekranı Tara'dan açıldıysa "tara"
};
let seq = 0;
const listeners = new Set();
export function onBasketChange(fn) { listeners.add(fn); }
export function emit() { listeners.forEach((fn) => fn(store)); }
export function newItem(type, via, extra = {}) {
  return { uid: "b" + ++seq, type, via, answers: { works: null, wiped: null }, choice: null, hint: null, inPlan: false, ...extra };
}
export function addItem(item) { store.items.push(item); emit(); return item; }
export function removeItem(uid) {
  store.items = store.items.filter((i) => i.uid !== uid);
  store.review = store.review.filter((u) => u !== uid);
  emit();
}
export function getItem(uid) { return store.items.find((i) => i.uid === uid); }
export function planItems() { return store.items.filter((i) => i.inPlan); }
export function reviewItems() { return store.review.map(getItem).filter(Boolean); }

// scan.js yüklüyse telefon ekranı ipucu üretir (döngüsel import olmasın diye kanca)
export const hooks = { phoneHints: null, ensureModels: null };
