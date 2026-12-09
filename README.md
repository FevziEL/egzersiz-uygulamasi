# Egzersiz

Türkçe arayüzlü, çevrimdışı çalışan egzersiz takip uygulaması (PWA). Sunucu gerektirmez; veriler tarayıcıda (localStorage) tutulur.

## Özellikler
- 20 hazır hareket + kendi hareketini ekleme
- Hazır programlar ve özel program oluşturma
- Set set antrenman akışı, süreli hareketler için sayaç, set arası dinlenme zamanlayıcısı
- Geçmiş, istatistikler (seri, toplam süre/tekrar, son 7 gün grafiği)
- JSON olarak yedekleme / geri yükleme
- Telefona yüklenebilir, çevrimdışı çalışır

## Çalıştırma
```
python3 -m http.server 8000
```
Ardından `http://localhost:8000` adresini aç. Telefonda "Ana ekrana ekle" ile yükleyebilirsin.
