# Egzersiz

Türkçe arayüzlü, çevrimdışı çalışan egzersiz takip uygulaması (PWA). Sunucu gerektirmez; veriler tarayıcıda (localStorage) tutulur.

## Özellikler
- 20 hazır hareket (çoğu için animasyonlu çubuk figür) + kendi hareketini ekleme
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
