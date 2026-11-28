// Uyandır — hash yönlendirici (MIMARI_A §1.2; rota adları AKIS_A §1.1). `python -m http.server` ile çalışır.
import { $, $$ } from "./core.js";

const routes = new Map();
let current = null;
let pendingOpts = null;
const stack = [];
export function canGoBack() { return stack.length > 1; }

export function route(path, def) { routes.set(path, def); }

export function parseHash(h = location.hash) {
  const raw = h.replace(/^#/, "") || "/";
  const [main, anchor = ""] = raw.split("#");          // "#/hakkinda#kaynaklar" → çapa
  const [p, q = ""] = main.split("?");
  return { path: p || "/", query: new URLSearchParams(q), anchor };
}
// opts yalnızca bir sonraki girişe aktarılır (ör. {camera:true}: kullanıcı hareketiyle kamera aç)
export function go(hash, opts = null) {
  pendingOpts = opts;
  if (location.hash === hash) render(); else location.hash = hash;
}
export function replace(hash) { history.replaceState(null, "", hash); stack.pop(); render(); }
// Adres çubuğunu sayfayı yeniden çizmeden güncelle (ör. arama sorgusu)
export function setQuiet(hash) { history.replaceState(null, "", hash); stack[stack.length - 1] = location.hash; }

function render() {
  const { path, query, anchor } = parseHash();
  // uygulama içi geçmiş yığını: "Geri" bağlantıları gerçek geri gibi davransın (T-06, T-15)
  if (stack[stack.length - 2] === location.hash) stack.pop();
  else if (stack[stack.length - 1] !== location.hash) stack.push(location.hash);
  const def = routes.get(path);
  if (!def) { replace("#/"); return; }
  if (def.guard) { const to = def.guard(query); if (to) { replace(to); return; } }
  const opts = pendingOpts; pendingOpts = null;
  if (current && current.leave) current.leave();
  current = def;
  $$(".screen").forEach((s) => s.classList.toggle("active", s.id === def.screen));
  document.body.dataset.route = path.replace("/", "") || "home";
  document.title = def.title === "Uyandır · Bu cihazla ne yapayım?" ? def.title : `${def.title} · Uyandır`;
  $$("[data-nav]").forEach((a) => {
    if (a.dataset.nav === def.nav) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  $("#more-sheet")?.setAttribute("hidden", "");
  if (def.enter) def.enter(query, opts || {}, anchor);
  if (!anchor) window.scrollTo(0, 0);
  if (!def.noFocus && !anchor) {
    const h = $(`#${def.screen} h1`);
    if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
  }
}

export function startRouter() {
  window.addEventListener("hashchange", render);
  render();
}
