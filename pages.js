// Uyandır — bilgi sayfaları: Nereye götürürüm?, Veri silme, Topluluklar, Hakkında ve kaynaklar. Hepsi data.js'den üretilir.
import { $, icon, esc, ext } from "./core.js";
import { SOURCES, CHECKED, CHANNELS, INFORMAL_WARNING, WIPE_STEPS, WIPE_GUIDES, SCHOOL_SAMPLE, TAGS } from "./data.js";
import { setQuiet } from "./router.js";

// Gizlilik cümlesi yalnızca ağ isteği testinde dış istek olmadığı doğrulandıysa gösterilir (KAPSAM V6, A10 testi).
// Doğrulama: 08_test_ve_kontrol/GELISTIRICI_TEST_v3.md
export const PRIVACY_VERIFIED = true;   // 2026-11-28 A10: e2e.mjs photo/demo, dış istek 0, GET dışı istek 0

const srcLink = (label) => `<a href="#/hakkinda#kaynaklar">${esc(label)}</a>`;

// ---------- Nereye götürürüm? ----------
const FILTERS = [["", "Tümü"], ["ver", "Çalışıyor"], ["onar", "Sorunlu"], ["geri", "Çalışmıyor"]];
export function enterWhere(query) {
  const yol = FILTERS.some(([k]) => k === query.get("yol")) ? query.get("yol") : "";
  const page = $("#where-page");
  page.innerHTML = `
    <h1 id="where-h1">Nereye götürürüm?</h1>
    <p class="sub">Cihazın durumuna göre gidebileceği resmî ve güvenilir kanallar.</p>
    <p class="note">${icon("i-info")}<span>Türkiye geneli için açık bir toplama noktası listesi bulamadık. Bu yüzden harita göstermiyoruz; kanal türlerini ve nasıl soracağını anlatıyoruz.</span></p>
    <div class="filters" role="group" aria-label="Cihazın ne durumda?"><span class="fl">Cihazın ne durumda?</span>
      ${FILTERS.map(([k, t]) => `<button class="fchip" data-k="${k}" aria-pressed="${k === yol}">${t}</button>`).join("")}</div>
    <p class="count sr" id="where-count" aria-live="polite"></p>
    <div class="channels" id="channels"></div>
    <div class="card warn-card">${icon("i-ban")}<div><h2>${INFORMAL_WARNING.title}</h2><p>${INFORMAL_WARNING.text}</p>
      <p class="src">Kaynak: ${srcLink(INFORMAL_WARNING.sourceLabel)}</p></div></div>
    <p class="fine">Bırakmadan önce noktanın açık olduğunu belediyenden ya da noktadan teyit et.</p>
    <p class="fine">Adı geçen şirketler yalnızca örnektir; Uyandır bu kuruluşlarla ortak değildir. Nokta ve koşulları kendi sitelerinden kontrol et.</p>
    <p class="fine">Son kontrol: ${CHECKED} · Bu sayfa yalnızca bilgi verir; hukuki yorum değildir.</p>`;
  const draw = (k) => {
    const list = CHANNELS.filter((c) => !k || c.fits.includes(k));
    $("#channels").innerHTML = list.map((c) => `
      <article class="card channel" id="kanal-${c.id}">
        <h2>${icon(c.icon)}${c.title}</h2>
        <p class="fit">Uygun: <b>${c.fit}</b></p>
        <p>${c.text}</p>
        <p><b>Nasıl:</b> ${c.how}</p>
        ${c.examples ? `<p class="examples-line"><span class="ex-l">Örnek; ortaklığımız yoktur:</span> ${c.examples.map((x) => ext(SOURCES[x.source].url, esc(x.name) + (x.note ? ` <small>(${x.note})</small>` : ""))).join(" · ")}</p>` : ""}
        <p class="src">Kaynak: ${c.sources.length ? srcLink(c.sourceLabel) : esc(c.sourceLabel)}</p>
      </article>`).join("");
    $("#where-count").textContent = `${list.length} kanal türü`;
    page.querySelectorAll(".fchip").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.k === k)));
  };
  page.querySelectorAll(".fchip").forEach((b) => (b.onclick = () => { draw(b.dataset.k); setQuiet("#/nereye" + (b.dataset.k ? "?yol=" + b.dataset.k : "")); }));
  draw(yol);
}

// ---------- Veri silme ----------
export function enterWipe(query) {
  const want = query.get("cihaz");
  let cur = WIPE_GUIDES.some((g) => g.id === want) ? want : "android";
  const page = $("#wipe-page");
  page.innerHTML = `
    <h1 id="wipe-h1">Vermeden önce verini sil</h1>
    <p class="sub">Telefonunu, tabletini ya da bilgisayarını başkasına vermeden, satmadan veya geri dönüşüme bırakmadan önce bu adımları izle.</p>
    <p class="note">${icon("i-info")}<span>Bu sayfadaki adımlar bir rehberdir. Kesin adımlar için cihazının üreticisinin sayfasına bak.</span></p>
    <p class="fl" id="wipe-tabs-l">Cihazın hangisi?</p>
    <div class="tabs" role="tablist" aria-labelledby="wipe-tabs-l">${WIPE_GUIDES.map((g) =>
      `<button role="tab" id="tab-${g.id}" data-id="${g.id}" aria-controls="wipe-panel">${g.tab}</button>`).join("")}</div>
    <div class="card" role="tabpanel" id="wipe-panel"></div>
    <p class="fine">Cihaz açılmıyorsa: SIM ve hafıza kartını çıkar; teslim ederken veri güvenliğini sor.</p>`;
  const tabs = [...page.querySelectorAll('[role="tab"]')];
  const draw = (id, focus) => {
    cur = id;
    const g = WIPE_GUIDES.find((x) => x.id === id);
    tabs.forEach((t) => { const on = t.dataset.id === id; t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
    $("#wipe-panel").setAttribute("aria-labelledby", "tab-" + id);
    const src = g.source && SOURCES[g.source];
    $("#wipe-panel").innerHTML = `
      <h2>Herkes için ${WIPE_STEPS.length} adım</h2>
      <ol class="checklist">${WIPE_STEPS.map((s, i) => `<li><label><input type="checkbox"><span>${s}</span></label></li>`).join("")}</ol>
      <p class="fine">Bu kutular yalnızca senin takibin için.</p>
      <h2>${g.tab} için ${src ? "resmî rehber" : "ne yapmalı?"}</h2>
      <p>${g.summary}</p>
      ${src ? `<p class="ext-btn">${ext(src.url, g.linkText)}</p><p class="fine">Resmî Türkçe sayfa; yeni sekmede açılır. Menü adları cihazın markasına ve modeline göre değişebilir.</p>
        <p class="src">Kaynak: ${srcLink(src.short)}</p>`
        : `<p class="fine">Bilgisayarlar için doğrulanmış bir resmî Türkçe rehber bağlantısı eklemedik; yukarıdaki genel adımları izle.</p>`}`;
  };
  tabs.forEach((t) => {
    t.onclick = () => { draw(t.dataset.id); setQuiet("#/veri-sil?cihaz=" + t.dataset.id); };
    t.onkeydown = (e) => {
      const i = tabs.indexOf(t);
      let j = null;
      if (e.key === "ArrowRight") j = (i + 1) % tabs.length;
      if (e.key === "ArrowLeft") j = (i - 1 + tabs.length) % tabs.length;
      if (e.key === "Home") j = 0;
      if (e.key === "End") j = tabs.length - 1;
      if (j !== null) { e.preventDefault(); draw(tabs[j].dataset.id, true); setQuiet("#/veri-sil?cihaz=" + tabs[j].dataset.id); }
    };
  });
  draw(cur);
}

// ---------- Topluluklar ----------
export function enterCommunity() {
  const max = Math.max(...SCHOOL_SAMPLE.map((r) => r.count));
  $("#community-page").innerHTML = `
    <h1 id="community-h1">Okulunda, ofisinde, apartmanında başlat</h1>
    <p class="sub">Aynı rehberi bir kampanyaya dönüştür: herkes kendi cihazını ekler, birlikte doğru yere yönlendirirsiniz.</p>
    <ol class="steps3">
      <li class="card"><b>1</b><h2>Bir gün seçin</h2><p>Toplama için bir hafta belirleyin.</p></li>
      <li class="card"><b>2</b><h2>Herkes cihazını ekler</h2><p>Uyandır'da seçer ya da tarar, verisini siler.</p></li>
      <li class="card"><b>3</b><h2>Birlikte götürün</h2><p>Çalışanları bağışa, bozukları resmî toplama noktasına.</p></li>
    </ol>
    <div class="card board-box">
      <div class="board-head"><h2>${icon("i-school")}Örnek: bir okulun sınıf panosu</h2><span class="datatag">${icon("i-info")}${TAGS.sample}</span></div>
      <ol class="board">${SCHOOL_SAMPLE.map((r) => `<li><span>${r.cls}</span><span class="bar"><i style="width:${(r.count / max) * 100}%"></i></span><span class="cnt">${r.count}</span></li>`).join("")}</ol>
      <p class="fine">Bu pano örnektir; gerçek bir okul ya da kampanya değildir.</p>
    </div>
    <p><a class="btn primary" href="#/sec">Bir cihazla dene${icon("i-arrow-right")}</a></p>`;
}

// ---------- Hakkında ve kaynaklar ----------
const USED_IN = {
  "S-044": "Nereye götürürüm?, karar adımları, arama genel kuralı",
  "S-042": "Veri silme (iPhone / iPad)", "S-043": "Veri silme (Android)", "S-061": "Veri silme (Samsung)",
  "S-036": "Tarama kartı ve plan: telefondaki altın / gümüş",
  "S-019": "Nereye: bağış girişimleri", "S-059": "Nereye: bağış girişimleri",
  "S-052": "Nereye: ikinci el örneği", "S-053": "Nereye: ikinci el örneği",
  ...Object.fromEntries(["S-064", "S-065", "S-066", "S-067", "S-068", "S-069", "S-070", "S-071", "S-072", "S-073", "S-074"].map((s) => [s, "Planım: tahmini çevresel yarar aralığı"])),
  "S-040": "Nereye: operatör kutusu örneği", "S-051": "Nereye: operatör kutusu örneği", "S-048": "Nereye: mağaza uygulaması örneği",
};
export function enterAbout(query, opts, anchor) {
  $("#about-page").innerHTML = `
    <h1 id="about-h1">Hakkında ve kaynaklar</h1>
    <section><h2>Uyandır nedir?</h2><p>Elindeki eski, bozuk ya da kullanmadığın elektronik cihaz için doğru adımı gösteren ücretsiz bir rehber. Bir hackathon prototipidir.</p></section>
    <section><h2>Nasıl karar verir?</h2>
      <p>Önce cihazın yeniden kullanılmasını, sonra onarımı, en son geri dönüşümü önerir. Türkiye'deki elektronik atık yönetmeliği de yeniden kullanıma hazırlamayı öncelikli sayar.</p>
      <p>Kararı senin cevapların belirler. Kamera yalnızca cihazın türünü tahmin eder; çalışıp çalışmadığını bilemez.</p></section>
    <section><h2>Tarafsızlık</h2><p>Uyandır hiçbir markaya, operatöre ya da mağazaya bağlı değildir. Sayfalarda adı geçen şirketler yalnızca örnek kanal olarak anılır.</p></section>
    <section><h2>Etiketler ne anlama geliyor?</h2>
      <dl class="labels">
        <dt><span class="datatag">${icon("i-info")}${TAGS.sample}</span></dt><dd>Gösterim için hazırlanmış örnek; gerçek ölçüm ya da kurum değildir.</dd>
        <dt><span class="datatag">${icon("i-info")}${TAGS.metal}</span></dt><dd>Rakam tek bir kaynaktan gelir ve cihaz modeline göre değişir.</dd>
        <dt><span class="datatag">Son kontrol: ${CHECKED}</span></dt><dd>Bilginin en son ne zaman kontrol edildiği.</dd>
        <dt><span class="datatag">“Röntgen” görünümü</span></dt><dd>Taramadaki görsel bir temsildir; cihazın içi görüntülenmez. Kartta yalnızca kaynağı olan değer rakamla yazılır.</dd>
      </dl></section>
    <section><h2>Neler gerçek, neler örnek?</h2>
      <ul class="plain">
        <li><b>Gerçek:</b> cihaz seçme ve arama, karar kuralları, veri silme ve kanal bilgileri (kaynaklarıyla).</li>
        <li><b>Gerçek yapay zekâ, doğruluğu henüz ölçülmedi:</b> kamerayla cihaz bulma ve tanıma; telefon ekranı ipucu öneridir, karar değildir.</li>
        <li><b>Görsel temsil:</b> “röntgen” görünümü.</li>
        <li><b>Kaynaklı yanıt asistanı:</b> “Uyandır'a sor”, soruyu önce bu sitedeki kaynaklı cevaplarla eşleştirir; eşleşme yoksa bilmediğini söyler. Çevrim dışı modda üretken yapay zekâ kullanılmaz ve internetsiz çalışır. watsonx bağlıyken en ilgili kayıtlar IBM watsonx Granite'e bağlam olarak verilir ve cevap yalnızca bunlardan, kaynak kimliğiyle yazılır.</li>
        <li><b>AI tahmini (watsonx, isteğe bağlı):</b> “Modelini tanı (watsonx)” marka ve model tahmin eder; yanlış olabilir, doğrulaman gerekir. Model veri setinde eşleşirse etki model bazlı, değilse cihaz türünün genel aralığıyla gösterilir.</li>
        <li><b>Tahmin:</b> Planım'daki “Tahmini çevresel yarar”. Telefon, tablet ve dizüstü için üretici raporlarından türetilmiş aralık; ikame oranı (%30–60) bir varsayımdır. Diğer cihazlarda ve geri dönüşümde yalnızca nitel ifade.</li>
        <li><b>Simülasyon ve konsept:</b> İyilik Cüzdanı bir demo hesabıdır; QR onayı simüledir, bağış fonu örnektir ve puan paraya dönüşmez.</li>
        <li><b>Örnek veri:</b> Topluluklar sayfasındaki okul panosu.</li>
        <li><b>Yok:</b> harita, nokta listesi, gerçek hesap, uzak sunucu ya da veritabanı, ortaklık. watsonx için yalnızca senin bilgisayarında çalışan yerel bir aracı (proxy) kullanılır.</li>
      </ul></section>
    <section id="kaynaklar"><h2>Kaynaklar</h2>
      <div class="table-wrap"><table class="src-table"><thead><tr><th>Konu</th><th>Kaynak</th><th>Nerede kullanılıyor</th></tr></thead>
      <tbody>${Object.entries(SOURCES).map(([id, s]) => `<tr data-src="${id}"><td>${esc(s.topic)}</td><td>${ext(s.url, esc(s.name))}</td><td>${esc(USED_IN[id] || "")}</td></tr>`).join("")}</tbody></table></div>
      <p class="fine">Son kontrol: ${CHECKED}. Haber ve şirket sayfaları örnek kanal için kullanılır; resmî kurallar yönetmelikten gelir.</p></section>
    <section id="gizlilik"><h2>Gizlilik</h2><p>Uyandır'da gerçek bir hesap ya da kayıt yoktur. İyilik Cüzdanı puanları yalnızca bu tarayıcıda saklanır.</p>
      <p><b>Yerel (çevrim dışı) mod:</b> ${PRIVACY_VERIFIED ? "kamera görüntüsü ve yüklediğin fotoğraf yalnızca tarayıcında işlenir, hiçbir yere gönderilmez. " : ""}Soru-cevap asistanı sorularını dışarı göndermez.</p>
      <p><b>watsonx bağlıyken:</b> fotoğraf yalnızca “Modelini tanı (watsonx)” düğmesine basıp “Fotoğraf model tahmini için IBM watsonx'e gönderilecek. Devam?” sorusunu onaylarsan gönderilir. Gönderilen, görüntünün ortasından kırpılmış tek bir karedir; bilgisayarındaki yerel aracı (proxy) üzerinden IBM watsonx.ai'ye gider. “Uyandır'a sor”a yazdığın soru ve ilgili Uyandır kayıtları da cevap üretmek için aynı yolla IBM watsonx.ai'ye gönderilir. Üst çubuktaki gösterge hangi modda olduğunu söyler: “watsonx bağlı” ya da “Çevrim dışı mod”. “watsonx MOCK (sahte yanıt)” görünüyorsa geliştirici test modundasın: istekler yalnızca yerel aracıya gider, IBM'e hiçbir şey gönderilmez ve cevaplar sabit örnektir.</p></section>`;
  if (anchor) setTimeout(() => document.getElementById(anchor)?.scrollIntoView(), 0);
}
