'use strict';
/* =========================================================
   PROFESYONEL ÇEVRİM İÇİ FUTBOL   ·   brand.js
   Oyunun kendi logosu (kalkan + top + PÇF) — tuvale çizilir; açılış, menü, reklam panoları, ikon hep buradan.
   LOGO_V: 'A' klasik kalkan · 'B' modern köşeli · 'C' turuncu arma
   ========================================================= */
let LOGO_V = 'A';
const BRAND = { name:'Profesyonel Çevrim İçi Futbol', short:'PÇF' };
function pcfBall(c, x, y, r){
  c.save(); c.translate(x, y); c.scale(r / 48, r / 48);
  c.fillStyle = '#fff'; c.strokeStyle = '#111'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 48, 0, Math.PI * 2); c.fill(); c.stroke();
  const poly = pts => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); };
  c.fillStyle = '#111';
  poly([[0, -16], [15.2, -4.9], [9.4, 12.9], [-9.4, 12.9], [-15.2, -4.9]]);
  poly([[0, -48], [11, -41], [7, -31], [-7, -31], [-11, -41]]);
  poly([[45.6, -14.8], [44, -1.5], [33.5, 4], [29.5, -9.4], [37, -20]]);
  poly([[28.2, 38.8], [17, 44], [9, 36], [17.5, 24.6], [29.6, 27]]);
  poly([[-28.2, 38.8], [-29.6, 27], [-17.5, 24.6], [-9, 36], [-17, 44]]);
  poly([[-45.6, -14.8], [-37, -20], [-29.5, -9.4], [-33.5, 4], [-44, -1.5]]);
  c.lineWidth = 2.6; c.beginPath(); [[0, -16, 0, -31], [15.2, -4.9, 29.5, -9.4], [9.4, 12.9, 17.5, 24.6], [-9.4, 12.9, -17.5, 24.6], [-15.2, -4.9, -29.5, -9.4]].forEach(l => { c.moveTo(l[0], l[1]); c.lineTo(l[2], l[3]); }); c.stroke();
  c.globalAlpha = .3; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(-16, -22, 14, 8, -.5, 0, Math.PI * 2); c.fill();
  c.restore();
}
function pcfStar(c, x, y, r){ c.beginPath(); for (let i = 0; i < 10; i++){ const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); }
/* logo: (cx, cy) merkez, h yükseklik (piksel); SVG'deki 300x340 tasarımın ölçeklenmiş hali */
function drawLogo(c, cx, cy, h, v){
  v = v || LOGO_V; const s = h / 340; c.save(); c.translate(cx - 150 * s, cy - 170 * s); c.scale(s, s);
  const path = d => { const p = new Path2D(d); return p; };
  if (v === 'A'){
    c.fillStyle = '#f2c230'; c.fill(path('M150 12 L272 46 L268 170 C262 250 210 296 150 326 C90 296 38 250 32 170 L28 46 Z'));
    const g = c.createLinearGradient(0, 26, 0, 309); g.addColorStop(0, '#1f4fb8'); g.addColorStop(1, '#0c2366'); c.fillStyle = g;
    c.fill(path('M150 26 L258 56 L254 170 C248 240 202 282 150 309 C98 282 52 240 46 170 L42 56 Z'));
    c.fillStyle = 'rgba(255,255,255,.08)'; c.fill(path('M150 26 L258 56 L256 110 L44 110 L42 56 Z'));
    c.fillStyle = '#f2c230'; pcfStar(c, 105, 66, 15); pcfStar(c, 150, 56, 15); pcfStar(c, 195, 66, 15);
    pcfBall(c, 150, 134, 50);
    c.font = 'italic 900 74px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineWidth = 6; c.strokeStyle = '#0b1530'; c.strokeText('PÇF', 150, 246); c.fillStyle = '#fff'; c.fillText('PÇF', 150, 246);
    c.fillStyle = '#c99a12'; c.beginPath(); c.moveTo(30, 266); c.lineTo(16, 288); c.lineTo(40, 286); c.closePath(); c.fill(); c.beginPath(); c.moveTo(270, 266); c.lineTo(284, 288); c.lineTo(260, 286); c.closePath(); c.fill();
    c.fillStyle = '#f2c230'; rr(c, 30, 260, 240, 26, 5); c.fill(); c.fillStyle = '#0c2366'; c.font = '900 13px ' + FONT; c.fillText('PROFESYONEL ÇEVRİM İÇİ FUTBOL', 150, 278, 228);
  } else if (v === 'B'){
    c.fillStyle = '#fff'; c.fill(path('M150 10 L276 52 L276 176 L150 330 L24 176 L24 52 Z'));
    const g = c.createLinearGradient(38, 24, 262, 309); g.addColorStop(0, '#1fbf6a'); g.addColorStop(.5, '#0d7a42'); g.addColorStop(.5, '#0f1a2e'); g.addColorStop(1, '#1c2b4a'); c.fillStyle = g;
    c.fill(path('M150 24 L262 61 L262 171 L150 309 L38 171 L38 61 Z'));
    c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineWidth = 5; [[80, .9], [96, .6], [112, .35]].forEach(([r, a]) => { c.globalAlpha = a; c.beginPath(); c.arc(154, 114, r, Math.PI * 1.02, Math.PI * 1.42); c.stroke(); }); c.globalAlpha = 1;
    pcfBall(c, 154, 114, 56);
    c.font = '900 70px ' + FONT; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#0f1a2e'; c.strokeText('PÇF', 150, 226); c.fillStyle = '#fff'; c.fillText('PÇF', 150, 226);
    c.fillStyle = '#1fbf6a'; c.fillRect(112, 252, 76, 5);
  } else {
    c.fillStyle = '#111827'; c.fill(path('M40 60 Q150 0 260 60 L260 180 Q252 268 150 326 Q48 268 40 180 Z'));
    const inner = path('M54 70 Q150 18 246 70 L246 178 Q238 254 150 307 Q62 254 54 178 Z'), g = c.createLinearGradient(0, 18, 0, 307); g.addColorStop(0, '#ff7a1a'); g.addColorStop(1, '#c2410c'); c.fillStyle = g; c.fill(inner);
    c.save(); c.clip(inner); c.fillStyle = '#111827'; c.fillRect(54, 168, 192, 76); c.restore();
    c.font = '900 66px ' + FONT; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText('PÇF', 150, 231);
    pcfBall(c, 150, 103, 55);
    c.font = '900 12px ' + FONT; c.fillText('PROFESYONEL · ÇEVRİM İÇİ', 150, 276);
  }
  c.restore();
}
/* reklam panosu dokusu: logo + yazı dönüşümlü */
function pcfAdStrip(c, w, h, n){
  const seg = w / n, cols = [['#0c2366', '#f2c230'], ['#ffffff', '#0c2366'], ['#0f1a2e', '#2ecc71'], ['#b3122e', '#ffffff']];
  for (let i = 0; i < n; i++){ const [bg, fg] = cols[i % cols.length], x = i * seg; c.fillStyle = bg; c.fillRect(x, 0, seg, h);
    if (i % 2 === 0){ drawLogo(c, x + h * .55, h / 2, h * .9); c.fillStyle = fg; c.font = 'italic 900 ' + Math.round(h * .5) + 'px ' + FONT; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('PÇF', x + h * 1.1, h / 2 + 2, seg - h * 1.25); }
    else { c.fillStyle = fg; c.font = 'italic 900 ' + Math.round(h * .36) + 'px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(i % 4 === 1 ? 'PROFESYONEL ÇEVRİM İÇİ FUTBOL' : 'ADİL OYUN · PARA İLE KAZANMA YOK', x + seg / 2, h / 2 + 2, seg - 16); } }
}
