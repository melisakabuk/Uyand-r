# Uyandır: cihazın için doğru adım (prototip, Seçenek A)

Elindeki eski, bozuk ya da kullanmadığın elektronik cihaz için "ver ya da sat, onar ya da doğru yere bırak" kararını veren, veri silmeyi akışın içine koyan ve resmî bırakma kanallarını gösteren çok sayfalı web sitesi. Cihaza üç yoldan girilir: **listeden seç**, **adını yaz**, **kamerayla tara**. Kamera bunlardan yalnızca biridir. Seç ve Ara yolları yapay zekâ modeli yüklemeden çalışır.

Kapsam ve kararlar: `04_urun/KAPSAM_GENISLETME.md` (Seçenek A), `DECISION_LOG.md` D-015 ve D-016, mimari `05_prototip/mimari/MIMARI_A.md`, ekranlar `04_urun/tasarim/AKIS_A.md`.

## Gereksinimler
- Python 3 (yalnızca yerel statik sunucu için; paket gerekmez).
- Chrome ya da Edge (güncel). Kamera için `http://127.0.0.1` adresi yeterlidir.
- İnternet gerekmez: yazı tipi, kütüphaneler ve modeller `fonts/` ve `vendor/` klasörlerindedir, CDN kullanılmaz.

## Çalıştırma (tek komut)
- `baslat.bat` dosyasına çift tıkla. Ya da bu klasörde: `python -m http.server 8000 --bind 127.0.0.1`
- Tarayıcıda `http://127.0.0.1:8000/` adresini aç.
- Dosyayı çift tıklayıp `file://` ile açma. Bu durumda modeller yüklenmez.
- Mantık testleri (Node 22): `node tests/logic_test.mjs` (arama ve karar motoru, 50 kontrol).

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
| Topluluklar panosu | Örnek veri | "Örnek veri" etiketli, statik; kullanıcının planı panoya eklenmez |
| Hesap, sunucu, veritabanı, harita, nokta listesi, ortaklık, watsonx | Yok | D-013, D-016 |

Kaynak kimlikleri `SOURCE_REGISTER.md` içindedir. Arayüzde S-kimliği değil okunur ad gösterilir; tam liste `#/hakkinda#kaynaklar`.

## Gizlilik
Sunucu ve hesap yoktur; sepet ve cevaplar yalnızca bellekte tutulur (sayfa yenilenince sıfırlanır). Tek kalıcı tercih "yazı boyutu"dur (tarayıcıda). 2026-11-28 geliştirici testinde (headless Chrome, internet ad çözümlemesi kapatılmış) kamera ve fotoğraf akışı boyunca tüm istekler `127.0.0.1` adresine giden GET istekleriydi; dış istek ve GET dışı istek yoktu. "Fotoğrafın sunucuya gönderilmez" cümlesi bu teste dayanarak Hakkında sayfasında yer alır. Ayrıntı: `08_test_ve_kontrol/GELISTIRICI_TEST_v3.md`.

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
| `scan.js` | Tara: tespit, doğrulama, röntgen çizimi, kamera, fotoğraf; modelleri dinamik `import()` ile yükler |
| `ai.js` | Model 2 (MobileCLIP); yalnızca `scan.js` yükler |
| `tests/logic_test.mjs` | Node testleri |
| `vendor/`, `fonts/` | Kütüphane, model ve yazı tipi (Inter, SIL OFL) |

## Bilinen sınırlar
- `demo/cekmece.jpg` yok; Shift+D yedek demosu fotoğraf eklenene kadar çalışmaz (T-01).
- Tanıma doğruluğu gerçek telefon/dizüstüyle ölçülmedi; testler sahte kamera ve tek bir test görseliyle yapıldı.
- Model yükleme süresi demo makinesinde ve Zoom açıkken ölçülmedi. Demoda `?warm=1` kullan.
- Sayfa yenilenince plan sıfırlanır (bilinçli: veri saklanmaz).
- 1366×768'de tek cihazlı Karar ekranı alt kısmı hafif kayar; "Planımı göster" düğmesi yapışkandır, her zaman görünür.
- Kumanda için "pilleri ayrı topla" adımı, kaynak gerektirdiği için (AKIS_A §7) eklenmedi.
