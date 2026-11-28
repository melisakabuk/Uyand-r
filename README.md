# Uyandır — prototip

Çekmecedeki atıl cihazları kamerayla tanıyan, "röntgen" katmanıyla içlerini gösteren ve her cihazı bağışa ya da lisanslı geri dönüşüme yönlendiren web uygulaması.

## Çalıştırma
1. `baslat.bat` dosyasına çift tıkla (Python gerekir). Ya da bu klasörde: `python -m http.server 8000`
2. Tarayıcıda `http://127.0.0.1:8000` aç (Chrome veya Edge). Kamera izni ver.
3. Dosyayı doğrudan çift tıklayarak (`file://`) açma; model yüklenmez.

## Demo modu
`http://127.0.0.1:8000/index.html?img=demo/DOSYA.jpg` → hazır fotoğrafı analiz eder (canlı kamera aksarsa yedek).

## Teknik (iki yapay zekâ modeli, tamamen tarayıcıda, internetsiz)
- **Model 1 — canlı nesne tespiti:** MediaPipe Tasks Vision 0.10.14 + EfficientDet-Lite0 (COCO). Telefon, dizüstü, klavye, fare, kumanda, TV/monitör.
- **Model 2 — görsel-dil modeli:** MobileCLIP-S0 (Transformers.js 3.2.4, fp16, ~23 MB görüntü kodlayıcısı; q8 sürümü bozuk sonuç verdiği için kullanılmıyor). "Ortadaki nesneyi tanı" (tablet, şarj aleti, kablo, kulaklık, powerbank), Model 1 kutularında telefon ↔ kumanda doğrulaması (telefonun arkası kumanda sanılıyordu) ve telefon ekranı için çatlak/sağlam ipucu. Metin gömmeleri önceden hesaplandı (`vendor/models/clip_text_embeds.json`).
- Doğruluk gerçek cihazlarla henüz ölçülmedi; ipuçları karar değil öneridir.
- Kısayollar: `Enter` = ana buton · `Shift+D` = `demo/cekmece.jpg` yedek demosu · `?debug=1` = güven yüzdeleri.
- Yazı tipi: Inter (SIL OFL, `fonts/`). İkonlar Lucide stilinde elle çizildi.
- Sunucu, veritabanı, API anahtarı yok.

## Veri etiketleri
- Röntgendeki rakamlı değerler yalnızca telefon için: 36 mg altın, 90 mg gümüş — **tek bir telefonun analizi** (Plymouth Üniv., 2019; S-036). Diğerleri nitel bileşen bilgisi.
- Bağış eşleştirmesi, toplama noktası ve okul panosu **örnek veridir**; gerçek kurum veya ortaklık yoktur.
- Veri silme adımları geneldir; Apple ve Android resmî Türkçe rehber bağlantıları doğrulandı (S-044).

## Dosyalar
`index.html` · `style.css` · `app.js` (uygulama) · `ai.js` (2. model) · `data.js` (içerik ve etiketler) · `dev_test_ai.html` (geliştirici testi) · `vendor/` (kütüphane ve model) · `demo/` (test görselleri; `test_coco_kumanda.jpg` yalnızca test içindir, sunumda kullanılmaz).
