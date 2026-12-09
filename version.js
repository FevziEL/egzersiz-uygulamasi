// Sürüm bilgisi ve değişiklik geçmişi. Yeni sürümde: APP_BUILD'i artır, CHANGELOG'un başına ekle,
// ardından `python3 tools/release.py` çalıştır (update.json ve sw.js güncellenir).
const APP_VERSION = "1.3.0";
const APP_BUILD = 4;
const MIN_APK = 2; // bu web paketinin çalışması için gereken en düşük APK versionCode

const CHANGELOG = [
  { v: "1.3.0", date: "2026-12-09", items: [
    "Sıradaki gün: haftalık programında sırada hangi antrenman olduğunu gösterir, tek dokunuşla başlarsın",
    "Hareket değiştir: antrenmanda ya da programda bir hareketi aletlerine uygun bir alternatifle değiştir",
    "Otomatik ilerleme: tüm setlerde hedefe ulaşınca bir sonraki sefer tekrar ya da ağırlık hedefi kendiliğinden artar",
    "Antrenman sonunda yeni rekorlar ve bir sonraki hedefler özeti",
    "Hareket ilerleme grafikleri (en ağır set, tahmini 1RM) ve vücut ölçüleri (kilo, bel) takibi",
    "Antrenman öncesi ~5 dakikalık yönlendirmeli ısınma",
    "Geçmişte takvim görünümü; kayıtları düzenleme ve elle antrenman ekleme",
    "Sihirbazda kısa seviye testi",
    "Yedek hatırlatması (30 günde bir)",
    "Dinlenme ve süreli setlerde son 3 saniye bipi; destekleyen cihazlarda sesli yönlendirme",
    "Düzeltme: ara verilen süre artık antrenman süresine eklenmiyor",
    "Düzeltme: küçük ekran ve büyük yazı tipinde alt menü taşmıyor",
    "Düzeltme: bazı özel kas grubu adlarında Hareketler sekmesinin bozulması",
    "Düzeltme: “Son 7 gün” sayısı takvim günlerine göre; web sürümünde yanlış güncelleme bandı",
    "Ayarlar katlanabilir bir bölüme taşındı"
  ] },
  { v: "1.2.0", date: "2026-12-09", items: [
    "Yeni “Bana program oluştur” sihirbazı: aletlerini (dumbbell, kettlebell, halter, bench, barfiks barı, direnç bandı, paralel bar) ve seviyeni (başlangıç, orta, ileri) seç, haftalık program hazırlansın",
    "Programlar araştırmaya dayalı: ACSM ilerleme modelleri, tüm vücut / üst-alt / itme-çekme-bacak bölünmeleri",
    "Hareket kütüphanesi 20'den 71 harekete çıktı; alet etiketleri ve “aletlerime uygun” filtresi",
    "Haftalık gün planı ve programa özel dinlenme süresi",
    "İlerleme önerisi: geçen sefer hedefi tuttuysan ağırlığı ya da tekrarı artırmanı önerir",
    "Yeni hareketler için figürler (menteşe, bench press)"
  ] },
  { v: "1.1.0", date: "2026-12-09", items: [
    "Otomatik güncelleme: uygulama yeni sürümleri kendisi indirir, yeniden kurulum gerekmez",
    "Yeni “Yenilikler” sekmesi: sürüm bilgisi, güncelleme denetimi ve değişiklik geçmişi",
    "Hatırlatma bildirimleri artık uygulama kapalıyken de geliyor (Android)",
    "Yarım kalan antrenman kaydediliyor; kaldığın yerden devam edebilirsin",
    "Android geri tuşu antrenmanı kapatmıyor, duraklatıyor",
    "Antrenman sırasında ekran kapanmıyor; zamanlayıcılar ekran kapansa da doğru sayıyor",
    "Bip sesinin birkaç kez sonra susması düzeltildi; titreşim eklendi",
    "Ağırlıkta virgüllü giriş (ör. 2,5 kg) düzeltildi",
    "Süreli harekette erken bitirince geçen süre kaydediliyor",
    "Yedek dosya olarak kaydediliyor; içe aktarmada tüm dosyalar seçilebiliyor",
    "Programda hareket sırasını değiştirme",
    "Silinen özel hareketler geçmişte doğru adla görünüyor",
    "Onay pencereleri uygulama içi tasarıma geçti",
    "Hareket listesinde pil dostu sabit görseller"
  ] },
  { v: "1.0.0", date: "2026-12-09", items: [
    "İlk sürüm: hareket kütüphanesi, programlar, set takibi, dinlenme zamanlayıcısı",
    "Ağırlık takibi, kişisel rekorlar, istatistikler",
    "Haftalık hedef ve günlük hatırlatma, yedekleme"
  ] }
];
