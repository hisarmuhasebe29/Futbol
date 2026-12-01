'use strict';
/* =========================================================
   PROFESYONEL ÇEVRİM İÇİ FUTBOL   ·   ss_shim.js
   Son Şampiyon'dan alınan Beceri Oyunları (skills3d.js) ve Takım Maçı (team3d.js) motorları için uyum katmanı:
   oyuncu profili, yetenek değerleri, isim, istatistik, duraklatma menüsü ve dönüş ekranı PÇF'ye bağlanır.
   ========================================================= */
let stats = { retries:0, tackles:0, lvls:0, dmg:0 };
function newStats(){ return { retries:0, tackles:0, lvls:0, dmg:0 }; }
let PNAME = 'Oyuncu';
/* yetenek: seviyeyle hafifçe artar (para ile değil, oynayarak) */
function playerProfile(){ const P = prof(), lv = levelOf(P.xp), k = KITS[0], b = 70 + Math.min(20, lv);
  return { name:P.name || 'Oyuncu', num:P.num, pos:P.pos, foot:P.foot, shirt:k.shirt, stripe:k.stripe, shorts:k.shorts, socks:k.socks, boots:P.boot,
    stats:{ hiz:b, sut:b, calim:b, guc:b - 4, day:b } }; }
const PST = k => (playerProfile().stats[k] - 40) / 59;
function nm(s){ return typeof s === 'string' ? s.replace(/Issem/g, PNAME).replace(/ISSEM/g, PNAME.toLocaleUpperCase('tr-TR')) : s; }
const PAUSE_BTN = { x:W - 52, y:10, w:40, h:36 };
function drawPause(c){
  c.fillStyle = 'rgba(0,0,0,.72)'; c.fillRect(0, 0, W, H);
  txt(c, 'DURAKLATILDI', 480, 160, 42, '#f2c230', 'center', 'italic 900');
  button(c, { x:330, y:200, w:300, h:54 }, '▶  Devam', true, gameTime);
  button(c, { x:330, y:266, w:300, h:50, size:20 }, '↺  Yeniden başla');
  button(c, { x:330, y:328, w:300, h:50, size:20 }, '⌂  Ana menü');
}
/* oyuncunun kendi karakteri (Son Şampiyon'daki Issem'in yerine) */
function pcfSyncLook(){ const P = prof(); PNAME = (P.name || 'Oyuncu').trim() || 'Oyuncu'; if (typeof NAMES !== 'undefined') NAMES.issem = PNAME.toLocaleUpperCase('tr-TR');
  const L = lookFrom(P, 0, false, P.num, P.name); LOOK.issem = Object.assign({}, LOOK.issem || {}, L, { headband:null, __sig:null }); }
function toCover(){ showControls(null); try { crowdAmb(false); } catch(e){} cur = Menu(); }
/* XP ver (madalya / takım maçı) */
function pcfGiveXP(n){ const P = prof(), lv0 = levelOf(P.xp); P.xp += n; persist(); return levelOf(P.xp) > lv0; }
