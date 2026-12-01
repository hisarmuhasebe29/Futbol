'use strict';
/* =========================================================
   PROFESYONEL ÇEVRİM İÇİ FUTBOL   ·   pcf_data.js
   Profil (telefonda saklanır) · puan / rütbe · seviye ve açılan görünümler · takım formaları · hızlı sohbet
   Hiçbir şey parayla satılmaz: görünümler oynadıkça (seviye atladıkça) açılır.
   ========================================================= */
const HAIRS = [['short', 'Kısa'], ['spiky', 'Dikenli'], ['curly', 'Kıvırcık'], ['bald', 'Kazınmış'], ['long', 'Uzun'], ['bun', 'Topuz'], ['mohawk', 'Mohikan']];
const HAIR_LV = { short:1, spiky:1, curly:1, bald:1, long:3, bun:5, mohawk:8 };
const P_SKINS = ['#f1c9a5', '#e8b98f', '#d8a47f', '#c48d68', '#a86f4c', '#8d5a3b', '#6b4329', '#4f3020'];
const HAIRC = ['#111111', '#2a1a10', '#3a2414', '#5a3a1a', '#8a5a2a', '#c9a35a', '#d9d4c8', '#b3122e'];
const HAIRC_LV = [1, 1, 1, 1, 1, 2, 6, 10];
const FACES = [['oval', 'Oval'], ['round', 'Yuvarlak'], ['square', 'Köşeli']];
const BEARDS = [[null, 'Yok'], ['stubble', 'Kirli sakal'], ['goatee', 'Keçi sakal'], ['full', 'Dolgun sakal']];
const BEARD_LV = { stubble:1, goatee:2, full:4 };
const BOOTS = [['#111111', 'Siyah', 1], ['#ffffff', 'Beyaz', 1], ['#f2c230', 'Altın', 4], ['#ff3b3b', 'Kırmızı', 2], ['#2ecc71', 'Yeşil', 3], ['#3a7bff', 'Mavi', 3], ['#ff7a1a', 'Turuncu', 5], ['#e056fd', 'Mor', 7]];
const CELEBS = [['fist', 'Yumruk', 1], ['arms', 'Kollar açık', 1], ['slide', 'Dizüstü kayma', 3], ['jump', 'Zıplama', 5], ['point', 'Gökyüzünü göster', 8]];
const POSITIONS = [['FW', 'Forvet'], ['MF', 'Orta saha'], ['DF', 'Defans'], ['GK', 'Kaleci']];

const RANKS = [[0, 'Bronz', '#cd7f32'], [300, 'Gümüş', '#c0c7d1'], [700, 'Altın', '#f2c230'], [1200, 'Platin', '#6fe3d6'], [1800, 'Elmas', '#7fb3ff'], [2600, 'Usta', '#ff6a3a']];
function rankOf(pts){ let r = RANKS[0]; for (const q of RANKS) if (pts >= q[0]) r = q; const i = RANKS.indexOf(r), nx = RANKS[i + 1];
  return { name:r[1], col:r[2], i, next:nx ? nx[0] : null, base:r[0], prog:nx ? (pts - r[0]) / (nx[0] - r[0]) : 1 }; }
const levelOf = xp => Math.floor(Math.sqrt(Math.max(0, xp) / 120)) + 1;
const xpFor = lv => (lv - 1) * (lv - 1) * 120;

const PROF_DEF = { name:'', num:10, pos:'FW', skin:'#d8a47f', hair:'#2a1a10', hs:'short', face:'oval', beard:null, boot:'#111111', celeb:'fist', hgt:1, foot:'Sağ',
  pts:0, xp:0, games:0, wins:0, draws:0, losses:0, goals:0, assists:0, shots:0, sot:0, saves:0, tackles:0, motm:0, best:0, hist:[] };
function prof(){ if (!SAVE.prof) SAVE.prof = Object.assign({}, PROF_DEF); for (const k in PROF_DEF) if (SAVE.prof[k] === undefined) SAVE.prof[k] = PROF_DEF[k]; return SAVE.prof; }
const myName = () => (prof().name || 'Oyuncu').slice(0, 14);

/* takımlar: forma renkleri (kaleci ayrı) */
const KITS = [
  { code:'LAC', name:'LACİVERT', shirt:'#14306b', stripe:'#f2c230', shorts:'#0c1c44', socks:'#14306b', gk:{ shirt:'#2ecc71', stripe:'#0b5', shorts:'#0e3b22', socks:'#2ecc71' }, col:'#3a7bff' },
  { code:'TUR', name:'TURUNCU', shirt:'#ff7a1a', stripe:'#111111', shorts:'#111111', socks:'#ff7a1a', gk:{ shirt:'#e056fd', stripe:'#4a0d5a', shorts:'#2a0a33', socks:'#e056fd' }, col:'#ff7a1a' },
];
/* oyuncu görünümü (profil → LOOK) */
function lookFrom(p, team, gk, num, name){
  const K = KITS[team], kit = gk ? K.gk : K;
  return { sh:1, skin:p.skin, hair:p.hair, hs:p.hs, face:p.face, beard:p.beard ? p.hair : null, bs:p.beard || 'stubble', shirt:kit.shirt, stripe:kit.stripe, shorts:kit.shorts, socks:kit.socks,
    shoes:p.boot || '#111111', hgt:.96 + (p.hgt || 1) * .06, wt:1, num:String(num), nm:(name || '').toUpperCase().slice(0, 10), ls:gk ? 1 : 0, gloves:gk ? 1 : 0, __sig:null };
}
/* botlar: her biri farklı görünüm (isim + yüz) */
const BOT_NAMES = ['Kaan', 'Emre', 'Burak', 'Mert', 'Arda', 'Deniz', 'Ozan', 'Cem', 'Efe', 'Can', 'Tuna', 'Umut', 'Selim', 'Barış', 'Kerem', 'Yiğit', 'Onur', 'Eren'];
function botProf(seed){
  let s = (seed * 2654435761) >>> 0; const R = () => { s = (s + 0x6D2B79F5) >>> 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  const P = a => a[Math.floor(R() * a.length)], skin = P(P_SKINS), dark = parseInt(skin.slice(1, 3), 16) < 0xb0;
  return { name:P(BOT_NAMES), skin, hair:dark ? P(['#111111', '#1a1410']) : P(HAIRC.slice(0, 6)), hs:P(HAIRS)[0], face:P(FACES)[0], beard:R() < .3 ? P(['stubble', 'goatee']) : null, boot:P(BOOTS)[0], hgt:R() };
}
/* hızlı sohbet (daire menü) */
const QCHAT = ['Pas ver!', 'Güzel pas!', 'Şut çek!', 'Güzel şut!', 'Geri dön!', 'Bende!', 'Üzgünüm', 'İyi oyun!'];
/* maç sonu puanı */
function matchPoints(res, rating, bots){ const base = res > 0 ? 20 : res === 0 ? 6 : -12; return Math.round((base + (rating - 6) * 3) * (bots ? .5 : 1)); }
function playerRating(s, gk){
  let r = 6 + s.g * 1.0 + s.a * .7 + s.sot * .25 + s.tk * .3 + s.sv * .55 + (s.pa >= 3 ? (s.pc / s.pa - .6) * 1.5 : 0) + (s.win > 0 ? .4 : s.win < 0 ? -.3 : 0) - (gk ? s.ga * .25 : 0);
  return Math.round(clamp(r, 3, 10) * 10) / 10;
}
