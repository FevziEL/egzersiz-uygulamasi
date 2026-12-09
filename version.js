// Sürüm bilgisi ve değişiklik geçmişi. Yeni sürümde: APP_BUILD'i artır, CHANGELOG'un başına ekle,
// ardından `python3 tools/release.py` çalıştır (update.json ve sw.js güncellenir).
const APP_VERSION = "1.1.0";
const APP_BUILD = 2;
const MIN_APK = 2; // bu web paketinin çalışması için gereken en düşük APK versionCode

const CHANGELOG = [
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
