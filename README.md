# Profesyonel Çevrim İçi Futbol (PÇF)

Telefonda oynanan, beceri odaklı, 1. ve 3. şahıs bakışlı çevrim içi futbol oyunu (PWA, Three.js).

- Her oyuncu tek bir futbolcuyu yönetir; şut gücü basılı tutma süresi, yön kamera/nişan, falso bırakırken joystik.
- Çevrim içi oda (4 harfli kod) — 1'e 1, 2'ye 2, 3'e 3, 4'e 4; boş yerleri botlar doldurur.
- Botlara karşı maç ve antrenman modu.
- Maç sonu istatistikleri, maçın oyuncusu, puan / rütbe (Bronz → Usta), seviye ile açılan görünümler.
- Para ile satın alma yok.

## Yayınlama (GitHub Pages)
Tüm dosyaları depo köküne yükleyin, Settings → Pages → "Deploy from a branch" → main / root.
Yeni sürümde: `version.json`, `core.js` içindeki `VERSION`, `sw.js` içindeki `CACHE` ve `V`, `index.html` içindeki `?v=` birlikte artırılır.
