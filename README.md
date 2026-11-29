# Uyandır: cihazın için doğru adım (prototip, Seçenek A)

Elindeki eski, bozuk ya da kullanmadığın elektronik cihaz için "ver ya da sat, onar ya da doğru yere bırak" kararını veren, veri silmeyi akışın içine koyan ve resmî bırakma kanallarını gösteren çok sayfalı web sitesi. Cihaza üç yoldan girilir: **listeden seç**, **adını yaz**, **kamerayla tara**. Kamera bunlardan yalnızca biridir. Seç ve Ara yolları yapay zekâ modeli yüklemeden çalışır.

Kapsam ve kararlar: `04_urun/KAPSAM_GENISLETME.md` (Seçenek A), `DECISION_LOG.md` D-015 ve D-016, mimari `05_prototip/mimari/MIMARI_A.md`, ekranlar `04_urun/tasarim/AKIS_A.md`.

## Gereksinimler
- Python 3 (yalnızca yerel statik sunucu için; paket gerekmez).
- Chrome ya da Edge (güncel). Kamera için `http://127.0.0.1` adresi yeterlidir.
- İnternet gerekmez: yazı tipi, kütüphaneler ve modeller `fonts/` ve `vendor/` klasörlerindedir, CDN kullanılmaz.
- İsteğe bağlı IBM watsonx.ai (D-018): internet ve kendi watsonx hesabın gerekir. Yoksa uygulama "Çevrim dışı mod"da, yerel yollarla aynen çalışır. Kurulum aşağıda.

## Çalıştırma (tek komut)
- `baslat.bat` dosyasına çift tıkla. İki yerel sunucu açılır: statik site (`127.0.0.1:8000`) ve watsonx proxy'si (`127.0.0.1:8787`). Anahtar yoksa proxy "kapalı" modda açılır ve site çevrim dışı çalışır.
- Elle: bu klasörde `python serve.py 8000` (önbellek kapalı) ve ayrı pencerede `python proxy.py`.
- Tarayıcıda `http://127.0.0.1:8000/` adresini aç.
- Dosyayı çift tıklayıp `file://` ile açma. Bu durumda modeller yüklenmez.
- Mantık testleri (Node 22): `node tests/logic_test.mjs` (arama, karar motoru, soru-cevap eşleştirici, etki seçimi, cüzdan, watsonx yardımcıları, models_db uyumu; 136 kontrol).

## IBM watsonx.ai kurulumu (isteğe bağlı)
Tarayıcı watsonx'e doğrudan bağlanmaz. API anahtarı yalnızca senin bilgisayarındaki `proxy.py`'de durur; proxy anahtarı IAM token'a çevirir (önbellekli) ve yalnızca `127.0.0.1` / `localhost` kaynaklı istekleri kabul eder.
1. **Hesap:** IBM Cloud hesabı aç (https://cloud.ibm.com) ve watsonx.ai'yi etkinleştir (https://dataplatform.cloud.ibm.com/wx). Bölgeyi not al (ör. Dallas = `us-south`).
2. **Proje:** watsonx.ai'de yeni bir proje oluştur. Projeye bir Watson Machine Learning hizmet örneği bağla (Proje → Yönet → Hizmetler ve entegrasyonlar). Ücretsiz/deneme planının kotasını kontrol et; ücretli plan açma.
3. **project_id:** Proje → Yönet → Genel → Ayrıntılar bölümündeki "Proje kimliği"ni kopyala.
4. **API anahtarı:** IBM Cloud → Yönet → Erişim (IAM) → API anahtarları → Oluştur. Anahtar bir kez gösterilir; kopyala.
5. **`.env.local`:** bu klasörde `.env.example` dosyasını `.env.local` adıyla kopyala ve doldur:
   ```
   WATSONX_APIKEY=...
   WATSONX_PROJECT_ID=...
   WATSONX_URL=https://us-south.ml.cloud.ibm.com
   ```
   `.env.local` `.gitignore`'dadır; commit edilmez. Anahtarı koda ya da başka bir dosyaya yazma.
6. `baslat.bat`'i yeniden çalıştır. Proxy penceresi "watsonx bağlı mod" der; sitenin üst çubuğunda **watsonx bağlı** görünür. `http://127.0.0.1:8787/api/models` hesabındaki modelleri listeler ve kullanılacak sohbet/görsel modeli seçer.
- **Sahte mod (geliştirici testi):** `set MOCK=1` sonra `python proxy.py`. Dışarı istek yapmaz, sabit örnek yanıt döner; arayüzde "watsonx MOCK (sahte yanıt)" ve "MOCK yanıt" yazar.

Menü adları IBM arayüzü değiştikçe farklı olabilir; adımlar bu oturumda canlı hesapla denenmedi.

### Model kimlikleri (doğrulama durumu)
| Kullanım | Varsayılan | Durum |
|---|---|---|
| Sohbet (RAG) | `ibm/granite-4-h-small` | IBM "Supported foundation models" sayfasında pay-per-token olarak listeli (28.11.2026 erişim). Yedekler `ibm/granite-3-3-8b-instruct`, `ibm/granite-3-8b-instruct`: **varsayım**; listede yoksa atlanır |
| Görsel (marka/model) | İlk tercih Granite Vision (`ibm/granite-vision-4-1-4b`, `ibm/granite-vision-3-3-2b`) | Aynı sayfada Granite Vision yalnızca **deploy on demand** listesinde, API kimliği verilmemiş. Kimlikler **varsayım**; hesabının listesinde yoksa atlanır |
| Görsel (yedek) | `meta-llama/llama-4-maverick-17b-128e-instruct-fp8`, sonra `mistralai/mistral-small-3-1-24b-instruct-2503` | Pay-per-token olarak listeli. Görüntü desteği model adından ve genel bilgiden çıkarım; sayfa modaliteyi yazmıyor. **Granite değil**; arayüz kullanılan model kimliğini gösterir |
| Uç noktalar | `POST /ml/v1/text/chat`, `GET /ml/v1/foundation_model_specs` | IBM watsonx.ai API belgesinde (cloud.ibm.com/apidocs/watsonx-ai) görüldü. Gövde alanları: `model_id`, `project_id`, `messages`, `response_format` |
| `version` parametresi | `2024-05-31` | Biçim (YYYY-MM-DD) belgede var; bu tarih **varsayım** |
| Görüntü mesaj biçimi | `{"type":"image_url","image_url":{"url":"data:image/jpeg;base64,..."}}` | **Varsayım** (belgenin okunan kısmında şema açılmıyordu) |
| IAM | `https://iam.cloud.ibm.com/identity/token`, `grant_type=urn:ibm:params:oauth:grant-type:apikey` | **Varsayım**: IBM IAM belge sayfası bu oturumda açılamadı (HTTP 500) |

Seçimi elle sabitlemek için `.env.local`'a `WATSONX_CHAT_MODEL=` / `WATSONX_VISION_MODEL=` yaz.

### watsonx ile ne değişir
- **Modelini tanı (watsonx):** Tara ekranında ve Planım'daki her cihaz satırında. Önce onay sorulur ("Fotoğraf model tahmini için IBM watsonx'e gönderilecek. Devam?"); onaylanırsa ortadan kırpılmış 512×512 kare gönderilir. Dönüş: `{brand, model, year_guess, condition_notes, confidence}`. "AI tahmini; doğrula" uyarısı ve "Model bu değil" (listeden seç) vardır.
- **Model bazlı etki:** Tahmin `models_db.js` içindeki `MODEL_DB` ile `aliases` üzerinden (tam, normalize eşitlik; "+" = "plus", "Galaxy"/"ThinkPad" öneki ve "5G" eki tolere edilir) eşleşirse ver/sat yolunda iki ayrı satır gösterilir: "Bu modelin üretim ayak izi: X kg CO₂e (üretici raporundan hesaplandı (toplam × üretim payı); kaynak; `read_level` çıkarım içeriyorsa "çıkarım")" ve "Yeniden kullanımla tahmini kaçınılan: Y–Z kg CO₂e (benzer yeni bir cihazın üretimi yerine; %30–60 ikame varsayımı; tanınan modelin üretim değeri esas alındı)". Eşleşmezse cihaz türünün aralığı. Onarım ve geri dönüşümde yalnızca nitel metin (BK v4 K-01).
- **Uyandır'a sor:** önce yerel QA eşleşmesi; en iyi 5 kayıt (QA + sorudaki model) bağlam olarak Granite'e gider. Sistem talimatı: yalnızca bağlamdan cevap ver, kaynak kimliği yaz, bilmiyorsan söyle, Türkçe. Etiket "watsonx Granite · kaynaklı". Yerelde ilgili kayıt yoksa Granite çağrılmaz, "Bunu bilmiyorum" döner. Hata olursa yerel cevap gösterilir. Kaynak bağlantıları yalnızca cevapta anılan ve bağlamda verilen S-kimlikleridir; cevapta atıf yoksa ya da cevap "bilmiyorum" ise "Kaynak belirtilmedi" yazar.
- **`models_db.js`** Karbon ve İklim Uzmanı'nındır. Dosya yoksa `MODEL_DB` boş kabul edilir (tarayıcı konsolunda bir 404 görünür); dosya eklenince sayfa yenilenince otomatik kullanılır. Alan adları hoşgörülü okunur: `id, brand, model, name, type, aliases, production_kg | prod_kg | manufacturing_kg, source_label, src` ya da hazır `reuse: [min, max]`.

## Rotalar (hash yönlendirici; adres çubuğundan doğrudan açılır, geri tuşu çalışır)
| Adres | Sayfa |
|---|---|
| `#/` | Ana sayfa: "Bu cihazla ne yapayım?" ve üç eşit giriş (Seç · Ara · Tara) |
| `#/sec` | Cihazını seç: 12 karolu ızgara |
| `#/ara?q=…` | Ara: Türkçe karakterden bağımsız, eş anlamlılı arama |
| `#/tara` | Kamerayla tara / fotoğraf yükle (modeller yalnızca burada yüklenir) |
| `#/karar` | Sorular ve üç yol: Ver ya da sat · Onar · Geri dönüştür |
| `#/plan` | Planım: cihaz başına adımlar ve ilgili sayfa bağlantıları |
| `#/nereye?yol=ver\|onar\|geri` | Nereye götürürüm?: kanal türleri, yasal dayanak, örnek kanallar |
| `#/veri-sil?cihaz=apple\|android\|samsung\|bilgisayar` | Veri silme rehberi ve resmî Türkçe bağlantılar |
| `#/topluluklar` | Kampanya fikri ve **örnek** okul panosu |
| `#/sor?q=…` | Uyandır'a sor: kaynaklı yanıt asistanı (sağ alttaki "Uyandır'a sor" panelinin tam sayfası) |
| `#/cuzdan` | İyilik Cüzdanı (demo hesabı): puanlar, QR onayı (simülasyon), örnek bağış fonu |
| `#/hakkinda` | Hakkında, etiketlerin anlamı, kaynaklar (`#/hakkinda#kaynaklar`), gizlilik |

## Demo bayrakları ve kısayollar
| Bayrak / tuş | Etki |
|---|---|
| `?warm=1` | Modeller ana sayfa açılınca arka planda yüklenir. **Demoda önerilir**: headless ölçümde Tara'ya girişten sonra Model 1 ≈4,6 sn, Model 2 ≈9,4 sn sürdü |
| `Enter` | Etkin sayfadaki ana düğme (seçenek, çip veya tarama panelindeki bir düğmeye tıklandıktan sonra da) |
| `Shift+D` | Yedek demo fotoğrafı `demo/cekmece.jpg`. **Dosya şu an yok** (kullanıcının çekmesi bekleniyor). Yoksa "Demo fotoğrafı yok" der; test fotoğrafına düşmez |
| `?img=demo/X.jpg` | Tara'da bu fotoğrafı analiz eder (geliştirici testi) |
| `&manual=phone,charger` | `?img=` ile birlikte elle cihaz ekler |
| `&flow=review` / `&flow=plan` | `?img=` ile birlikte Karar'a ya da Plan'a ilerler (cevaplar sırayla evet/hayır doldurulur) |
| `&debug=1` | Tespit güven yüzdeleri ve konsolda `VERIFY` satırları |

Not: `demo/test_coco_kumanda.jpg` lisansı belirsiz bir test görselidir (`.gitignore`'da). Yalnızca geliştirici testi içindir; sunumda kullanılmaz ve Shift+D'nin yedeği değildir.

## Gerçek / simüle / örnek ayrımı
| Bileşen | Seviye | Not |
|---|---|---|
| Seç ve Ara (Türkçe normalleştirme, eş anlamlılar) | Gerçek | Tamamen yerel |
| Karar motoru (`decide.js`) ve üç yol | Gerçek kural motoru | Kurallar Kurul tasarımı. Yasal dayanaklı kısımlar S-044'e bağlı. Onarım yolu nitel öneri; maliyet, süre, tasarruf rakamı yok |
| Model 1, canlı tespit (MediaPipe EfficientDet-Lite0) | Gerçek, tarayıcıda | Doğruluk gerçek cihazlarla ölçülmedi (masa testi bekliyor) |
| Model 2, MobileCLIP-S0 (tanıma, telefon ↔ kumanda doğrulaması) | Gerçek, tarayıcıda | Aynı not |
| Telefon ekranı çatlak ipucu | Gerçek model çıktısı | Karar değil öneri; yalnızca güçlü sinyalde gösterilir |
| "Röntgen" görünümü | Görsel temsil (simüle) | Cihazın içi görülmez: filtre efekti ve nitel bileşen bilgisi. Tek rakamlı değer telefon için (S-036, tek örnek telefon) |
| Nereye götürürüm? kanal türleri | Gerçek bilgi | Belediye merkezi (S-044 Md. 8), satıcı geri alımı ve mağaza kabı (Md. 10), kayıt dışı uyarısı (Md. 11). Örnek kanallar: Getmobil (S-052), EasyCep (S-053), Turkcell (S-040), Vodafone (S-051, haber), MediaMarkt ve Mol-e (S-048, haber). **Örnek; ortaklık yoktur.** Nokta listesi ve harita yok |
| Veri silme bağlantıları | Gerçek | Apple S-042, Google S-043, Samsung S-061. Bilgisayar için doğrulanmış resmî sayfa yok, bağlantı verilmedi |
| Uyandır'a sor (`qa.js`, `data.js` QA, 33 niyet) | Gerçek kural tabanlı eşleştirme; **üretken yapay zekâ değil** | search.js normalizasyonu + anahtar sözcük puanı. Cevaplar yalnızca data.js'deki kaynaklı içerikten; kaynaksız olanlar "Genel öneri / Uyandır hakkında" etiketli. Eşleşme yoksa "Bunu bilmiyorum" + Seç/Ara. Çevrim dışı |
| Tahmini çevresel yarar (Planım, "Teslim ettim / verdim") | Tahmin | `06_etki_analizi/ETKI_DEGERLERI_v1.md` §6 blokları aynen (`IMPACT`, `IMPACT_META`, `IMPACT_TEXT`). Aralık yalnızca telefon (11–34), tablet (16–35), dizüstü (30–73 kg CO₂e), yalnızca ver/sat yolunda (onarımda nitel metin, BK v4 K-01); ikame oranı %30–60 **varsayım**; kaynak S-064–S-074 (üretici çevre raporları). Diğer cihazlar ve geri dönüşüm: nitel metin. Etki dosyası taslak, bağımsız kontrol bekliyor |
| Kutlama anı | Görsel | `prefers-reduced-motion`'da animasyon çizilmez |
| İyilik Cüzdanı | Demo / simülasyon / konsept | Puanlar `localStorage` (`uyandir-wallet-v1`, try/catch). Kurallar sabit ürün kuralı (ver/sat 30, onar 20, geri dönüştür 10), çevresel ölçü değil. "QR'ı okut (demo)" onayı simüle eder. Bağış fonu örnek; gerçek fon yok, puan paraya dönüşmez |
| Topluluklar panosu | Örnek veri | "Örnek veri" etiketli, statik; kullanıcının planı panoya eklenmez |
| watsonx proxy (`proxy.py`) | Gerçek; 2026-11-29'da gerçek anahtarla denendi (us-south) | Asistan: `ibm/granite-4-h-small`. Görsel: `meta-llama/llama-4-maverick-17b-128e-instruct-fp8` (Granite değil). Görsel model markayı okuyabiliyor, modeli güvenilir ayırt edemiyor |
| watsonx model tanıma / Granite RAG | Gerçek entegrasyon kodu; MOCK'ta sabit örnek yanıt | Tahmin doğruluğu ölçülmedi; "AI tahmini; doğrula" |
| Model bazlı etki | Tahmin | `models_db.js` (Karbon uzmanı; 127 kayıt, 38'inde üretim değeri null → tür aralığı). Dosya 8b219e8'de commit edildi (sahibi Karbon uzmanı). e2e hem gerçek dosyanın kopyasıyla hem dosyasız denendi |
| Gerçek hesap, uzak sunucu, veritabanı, harita, nokta listesi, ortaklık | Yok | D-013, D-016. watsonx için yalnızca yerel proxy (D-018) |

Kaynak kimlikleri `SOURCE_REGISTER.md` içindedir. Arayüzde S-kimliği değil okunur ad gösterilir; tam liste `#/hakkinda#kaynaklar`.

## Gizlilik
**watsonx bağlıyken (D-018):** fotoğraf yalnızca kullanıcı "Modelini tanı (watsonx)" düğmesine basıp onay ekranını kabul ederse, ortadan kırpılmış tek kare olarak yerel proxy üzerinden IBM watsonx.ai'ye gönderilir. "Uyandır'a sor" sorusu ve ilgili Uyandır kayıtları da Granite'e gider. Hakkında sayfası bunu yazar; eski "fotoğraf hiçbir sunucuya gönderilmez" cümlesi yalnızca yerel moda sınırlandı. Proxy istek gövdesini ve anahtarı loglamaz.

**Yerel (çevrim dışı) mod:** hesap yoktur; sepet ve cevaplar yalnızca bellekte tutulur (sayfa yenilenince sıfırlanır). Tarayıcıda kalıcı olan yalnızca "yazı boyutu" tercihi ve İyilik Cüzdanı puanlarıdır (demo hesabı, `localStorage`). Soru-cevap asistanı soruları dışarı göndermez. 2026-11-28 geliştirici testinde (headless Chrome, internet ad çözümlemesi kapatılmış) kamera ve fotoğraf akışı boyunca tüm istekler `127.0.0.1` adresine giden GET istekleriydi; dış istek ve GET dışı istek yoktu. "Fotoğrafın sunucuya gönderilmez" cümlesi bu teste dayanarak Hakkında sayfasında yer alır. Ayrıntı: `08_test_ve_kontrol/GELISTIRICI_TEST_v3.md`.

## Dosyalar
| Dosya | İçerik |
|---|---|
| `index.html` | Kabuk: ikon seti, üst menü, mobil alt sekme çubuğu, sayfa bölümleri |
| `style.css` | Görsel sistem (rem tabanlı; "Yazıyı büyüt" 18 → 22 px) |
| `app.js` | Açılış: rotalar, olaylar, klavye, demo bayrakları |
| `router.js` | Hash yönlendirici (odak, başlık, `aria-current`, geri yığını) |
| `core.js` | Yardımcılar, sepet/plan deposu |
| `data.js` | Tek veri kaynağı: katalog, kanal türleri, veri silme rehberleri, kaynaklar, örnek pano |
| `search.js`, `decide.js` | Arama ve karar motoru (saf fonksiyonlar) |
| `flow.js` | Seç, Ara, Karar, Plan |
| `pages.js` | Nereye, Veri silme, Topluluklar, Hakkında |
| `qa.js`, `ask.js` | Soru-cevap eşleştirici ve RAG bağlamı (saf), sohbet arayüzü (panel + `#/sor`) |
| `proxy.py` | Yerel watsonx proxy'si (stdlib): IAM token, `/api/status`, `/api/models`, `/api/vision`, `/api/chat`, MOCK ve kapalı mod |
| `watsonx.js`, `modelmatch.js` | Proxy istemcisi, durum göstergesi, onay ve sonuç bileşeni; MODEL_DB eşleştirme ve model bazlı etki (saf) |
| `.env.example` | `.env.local` şablonu (gerçek `.env.local` git'e girmez) |
| `wallet.js`, `cuzdan.js` | Cüzdan mantığı (saf + localStorage) ve teslim anı / cüzdan sayfası |
| `.nojekyll` | GitHub Pages için (Jekyll işlemesini kapatır) |
| `scan.js` | Tara: tespit, doğrulama, röntgen çizimi, kamera, fotoğraf; modelleri dinamik `import()` ile yükler |
| `ai.js` | Model 2 (MobileCLIP); yalnızca `scan.js` yükler |
| `tests/logic_test.mjs` | Node testleri |
| `vendor/`, `fonts/` | Kütüphane, model ve yazı tipi (Inter, SIL OFL) |

## Bilinen sınırlar
- **Gerçek watsonx çağrısı 2026-11-29'da denendi:** IAM, `/api/models`, sohbet ve görsel çağrıları çalıştı. Proje, watsonx.ai Runtime servisine bağlı olmalı (aksi halde 403 `no_associated_service_instance_error`). Görsel tanımanın doğruluğu ölçülmedi; logo ya da marka yazısı görülmezse model söylenmez.
- watsonx durumu açılışta, pencere odağında ve 30 sn'de bir kontrol edilir; proxy kapanırsa gösterge en geç bu sürede "Çevrim dışı mod"a döner (istek hatasında hemen).
- MODEL_DB eşleşmesi bilerek tutucu: "iPhone 11 Pro" tahmini, DB'de yalnızca "iPhone 11" varsa eşleşmez; kullanıcı "Model bu değil" ile seçer.
- `demo/cekmece.jpg` yok; Shift+D yedek demosu fotoğraf eklenene kadar çalışmaz (T-01).
- Tanıma doğruluğu gerçek telefon/dizüstüyle ölçülmedi; testler sahte kamera ve tek bir test görseliyle yapıldı.
- Model yükleme süresi demo makinesinde ve Zoom açıkken ölçülmedi. Demoda `?warm=1` kullan.
- Sayfa yenilenince plan sıfırlanır (bilinçli: veri saklanmaz). Cüzdan puanları kalır; "Teslim ettim" işareti plan satırıyla birlikte sıfırlanır.
- Asistan anahtar sözcükle eşleştirir; beklenmedik ifadelerde "Bunu bilmiyorum" der ya da yakın bir niyete gidebilir (ör. "bitcoin fiyatı" → fiyat sorusu cevabı). Gerçek kullanıcı sorularıyla denenmedi.
- Etki aralıkları kaynakları S-064–S-074 `SOURCE_REGISTER.md`'de kayıtlı; etki dosyası taslaktır ve bağımsız kontrol bekler.
- 1366×768'de tek cihazlı Karar ekranı alt kısmı hafif kayar; "Planımı göster" düğmesi yapışkandır, her zaman görünür.
- Kumanda için "pilleri ayrı topla" adımı, kaynak gerektirdiği için (AKIS_A §7) eklenmedi.
