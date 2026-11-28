// Uyandır — İyilik Cüzdanı (D-017). DEMO HESABI: gerçek hesap, sunucu ya da para yoktur.
// Puan kuralları data.js POINTS (ürün kuralı; çevresel ölçü değil). Durum: "pending" (kullanıcı beyanı) → "confirmed"
// (teslim noktasında QR doğrulaması; demoda "QR'ı okut (demo)" düğmesi SİMÜLE eder). Kullanım: yalnızca örnek bağış fonu.
// Saf durum fonksiyonları (Node ile test edilir) + localStorage sarmalayıcı (try/catch; erişim yoksa bellekte kalır).
import { POINTS } from "./data.js";

export const KEY = "uyandir-wallet-v1";
export const emptyWallet = () => ({ entries: [], donated: 0 });

export function addEntry(w, { type, path, at = Date.now(), id }) {
  const pts = POINTS[path];
  if (!pts) return { w, entry: null };
  const entry = { id: id || "w" + at.toString(36) + Math.random().toString(36).slice(2, 6), type, path, pts, status: "pending", at };
  return { w: { ...w, entries: [...w.entries, entry] }, entry };
}
export function confirmEntry(w, id) {
  return { ...w, entries: w.entries.map((e) => (e.id === id && e.status === "pending" ? { ...e, status: "confirmed" } : e)) };
}
// Yalnızca beklemedeki kayıt geri alınabilir (onaylanmış puan silinmez)
export function removePending(w, id) {
  return { ...w, entries: w.entries.filter((e) => !(e.id === id && e.status === "pending")) };
}
export function totals(w) {
  const sum = (st) => w.entries.filter((e) => e.status === st).reduce((s, e) => s + e.pts, 0);
  const pending = sum("pending"), confirmed = sum("confirmed");
  return { pending, confirmed, donated: w.donated, available: Math.max(0, confirmed - w.donated) };
}
// Onaylı ve kullanılmamış puanın tamamı (ya da `amount`) örnek bağış fonuna aktarılır
export function donate(w, amount = null) {
  const { available } = totals(w);
  const n = amount == null ? available : Math.max(0, Math.min(available, Math.floor(amount)));
  return { w: { ...w, donated: w.donated + n }, moved: n };
}

// ---------- Depolama ----------
let mem = null;
export let storageOK = true;
function valid(x) { return x && Array.isArray(x.entries) && typeof x.donated === "number"; }
export function load() {
  if (mem) return mem;
  try { const x = JSON.parse(localStorage.getItem(KEY) || "null"); mem = valid(x) ? x : emptyWallet(); }
  catch (e) { storageOK = false; mem = emptyWallet(); }
  return mem;
}
export function save(w) {
  mem = w;
  try { localStorage.setItem(KEY, JSON.stringify(w)); storageOK = true; } catch (e) { storageOK = false; }
  return w;
}
export function reset() { mem = null; try { localStorage.removeItem(KEY); } catch (e) {} return save(emptyWallet()); }
