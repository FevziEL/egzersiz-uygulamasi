# Egzersiz

Türkçe arayüzlü, çevrimdışı çalışan egzersiz takip uygulaması (PWA). Sunucu gerektirmez; veriler tarayıcıda (localStorage) tutulur.

## Özellikler
- **Program oluşturucu:** aletlerini (dumbbell, kettlebell, halter, bench, barfiks barı, direnç bandı, paralel bar) ve seviyeni (başlangıç/orta/ileri) seç; haftalık program hazırlanır (`generator.js`)
- 71 hareket (animasyonlu çubuk figürler, alet etiketleri) + kendi hareketini ekleme
- Sıradaki gün göstergesi, hareket değiştirme (aletlerine uygun alternatifler), otomatik çift ilerleme ve rekor özeti
- Yönlendirmeli ısınma, son 3 saniye bipi, destekleyen tarayıcılarda sesli yönlendirme
- Takvim görünümü, geçmiş kaydı düzenleme / elle ekleme, hareket ilerleme grafikleri, vücut ölçüleri, yedek hatırlatması
- Sihirbazda kısa seviye testi
- Hazır programlar ve özel program oluşturma
- Set set antrenman akışı, süreli hareketler için sayaç, set arası dinlenme zamanlayıcısı
- Ağırlık (kg) takibi, "geçen sefer" hatırlatması, kişisel rekorlar ve toplam hacim
- Haftalık hedef (gün) ve günlük hatırlatma (uygulama açıkken/arka plandayken bildirim)
- Geçmiş, istatistikler (seri, toplam süre/tekrar, son 7 gün grafiği)
- JSON olarak yedekleme / geri yükleme
- Telefona yüklenebilir, çevrimdışı çalışır

## Çalıştırma
```
python3 -m http.server 8000
```
Ardından `http://localhost:8000` adresini aç. Telefonda "Ana ekrana ekle" ile yükleyebilirsin.

## Yayınlama (GitHub Pages)
`.github/workflows/pages.yml` uygulamayı `main` dalına her push'ta GitHub Pages'e yayınlar.
Etkinleştirmek için: depo **Settings → Pages → Source: GitHub Actions**.
Not: Pages yayını herkese açık bir adres oluşturur; özel depolarda Pages için uygun GitHub planı gerekir.

## Android APK
`android/` klasörü, web uygulamasını bir WebView içine gömen küçük bir Android projesidir (web dosyaları derleme sırasında depo kökünden kopyalanır).
```
cd android
echo "sdk.dir=/Android/SDK/YOLU" > local.properties
gradle assembleDebug        # çıktı: app/build/outputs/apk/debug/app-debug.apk
```
Gereken: JDK 17+, Android SDK (platform 34, build-tools 34). Güncelleyici testleri: `gradle testDebugUnitTest`.

**Önemli:** Yeni APK'lar eskisinin üzerine ancak aynı imza anahtarıyla kurulur. Anahtarı (debug.keystore) kaybetme; kaybedilirse kullanıcıların uygulamayı silip yeniden kurması (ve verileri yedekten geri yüklemesi) gerekir.

## Otomatik güncelleme
Android uygulaması açılışta (en fazla 6 saatte bir) ve "Yenilikler → Güncellemeleri denetle" ile
`https://raw.githubusercontent.com/FevziEL/egzersiz-uygulamasi/HEAD/update.json` dosyasına bakar.
Yeni yapı varsa web dosyalarını indirir, her birini SHA-256 ile doğrular ve "Şimdi yenile" ile uygular; APK'yı yeniden kurmak gerekmez.
Yerel (native) kod değiştiyse `minApk` artırılır; uygulama yeni APK'yı indirme bağlantısı gösterir (GitHub Releases'teki `Egzersiz.apk`).

Yeni sürüm yayınlamak:
1. `version.js`: `APP_VERSION`, `APP_BUILD` (+1) ve `CHANGELOG`'u güncelle. Native kod değiştiyse `android/app/build.gradle` versionCode'u ve `MIN_APK`'yı artır.
2. `python3 tools/release.py` → `update.json` ve `sw.js` güncellenir.
3. Commit + varsayılan dala push. Kurulu uygulamalar güncellemeyi alır.

Not: Güncelleme adresinin çalışması için deponun herkese açık olması gerekir (özel depoda raw dosyalar 404 döner; uygulama bu durumda "güncelleme sunucusu bulunamadı" der ve normal çalışmaya devam eder).

## Program oluşturucunun dayanakları
- ACSM (2009) *Progression Models in Resistance Training for Healthy Adults*: başlangıç 2–3 gün/hafta ve 8–12 tekrar, orta 3–4 gün, ileri 4–5 gün; ilerledikçe daha ağır yük ve hacim. https://pubmed.ncbi.nlm.nih.gov/19204579/
- r/bodyweightfitness *Recommended Routine*: squat, itme, çekme, kalça menteşesi ve karın hareketlerini dengeleyen tüm vücut yapısı; 3 set, ~90 sn dinlenme.
- Yaygın bölünmeler: 4 günlük üst/alt, 6 günlük itme/çekme/bacak (ör. muscleandstrength.com dumbbell/kettlebell programları).
