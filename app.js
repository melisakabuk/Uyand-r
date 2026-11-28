// Uyandır — açılış: rotaları kaydeder, sayfa modüllerini bağlar, demo bayraklarını işler.
// Seç / Ara / Karar / Plan ve bilgi sayfaları modelsiz çalışır. Modeller yalnızca Tara yolunda tembel yüklenir.
import { $, $$, params, toast, store, onBasketChange, planItems, newItem, addItem, emit, hooks, icon } from "./core.js";
import { route, startRouter, go, canGoBack, parseHash } from "./router.js";
import { enterPick, leavePick, enterSearch, reviewGuard, enterReview, commitReview, onReviewChange, enterPlan } from "./flow.js";
import { enterWhere, enterWipe, enterCommunity, enterAbout } from "./pages.js";
import * as scan from "./scan.js";
import { initAskFab, enterAsk } from "./ask.js";
import { enterWallet } from "./cuzdan.js";
import { BY_ID } from "./data.js";
import { initWxPill } from "./watsonx.js";

hooks.addManual = scan.addManual;
hooks.ensureModels = scan.ensureModels;

const remember = () => { store.lastEntry = location.hash; };
route("/", { screen: "screen-home", title: "Uyandır · Bu cihazla ne yapayım?", nav: "home", noFocus: true });
route("/sec", { screen: "screen-pick", title: "Cihazını seç", nav: "home", enter: (q) => { remember(); enterPick(q); }, leave: leavePick });
route("/ara", { screen: "screen-search", title: "Ara", nav: "home", enter: (q) => { enterSearch(q); }, leave: remember });
route("/tara", { screen: "screen-scan", title: "Tara", nav: "home", enter: (q, o) => { remember(); scan.enterScan(o); }, leave: scan.leaveScan });
route("/karar", { screen: "screen-review", title: "Karar", nav: "home", guard: reviewGuard, enter: enterReview });
route("/plan", { screen: "screen-plan", title: "Planım", nav: "plan", enter: (q) => { remember(); enterPlan(q); } });
route("/nereye", { screen: "screen-where", title: "Nereye götürürüm?", nav: "where", enter: enterWhere });
route("/veri-sil", { screen: "screen-wipe", title: "Veri silme", nav: "wipe", enter: enterWipe });
route("/topluluklar", { screen: "screen-community", title: "Topluluklar", nav: "community", enter: enterCommunity });
route("/sor", { screen: "screen-ask", title: "Uyandır'a sor", nav: "ask", enter: enterAsk });
route("/cuzdan", { screen: "screen-wallet", title: "İyilik Cüzdanı", nav: "wallet", enter: enterWallet });
route("/hakkinda", { screen: "screen-about", title: "Hakkında ve kaynaklar", nav: "about", enter: enterAbout });

// ---------- Planım rozeti ----------
onBasketChange(() => {
  const n = planItems().length;
  $("#plan-count").textContent = n; $("#plan-link").hidden = n === 0;
  $("#tab-count").textContent = n; $("#tab-count").hidden = n === 0;
  onReviewChange();
});

// ---------- Ana sayfa ----------
$("#home-search").addEventListener("submit", (e) => {
  e.preventDefault();
  const q = $("#home-q").value.trim();
  go("#/ara" + (q ? "?q=" + encodeURIComponent(q) : ""));
});
const scanCard = $("#entry-scan");
scanCard.addEventListener("click", (e) => { e.preventDefault(); go("#/tara", { camera: true }); });   // kullanıcı hareketi: kamerayı aç
["pointerenter", "focus"].forEach((ev) => scanCard.addEventListener(ev, () => scan.ensureModels().catch(() => {})));  // ön ısıtma
scan.onModelChange((m) => {
  const s = $("#model-status");
  if (m.det === "error") s.innerHTML = `<span class="pulse error"></span><span class="txt">Tanıma şu an çalışmıyor. Listeden seçebilirsin.</span>`;
  else if (m.det === "ready") s.innerHTML = `<span class="pulse"></span><span class="txt">Yapay zekâ hazır · cihazında, internetsiz</span>`;
  else if (m.det === "loading") s.innerHTML = `<span class="pulse loading"></span><span class="txt">Yapay zekâ hazırlanıyor…</span>`;
  document.body.dataset.models = m.det + "/" + m.clip;
});

// ---------- Karar ----------
$("#btn-to-plan").onclick = commitReview;

// ---------- "Geri" bağlantıları gerçek geri gibi ----------
document.addEventListener("click", (e) => {
  const a = e.target.closest("a.back");
  if (a && canGoBack()) { e.preventDefault(); history.back(); return; }
  const pr = e.target.closest("[data-pick-return]");
  if (pr) store.returnTo = "tara";
});

// ---------- Yazı boyutu ----------
function setLarge(on) {
  document.documentElement.dataset.text = on ? "large" : "";
  try { localStorage.setItem("uyandir-text", on ? "large" : ""); } catch (e) {}
  [$("#btn-text"), $("#btn-text-2")].forEach((b) => {
    b.setAttribute("aria-pressed", on);
    const l = b.querySelector(".lbl") || b; l.textContent = on ? "Yazıyı küçült" : "Yazıyı büyüt";
  });
}
setLarge(document.documentElement.dataset.text === "large");
$("#btn-text").onclick = () => setLarge(document.documentElement.dataset.text !== "large");
$("#btn-text-2").onclick = () => setLarge(document.documentElement.dataset.text !== "large");
$("#btn-more").onclick = () => {
  const sh = $("#more-sheet"), open = sh.hasAttribute("hidden");
  sh.toggleAttribute("hidden", !open); $("#btn-more").setAttribute("aria-expanded", open);
};
$("#skip-link").onclick = (e) => { e.preventDefault(); const h = $(".screen.active h1"); if (h) { h.setAttribute("tabindex", "-1"); h.focus(); } };

// ---------- Klavye ----------
// Enter: ana eylem. Seçenek (radio), çip ve tarama panelindeki düğmelerde Enter yine ana eylemi tetikler (T-02).
document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.repeat) {
    const t = e.target;
    if (t.closest("input, textarea, select, a, summary, label")) return;
    const btn = t.closest("button");
    const forcePrimary = !btn || btn.matches('[role="radio"], .chip') || btn.closest("#screen-scan");
    if (!forcePrimary) return;
    const active = $(".screen.active");
    const primary = active && active.querySelector(".btn.primary:not(:disabled)");
    if (primary && primary !== btn) { e.preventDefault(); primary.click(); }
    else if (btn && btn.matches('[role="radio"], .chip')) e.preventDefault();   // seçili seçeneği tekrar tetikleme
  }
  if (e.key === "D" && e.shiftKey && !e.target.closest("input, textarea")) loadBackupDemo();
});

// Shift+D: yedek demo fotoğrafı. demo/cekmece.jpg yoksa test fotoğrafına DÜŞMEZ; zarifçe bildirir (T-01).
async function loadBackupDemo() {
  // Önce klasör listesine bakılır (python http.server): dosya yoksa 404 isteği ve konsol hatası oluşmaz.
  let exists = false;
  const list = await fetch("demo/").catch(() => null);
  if (list && list.ok) exists = /href="cekmece\.jpg"/.test(await list.text());
  else { const r = await fetch("demo/cekmece.jpg", { method: "HEAD" }).catch(() => null); exists = !!(r && r.ok); }
  if (!exists) { toast("Demo fotoğrafı yok: demo/cekmece.jpg henüz eklenmedi.", "i-info"); return; }
  if (!location.hash.startsWith("#/tara")) go("#/tara");
  await scan.loadDemoPhoto("demo/cekmece.jpg");
}

// ---------- Geliştirici / demo bayrakları ----------
// ?img=demo/x.jpg → Tara'da fotoğrafı analiz eder · &manual=phone,tablet → elle ekler · &flow=review|plan → akışı ilerletir
// ?pick=tablet&works=evet&wiped=hayır → kamerasız yolu doğrudan karara getirir · ?warm=1 → modelleri arka planda hazırlar
async function devFlags() {
  const img = params.get("img");
  if (img) {
    if (!location.hash.startsWith("#/tara")) go("#/tara");
    const ok = await scan.loadDemoPhoto(img);
    if (!ok) { toast("Demo fotoğrafı bulunamadı.", "i-info"); return; }
    (params.get("manual") || "").split(",").filter((t) => BY_ID[t]).forEach((t) => scan.addManual(t));
    const flow = params.get("flow");
    if (flow === "identify") await scan.identifyNow();
    if (flow === "review" || flow === "plan" || flow === "result") {
      scan.scanToBasket();
      store.review.forEach((uid, i) => { const it = store.items.find((x) => x.uid === uid); it.answers.works = i % 2 ? "hayır" : "evet"; it.answers.wiped = "hayır"; });
      emit();
      go("#/karar");
      if (flow !== "review") commitReview();
    }
    const msg = "DONE " + JSON.stringify(scan.scanDebugState().counts);
    console.log(msg); document.title = msg;
  }
  if (params.has("warm")) scan.ensureModels().catch(() => {});
}

initAskFab();
initWxPill();
startRouter();
devFlags();
