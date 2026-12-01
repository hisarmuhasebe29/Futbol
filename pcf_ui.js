'use strict';
/* =========================================================
   PROFESYONEL ÇEVRİM İÇİ FUTBOL   ·   pcf_ui.js — ekranlar
   Açılış · ana menü · hızlı maç (botlara karşı) · çevrim içi oda (kur / katıl, takım ve mevki seçimi) ·
   antrenman · oyuncum (karakter) · profil (puan, rütbe, istatistik) · ayarlar · maç sonu · ana döngü
   ========================================================= */
function fs(){ try { const d = document.documentElement; if (d.requestFullscreen && !document.fullscreenElement) d.requestFullscreen().catch(() => {});
  if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); } catch(e){} }
function uiBtn(c, b, s, o = {}){ const on = o.on, dis = o.dis; c.fillStyle = dis ? 'rgba(60,66,80,.85)' : o.bg || (on ? '#f2c230' : 'rgba(12,35,102,.92)'); rr(c, b.x, b.y, b.w, b.h, o.r || 12); c.fill();
  c.strokeStyle = on ? '#fff176' : 'rgba(255,255,255,.22)'; c.lineWidth = 2; c.stroke(); txt(c, s, b.x + b.w / 2, b.y + b.h / 2 + (o.size || 20) * .36, o.size || 20, dis ? '#aab' : on ? '#0c2366' : '#fff', 'center', 'bold', 0, b.w - 14); }
const B_ = (x, y, w, h) => ({ x, y, w, h });
const BACK = B_(16, 14, 110, 40);
function askText(q, def, max){ const s = window.prompt(q, def || ''); if (s == null) return null; return s.trim().slice(0, max || 14); }
/* arka plan: stat (yavaş dönen kamera) */
const BG3 = { kind:'stad', t:0, focus:{ x:0, z:0 }, camPos:null, camLook:null, fov:46, cheer:false, conf:[], texts:[] };
function drawStadBg(c, dt, spin){
  if (!BG3.camPos){ BG3.camPos = new THREE.Vector3(); BG3.camLook = new THREE.Vector3(); }
  BG3.t += dt; const a = BG3.t * (spin || .05);
  BG3.camPos.set(Math.cos(a) * 34, 11 + Math.sin(BG3.t * .2) * 2, Math.sin(a) * 34); BG3.camLook.set(0, 2, 0);
  BG3.board = [KITS[0].code, KITS[1].code, 0, 0, 0, 0, 1]; BG3.screen = ['P', 'Ç', 'F', 'ARENA'];
  if (typeof THREE === 'undefined' || !f3Begin(BG3, dt)){ const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b1530'); g.addColorStop(1, '#173a1f'); c.fillStyle = g; c.fillRect(0, 0, W, H); return false; }
  return true;
}
/* ---------- açılış ---------- */
function Splash(){
  const S = { t:0 }; showControls(null);
  S.update = dt => { S.t += dt; if (tap && S.t > .4){ audioInit(); fs(); try { unlockSpeech(); } catch(e){} cur = AracIntro(); } };
  S.draw = c => { const g = c.createRadialGradient(480, 250, 40, 480, 270, 560); g.addColorStop(0, '#1c3a8a'); g.addColorStop(1, '#050a1a'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const k = Math.min(1, S.t * 1.6); c.globalAlpha = k; drawLogo(c, 480, 230, 300 * (.85 + .15 * k)); c.globalAlpha = 1;
    if (S.t > .8) txt(c, '▶  Başlamak için dokun', 480, 470, 26, 'rgba(255,255,255,' + (.55 + .45 * Math.sin(S.t * 4)) + ')', 'center', 'bold');
    txt(c, VERSION, W - 14, H - 12, 12, 'rgba(255,255,255,.5)', 'right'); };
  return S;
}
/* ---------- ARAÇ girişi (Son Şampiyon'dan, patlama sesiyle) ---------- */
let LOGO = null;
function AracIntro(){
  const I = { t:0, sparks:[], rings:[] };
  if (!LOGO){ const o = document.createElement('canvas'); o.width = 760; o.height = 240; const c = o.getContext('2d'); c.font = 'italic 900 170px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; LOGO = { o, c }; }
  swoosh(.8, .45, 0, 200, 6000); swoosh(.6, .35, .3, 300, 5000);
  [0, 1, 2, 3].forEach(i => { tone(160 + i * 30, .3, 'square', .08, -60, .86 + i * .16); noise(.1, .35, .86 + i * .16, 0, 1600); });
  [110, 165, 220, 277, 330].forEach((f, i) => tone(f, 2.8, i % 2 ? 'sawtooth' : 'triangle', .05, 0, 1.6));
  swoosh(1.0, .25, 1.65, 500, 8000);
  const letters = ['A', 'R', 'A', 'Ç'];
  I.update = dt => {
    I.t += dt;
    if (I.t > .78 && !I.boom){ I.boom = true; boom(0, 1.25); shake = 18; vib([100, 40, 160]); for (let i = 0; i < 110; i++) I.sparks.push({ x:480, y:250, vx:rand(-900, 900), vy:rand(-650, 350), l:rand(.4, 1.4), c:pick(['#ffd34d', '#ff8c1a', '#ffffff']) }); I.rings.push(0); }
    for (const s of I.sparks){ s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 500 * dt; s.l -= dt; } I.sparks = I.sparks.filter(s => s.l > 0);
    I.rings = I.rings.map(r => r + dt).filter(r => r < .8);
    shake *= Math.pow(.01, dt);
    if (I.t > 4.9 || (tap && I.t > .4)) cur = prof().name ? Menu() : Welcome();
  };
  I.draw = c => {
    c.save(); c.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
    c.fillStyle = '#000000'; c.fillRect(-20, -20, W + 40, H + 40);
    const t = I.t;
    if (t < 1.2){ for (let i = 0; i < 10; i++){ const k = clamp(t / .78, 0, 1), y = 250 + (i - 4.5) * 20 * (1 - k), a = 1 - Math.max(0, (t - .78) / .4);
        c.strokeStyle = 'rgba(242,194,48,' + (a * .9) + ')'; c.lineWidth = 3 - Math.abs(i - 4.5) * .45;
        c.beginPath(); c.moveTo(-200 + k * 680 - 300 * (i % 2), y); c.lineTo(-200 + k * 680, y); c.stroke();
        c.beginPath(); c.moveTo(1160 - k * 680 + 300 * (i % 2), y); c.lineTo(1160 - k * 680, y); c.stroke(); } }
    if (t > .74 && t < 1.15){ const a = 1 - (t - .74) / .41; c.fillStyle = 'rgba(255,240,200,' + a + ')'; c.beginPath(); c.arc(480, 250, 40 + (t - .74) * 1600, 0, 7); c.fill(); }
    for (const r of I.rings){ c.strokeStyle = 'rgba(255,200,80,' + (1 - r / .8) + ')'; c.lineWidth = 6; c.beginPath(); c.arc(480, 250, 60 + r * 700, 0, 7); c.stroke(); }
    for (const s of I.sparks){ c.fillStyle = s.c; c.globalAlpha = Math.min(1, s.l); c.fillRect(s.x, s.y, 3, 3); } c.globalAlpha = 1;
    if (t > .78){
      const lc = LOGO.c; lc.clearRect(0, 0, 760, 240);
      const g = lc.createLinearGradient(0, 40, 0, 200); g.addColorStop(0, '#fff6c8'); g.addColorStop(.5, '#f2c230'); g.addColorStop(1, '#a87400');
      const xs = [190, 330, 470, 600];
      letters.forEach((L, i) => { const lt = t - .82 - i * .16; if (lt < 0) return;
        const k = Math.min(1, lt / .32), sc = k < 1 ? 2.4 - 1.55 * k + Math.sin(k * Math.PI) * .25 : 1;
        lc.save(); lc.translate(xs[i], 125); lc.scale(sc, sc); lc.globalAlpha = Math.min(1, k * 1.5);
        lc.lineWidth = 8; lc.strokeStyle = '#3a2800'; lc.strokeText(L, 0, 0); lc.fillStyle = g; lc.fillText(L, 0, 0); lc.restore(); });
      if (t > 1.6 && t < 2.6){ const k = (t - 1.6) / 1.0; lc.save(); lc.globalCompositeOperation = 'source-atop';
        const sx = -200 + k * 1160; const sg = lc.createLinearGradient(sx - 80, 0, sx + 80, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, 'rgba(255,255,255,.95)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
        lc.fillStyle = sg; lc.transform(1, 0, -.35, 1, 0, 0); lc.fillRect(sx - 80, 0, 160, 240); lc.restore(); }
      c.drawImage(LOGO.o, 480 - 380, 250 - 125);
      if (t > 1.85){ const a = Math.min(1, (t - 1.85) / .6);
        c.globalAlpha = a; c.fillStyle = '#f2c230'; c.fillRect(250, 372, 140 * a, 2); c.fillRect(710 - 140 * a, 372, 140 * a, 2);
        txt(c, 'O Y U N   S T Ü D Y O S U', 480, 380, 22, '#ffffff', 'center'); c.globalAlpha = 1; }
    }
    c.restore();
    if (t > 4.1){ c.fillStyle = 'rgba(0,0,0,' + Math.min(1, (t - 4.1) / .7) + ')'; c.fillRect(0, 0, W, H); }
  };
  return I;
}

/* ilk açılış: isim */
function Welcome(){
  const S = { t:0 }, bName = B_(330, 300, 300, 58), bGo = B_(330, 380, 300, 58);
  S.update = dt => { S.t += dt; if (!tap) return;
    if (inB(bName, tap)){ const n = askText('Oyuncu adın (en çok 14 harf):', prof().name); if (n){ prof().name = n; persist(); } }
    if (inB(bGo, tap) && prof().name){ SFX.ok(); cur = Editor(true); } };
  S.draw = c => { drawStadBg(c, 1 / 60); c.fillStyle = 'rgba(5,10,26,.72)'; c.fillRect(0, 0, W, H); drawLogo(c, 480, 140, 190);
    txt(c, 'Hoş geldin! Önce oyuncunu oluştur.', 480, 278, 22, '#fff', 'center', 'bold');
    uiBtn(c, bName, prof().name ? '✏️  ' + prof().name : 'Adını yaz'); uiBtn(c, bGo, 'Devam ▶', { on:!!prof().name, dis:!prof().name }); };
  return S;
}
/* ---------- ana menü ---------- */
function Menu(){
  const S = { t:0, msg:'' }; showControls(null); CAMDRAG.on = false;
  try { crowdAmb(false); } catch(e){} try { if (SAVE.music !== 0) playMusic('menu'); } catch(e){}
  const L = [['online', '🌐  ÇEVRİM İÇİ MAÇ'], ['quick', '🤖  BOTLARA KARŞI'], ['team', '👥  TAKIM MAÇI (11\'e 11)'], ['train', '🎯  ANTRENMAN'], ['edit', '👕  OYUNCUM'], ['prof', '🏆  PROFİL / RÜTBE'], ['set', '⚙️  AYARLAR']];
  const bs = L.map((l, i) => [l[0], B_(560, 34 + i * 62, 360, 52), l[1]]);
  S.update = dt => { S.t += dt; if (!tap) return;
    for (const [k, b] of bs) if (inB(b, tap)){ SFX.click();
      if (k === 'online') cur = OnlineMenu(); else if (k === 'quick') cur = QuickSetup(); else if (k === 'train') cur = SkillMenu(); else if (k === 'team') cur = TeamSetup();
      else if (k === 'edit') cur = Editor(); else if (k === 'prof') cur = Profile(); else if (k === 'set') cur = Settings(); } };
  S.draw = c => { drawStadBg(c, 1 / 60); c.fillStyle = 'rgba(5,10,26,.45)'; c.fillRect(0, 0, W, H);
    const g = c.createLinearGradient(0, 0, 520, 0); g.addColorStop(0, 'rgba(5,10,26,.85)'); g.addColorStop(1, 'rgba(5,10,26,0)'); c.fillStyle = g; c.fillRect(0, 0, 520, H);
    drawLogo(c, 250, 200, 280); txt(c, 'PROFESYONEL ÇEVRİM İÇİ FUTBOL', 250, 372, 20, '#fff', 'center', 'italic 900', 4);
    const P = prof(), R = rankOf(P.pts); rankBadge(c, 150, 440, R, 40); txt(c, P.name, 196, 436, 20, '#fff', 'left', 'bold', 3); txt(c, R.name + ' · ' + P.pts + ' puan · Seviye ' + levelOf(P.xp), 196, 460, 15, R.col, 'left', 'bold', 3);
    for (const [k, b, s] of bs) uiBtn(c, b, s, { size:21 });
    txt(c, 'Para ile satın alma yok — her şey oynayarak kazanılır', 740, 500, 12, 'rgba(255,255,255,.6)', 'center');
    if (S.msg) pill(c, S.msg, 480, 520, 16, 'rgba(180,30,30,.9)', '#fff');
    if (UPDATE_MSG) pill(c, UPDATE_MSG, 480, 30, 15, 'rgba(0,0,0,.7)', '#f2c230');
    txt(c, VERSION, W - 12, H - 10, 11, 'rgba(255,255,255,.5)', 'right'); };
  return S;
}
function rankBadge(c, x, y, R, s){ c.save(); c.translate(x, y); const k = s / 40; c.scale(k, k);
  c.fillStyle = R.col; c.beginPath(); c.moveTo(0, -24); c.lineTo(20, -16); c.lineTo(18, 6); c.quadraticCurveTo(14, 20, 0, 26); c.quadraticCurveTo(-14, 20, -18, 6); c.lineTo(-20, -16); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 3; c.stroke(); c.fillStyle = 'rgba(0,0,0,.55)'; c.font = '900 16px ' + FONT; c.textAlign = 'center'; c.fillText(['I', 'II', 'III', 'IV', 'V', '★'][R.i] || '★', 0, 6); c.restore(); }
/* ---------- botlara karşı: ayarlar ---------- */
function QuickSetup(){
  const S = { n:SAVE.qn || 3, dur:SAVE.qdur || 300, gk:false };
  const bN = [1, 2, 3, 4].map((n, i) => [n, B_(250 + i * 120, 140, 100, 52)]), bD = [[180, '3 dk'], [300, '5 dk'], [480, '8 dk']].map((d, i) => [d[0], B_(280 + i * 140, 240, 120, 52), d[1]]);
  const bF = [[0, 'Kolay'], [1, 'Normal'], [2, 'Zor']].map((d, i) => [d[0], B_(280 + i * 140, 340, 120, 52), d[1]]), bGk = B_(250, 420, 220, 52), bGo = B_(500, 420, 220, 52);
  S.update = dt => { if (!tap) return; if (inB(BACK, tap)){ cur = Menu(); return; }
    for (const [n, b] of bN) if (inB(b, tap)){ S.n = n; SFX.click(); }
    for (const [d, b] of bD) if (inB(b, tap)){ S.dur = d; SFX.click(); }
    for (const [d, b] of bF) if (inB(b, tap)){ SAVE.diff = d; persist(); SFX.click(); }
    if (inB(bGk, tap)){ S.gk = !S.gk; SFX.click(); }
    if (inB(bGo, tap)){ SAVE.qn = S.n; SAVE.qdur = S.dur; persist(); SFX.whistle(); const P = prof();
      cur = MatchScreen({ n:S.n, dur:S.dur, diff:SAVE.diff, net:'off', myId:'me', seed:(Math.random() * 1e6) | 0, bots:true, list:[{ id:'me', name:myName(), team:0, gk:S.gk, prof:P, pts:P.pts }] }); } };
  S.draw = c => { drawStadBg(c, 1 / 60); c.fillStyle = 'rgba(5,10,26,.78)'; c.fillRect(0, 0, W, H); uiBtn(c, BACK, '◀ Geri', { size:17 });
    txt(c, 'BOTLARA KARŞI MAÇ', 480, 60, 32, '#f2c230', 'center', 'italic 900', 4);
    txt(c, 'Takım boyutu (kaleciler bot)', 480, 128, 16, '#fff', 'center'); for (const [n, b] of bN) uiBtn(c, b, n + "'e " + n, { on:S.n === n });
    txt(c, 'Süre', 480, 228, 16, '#fff', 'center'); for (const [d, b, s] of bD) uiBtn(c, b, s, { on:S.dur === d });
    txt(c, 'Bot zorluğu', 480, 328, 16, '#fff', 'center'); for (const [d, b, s] of bF) uiBtn(c, b, s, { on:(SAVE.diff != null ? SAVE.diff : 1) === d });
    uiBtn(c, bGk, S.gk ? '🧤 Kaleci olacağım' : '⚽ Saha oyuncusu', { on:S.gk }); uiBtn(c, bGo, 'MAÇA BAŞLA ▶', { bg:'#1f9d55' });
    txt(c, 'Bot maçları puanın yarısını verir', 480, 500, 13, 'rgba(255,255,255,.6)', 'center'); };
  return S;
}
function TeamSetup(){
  showControls(null); try { crowdAmb(false); } catch(e){}
  const S = { dur:SAVE.tdur != null ? SAVE.tdur : 1 }, DUR = [[3, 150], [5, 260], [8, 420]];
  const bD = DUR.map((d, i) => [i, B_(250 + i * 160, 150, 140, 56), d[0] + ' dk']), bCam = B_(250, 236, 220, 48), bCtl = B_(490, 236, 220, 48), bBot = B_(250, 330, 220, 62), bOn = B_(490, 330, 220, 62);
  S.update = () => { if (!tap) return; if (inB(BACK, tap)){ cur = Menu(); return; }
    for (const [i, b] of bD) if (inB(b, tap)){ S.dur = i; SAVE.tdur = i; persist(); SFX.click(); }
    if (inB(bCam, tap)){ SAVE.tcam = nextCam(SAVE.tcam || 'yayin'); persist(); SFX.click(); }
    if (inB(bCtl, tap)){ SAVE.ctl = SAVE.ctl === 'solo' ? 'team' : 'solo'; persist(); SFX.click(); }
    if (inB(bBot, tap)){ SFX.whistle(); startTeamMatch({ time:DUR[S.dur][1] }); }
    if (inB(bOn, tap)){ SFX.click(); cur = TeamOnlineMenu(S.dur); } };
  S.draw = c => { drawStadBg(c, 1 / 60); c.fillStyle = 'rgba(5,10,26,.8)'; c.fillRect(0, 0, W, H); uiBtn(c, BACK, '◀ Geri', { size:17 });
    txt(c, 'TAKIM MAÇI · 11\'E 11', 480, 70, 32, '#f2c230', 'center', 'italic 900', 4);
    txt(c, 'Bütün takımı sen yönetirsin: topa en yakın oyuncuya geçersin. Pas, ara pas, orta, şut, çalım, baskı, kayarak müdahale.', 480, 108, 14, '#fff', 'center', 'normal', 0, 820);
    for (const [i, b, l] of bD) uiBtn(c, b, l, { on:S.dur === i });
    uiBtn(c, bCam, '📹 Kamera: ' + camName(SAVE.tcam || 'yayin'), { size:15 }); uiBtn(c, bCtl, SAVE.ctl === 'solo' ? '👤 Sadece ben oynarım' : '👥 Takımı yönetirim', { size:15 });
    uiBtn(c, bBot, '🤖 BOTLARA KARŞI', { bg:'#1f9d55', size:19 }); uiBtn(c, bOn, '🌐 ARKADAŞA KARŞI', { size:19 });
    txt(c, 'Arkadaşa karşı: iki telefon, oda kodu ile · biri lacivert, biri turuncu takımı yönetir', 480, 430, 13, 'rgba(255,255,255,.7)', 'center');
    txt(c, 'Zorluk: ' + DIFF().name + ' · Galibiyet +60 XP, beraberlik +25 XP', 480, 456, 13, 'rgba(255,255,255,.6)', 'center'); };
  return S;
}
function startTeamMatch(o){ stats = newStats(); cur = Match3D(Object.assign({ cam:SAVE.tcam || 'yayin', free:true, time:260, startMin:0, need:0, teams:['LAC', 'TUR'], obj:'Takım maçı', defs:[],
  onEnd:M => { teamRecord(M, false); return Menu(); } }, o)); }
function teamRecord(M, online){ const P = prof(), r = M.score[0] - M.score[1], my = online === 'guest' ? -r : r, w = Math.sign(my), d = Math.round((w > 0 ? 14 : w === 0 ? 4 : -8) * (online ? 1 : .5));
  P.pts = Math.max(0, P.pts + d); P.games++; if (w > 0) P.wins++; else if (w < 0) P.losses++; else P.draws++;
  const sc = online === 'guest' ? M.score[1] + '-' + M.score[0] : M.score[0] + '-' + M.score[1];
  P.hist = (P.hist || []).concat([{ r:w, s:sc, m:online ? 'Takım maçı (çevrim içi)' : 'Takım maçı (bot)', rt:6 + w, d }]).slice(-20); persist(); }
function startTraining(){ const P = prof(); cur = MatchScreen({ n:1, dur:9999, diff:SAVE.diff, net:'off', myId:'me', train:true, seed:7, list:[{ id:'me', name:myName(), team:0, gk:false, prof:P, pts:P.pts }] }); cur.M.state = 'play'; cur.M.texts.push({ s:'SERBEST ANTRENMAN — şut, pas ve kafa çalış', t:0, col:'#f2c230' }); cur.M.trainBack = true; }

/* ---------- oyuncum: karakter ---------- */
function Editor(first){
  const S = { t:0, yaw:-.5, sel:0 }, P = prof(), lv = levelOf(P.xp);
  const rows = [
    ['İsim', () => P.name, d => { const n = askText('Oyuncu adın:', P.name); if (n) P.name = n; }],
    ['Numara', () => P.num, d => { P.num = ((P.num - 1 + d + 99) % 99) + 1; }],
    ['Mevki', () => (POSITIONS.find(p => p[0] === P.pos) || POSITIONS[0])[1], d => { const i = POSITIONS.findIndex(p => p[0] === P.pos); P.pos = POSITIONS[(i + d + POSITIONS.length) % POSITIONS.length][0]; }],
    ['Ten rengi', () => '●', d => { const i = P_SKINS.indexOf(P.skin); P.skin = P_SKINS[(i + d + P_SKINS.length) % P_SKINS.length]; }, () => P.skin],
    ['Saç modeli', () => (HAIRS.find(h => h[0] === P.hs) || HAIRS[0])[1], d => cycleLocked(HAIRS.map(h => h[0]), P.hs, d, k => HAIR_LV[k] || 1, v => P.hs = v)],
    ['Saç rengi', () => '●', d => cycleLocked(HAIRC, P.hair, d, k => HAIRC_LV[HAIRC.indexOf(k)] || 1, v => P.hair = v), () => P.hair],
    ['Yüz', () => (FACES.find(f => f[0] === P.face) || FACES[0])[1], d => { const i = FACES.findIndex(f => f[0] === P.face); P.face = FACES[(i + d + FACES.length) % FACES.length][0]; }],
    ['Sakal', () => (BEARDS.find(b => b[0] === P.beard) || BEARDS[0])[1], d => cycleLocked(BEARDS.map(b => b[0]), P.beard, d, k => k ? BEARD_LV[k] : 1, v => P.beard = v)],
    ['Krampon', () => (BOOTS.find(b => b[0] === P.boot) || BOOTS[0])[1], d => cycleLocked(BOOTS.map(b => b[0]), P.boot, d, k => (BOOTS.find(b => b[0] === k) || [0, 0, 1])[2], v => P.boot = v), () => P.boot],
    ['Boy', () => ['Kısa', 'Orta', 'Uzun'][Math.round(P.hgt * 2)] || 'Orta', d => { P.hgt = clamp(Math.round(P.hgt * 2 + d) / 2, 0, 1); }],
    ['Ayak', () => P.foot, d => { P.foot = P.foot === 'Sağ' ? 'Sol' : 'Sağ'; }],
  ];
  function cycleLocked(list, curV, d, need, set){ let i = list.indexOf(curV); for (let n = 0; n < list.length; n++){ i = (i + d + list.length) % list.length; if (need(list[i]) <= lv){ set(list[i]); return; } S.msg = '🔒 ' + need(list[i]) + '. seviyede açılır'; S.msgT = 2; set(list[i]); S.locked = true; return; } }
  const rowB = i => B_(560, 60 + i * 38, 380, 34), bDone = B_(620, 488, 260, 44);
  const G = { kind:'stad', t:0, focus:{ x:0, z:0 }, camPos:null, camLook:null, fov:30, cheer:false };
  S.update = dt => { S.t += dt; if (S.msgT > 0) S.msgT -= dt; if (!tap) return;
    if (!first && inB(BACK, tap)){ fixLocked(); persist(); cur = Menu(); return; }
    rows.forEach((r, i) => { const b = rowB(i); if (inB(b, tap)){ const d = tap.x < b.x + 70 ? -1 : 1; S.locked = false; r[2](d); SFX.click(); } });
    if (inB(bDone, tap)){ fixLocked(); persist(); SFX.ok(); cur = Menu(); }
    if (tap.x < 520 && tap.y > 60) S.yaw += (tap.x < 260 ? -.6 : .6); };
  function fixLocked(){ if ((HAIR_LV[P.hs] || 1) > lv) P.hs = 'short'; if ((HAIRC_LV[HAIRC.indexOf(P.hair)] || 1) > lv) P.hair = HAIRC[0]; if (P.beard && BEARD_LV[P.beard] > lv) P.beard = null; if (((BOOTS.find(b => b[0] === P.boot) || [0, 0, 1])[2]) > lv) P.boot = '#111111'; }
  S.draw = c => {
    if (!G.camPos){ G.camPos = new THREE.Vector3(4.3, 1.2, 1.55); G.camLook = new THREE.Vector3(0, 1.0, 0); }
    G.t += 1 / 60; S.yaw += .004;
    if (typeof THREE !== 'undefined' && f3Begin(G, 1 / 60)){ R3.charW('edit', lookFrom(P, 0, P.pos === 'GK', P.num, P.name), getPose({ animT:S.t, pose:'stand' }), 0, 0, 0, S.yaw, 1, 'happy', false, null, {}); }
    else { c.fillStyle = '#0b1530'; c.fillRect(0, 0, W, H); }
    const g = c.createLinearGradient(520, 0, 960, 0); g.addColorStop(0, 'rgba(5,10,26,0)'); g.addColorStop(.15, 'rgba(5,10,26,.88)'); c.fillStyle = g; c.fillRect(520, 0, 440, H);
    if (!first) uiBtn(c, BACK, '◀ Geri', { size:17 });
    txt(c, 'OYUNCUM', 750, 40, 26, '#f2c230', 'center', 'italic 900', 3);
    rows.forEach((r, i) => { const b = rowB(i); c.fillStyle = 'rgba(255,255,255,.08)'; rr(c, b.x, b.y, b.w, b.h, 8); c.fill();
      txt(c, '◀', b.x + 18, b.y + 24, 18, '#f2c230', 'center', 'bold'); txt(c, '▶', b.x + b.w - 18, b.y + 24, 18, '#f2c230', 'center', 'bold');
      txt(c, r[0], b.x + 40, b.y + 23, 15, 'rgba(255,255,255,.75)', 'left', 'bold'); if (r[3]){ c.beginPath(); c.arc(b.x + b.w - 56, b.y + 17, 10, 0, 7); c.fillStyle = r[3](); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); if (r[1]() !== '●') txt(c, String(r[1]()), b.x + b.w - 74, b.y + 23, 16, '#fff', 'right', 'bold', 0, 130); }
      else txt(c, String(r[1]()), b.x + b.w - 44, b.y + 23, 16, '#fff', 'right', 'bold', 0, 170); });
    uiBtn(c, bDone, first ? 'KAYDET VE BAŞLA ▶' : 'KAYDET', { bg:'#1f9d55', size:18 });
    txt(c, 'Seviye ' + lv + ' · yeni görünümler seviye atladıkça açılır', 280, 520, 13, 'rgba(255,255,255,.75)', 'center', 'bold', 3);
    txt(c, 'Döndürmek için karaktere dokun', 280, 498, 12, 'rgba(255,255,255,.5)', 'center');
    if (S.msgT > 0) pill(c, S.msg, 280, 60, 16, 'rgba(0,0,0,.75)', '#f2c230'); };
  return S;
}
/* ---------- profil ---------- */
function Profile(){
  const S = {}, P = prof();
  S.update = () => { if (tap && inB(BACK, tap)){ cur = Menu(); } };
  S.draw = c => { drawStadBg(c, 1 / 60, .02); c.fillStyle = 'rgba(5,10,26,.82)'; c.fillRect(0, 0, W, H); uiBtn(c, BACK, '◀ Geri', { size:17 });
    const R = rankOf(P.pts), lv = levelOf(P.xp);
    rankBadge(c, 140, 140, R, 110); txt(c, R.name.toUpperCase(), 140, 236, 28, R.col, 'center', 'italic 900', 4); txt(c, P.pts + ' puan', 140, 262, 18, '#fff', 'center', 'bold');
    if (R.next){ c.fillStyle = 'rgba(255,255,255,.15)'; rr(c, 40, 278, 200, 12, 6); c.fill(); c.fillStyle = R.col; rr(c, 40, 278, 200 * R.prog, 12, 6); c.fill(); txt(c, 'Sonraki rütbe: ' + R.next, 140, 308, 13, 'rgba(255,255,255,.7)', 'center'); }
    txt(c, 'Seviye ' + lv, 140, 350, 20, '#f2c230', 'center', 'bold'); const x0 = xpFor(lv), x1 = xpFor(lv + 1); c.fillStyle = 'rgba(255,255,255,.15)'; rr(c, 40, 362, 200, 10, 5); c.fill(); c.fillStyle = '#f2c230'; rr(c, 40, 362, 200 * (P.xp - x0) / (x1 - x0), 10, 5); c.fill();
    txt(c, P.name + '  #' + P.num, 140, 400, 18, '#fff', 'center', 'bold');
    const st = [['Maç', P.games], ['Galibiyet', P.wins], ['Beraberlik', P.draws], ['Mağlubiyet', P.losses], ['Gol', P.goals], ['Asist', P.assists], ['Şut', P.shots], ['İsabetli şut', P.sot], ['Top kapma', P.tackles], ['Kurtarış', P.saves], ['Maçın oyuncusu', P.motm], ['En iyi puan', P.best ? P.best.toFixed(1) : '-']];
    txt(c, 'İSTATİSTİKLER', 560, 70, 20, '#f2c230', 'center', 'bold');
    st.forEach(([k, v], i) => { const x = 330 + (i % 2) * 240, y = 104 + Math.floor(i / 2) * 32; c.fillStyle = 'rgba(255,255,255,.07)'; rr(c, x, y - 20, 226, 28, 6); c.fill(); txt(c, k, x + 10, y, 15, 'rgba(255,255,255,.8)'); txt(c, String(v), x + 216, y, 16, '#fff', 'right', 'bold'); });
    txt(c, 'SON MAÇLAR', 560, 312, 18, '#f2c230', 'center', 'bold');
    (P.hist || []).slice(-6).reverse().forEach((h, i) => { const y = 340 + i * 28; txt(c, (h.r > 0 ? '🟢 G' : h.r < 0 ? '🔴 M' : '⚪ B') + '  ' + h.s + '  ' + h.m, 340, y, 14, '#fff'); txt(c, 'Not ' + h.rt.toFixed(1) + '   ' + (h.d >= 0 ? '+' : '') + h.d + ' puan', 790, y, 14, h.d >= 0 ? '#7dff9a' : '#ff8a8a', 'right', 'bold'); });
    if (!(P.hist || []).length) txt(c, 'Henüz maç yok — ilk maçını oyna!', 560, 350, 15, 'rgba(255,255,255,.6)', 'center'); };
  return S;
}
/* ---------- ayarlar ---------- */
function Settings(){
  const S = {}, rows = [
    ['Müzik', () => SAVE.music !== 0 ? 'Açık' : 'Kapalı', () => { SAVE.music = SAVE.music !== 0 ? 0 : 1; if (SAVE.music) playMusic('menu'); else stopMusic(); }],
    ['Titreşim', () => SAVE.vib !== false ? 'Açık' : 'Kapalı', () => { SAVE.vib = SAVE.vib === false; }],
    ['Kamera hassasiyeti', () => ({ .6:'Düşük', 1:'Orta', 1.5:'Yüksek' })[SAVE.sens || 1], () => { SAVE.sens = (SAVE.sens || 1) === 1 ? 1.5 : (SAVE.sens || 1) === 1.5 ? .6 : 1; }],
    ['Başlangıç kamerası', () => SAVE.cam1p ? '1. şahıs' : '3. şahıs', () => { SAVE.cam1p = !SAVE.cam1p; }],
    ['Bot zorluğu', () => ['Kolay', 'Normal', 'Zor'][SAVE.diff != null ? SAVE.diff : 1], () => { SAVE.diff = ((SAVE.diff != null ? SAVE.diff : 1) + 1) % 3; }],
    ['Güncelleme', () => 'Kontrol et', () => { UPDATE_MSG = 'Kontrol ediliyor…'; checkVersion(true); }],
  ], rb = i => B_(260, 90 + i * 62, 440, 50);
  S.update = () => { if (!tap) return; if (inB(BACK, tap)){ persist(); cur = Menu(); return; } rows.forEach((r, i) => { if (inB(rb(i), tap)){ r[2](); persist(); SFX.click(); } }); };
  S.draw = c => { drawStadBg(c, 1 / 60, .02); c.fillStyle = 'rgba(5,10,26,.82)'; c.fillRect(0, 0, W, H); uiBtn(c, BACK, '◀ Geri', { size:17 });
    txt(c, 'AYARLAR', 480, 60, 30, '#f2c230', 'center', 'italic 900', 3);
    rows.forEach((r, i) => { const b = rb(i); c.fillStyle = 'rgba(255,255,255,.08)'; rr(c, b.x, b.y, b.w, b.h, 10); c.fill(); txt(c, r[0], b.x + 16, b.y + 32, 18, '#fff', 'left', 'bold'); txt(c, r[1](), b.x + b.w - 16, b.y + 32, 18, '#f2c230', 'right', 'bold'); });
    txt(c, 'Kontroller: sol joystik koş · ekranın sağını kaydır = kamera/nişan · ŞUT/PAS basılı tut = güç · bırakırken joystik sağ/sol = falso', 480, 500, 12, 'rgba(255,255,255,.7)', 'center', 'normal', 0, 900);
    if (UPDATE_MSG) pill(c, UPDATE_MSG, 480, 470, 15, 'rgba(0,0,0,.7)', '#f2c230'); };
  return S;
}

/* =========================================================
   ÇEVRİM İÇİ: oda kur / katıl / lobi
   ========================================================= */
const ON = { role:null, code:'', list:[], n:2, dur:300, hostId:null, status:'', hbT:0, joinT:0, gotLobby:false, startMsg:null };
const meEntry = team => { const P = prof(); return { id:NET.id, name:myName(), team, gk:false, prof:{ name:P.name, num:P.num, skin:P.skin, hair:P.hair, hs:P.hs, face:P.face, beard:P.beard, boot:P.boot, hgt:P.hgt }, pts:P.pts }; };
function randCode(){ const A = 'ABCDEFGHJKLMNPRSTUVYZ23456789'; let s = ''; for (let i = 0; i < 4; i++) s += A[Math.floor(Math.random() * A.length)]; return s; }
function OnlineMenu(){
  const S = {}, bHost = B_(300, 170, 360, 64), bJoin = B_(300, 260, 360, 64);
  S.update = () => { if (!tap) return; if (inB(BACK, tap)){ cur = Menu(); return; }
    if (inB(bHost, tap)){ SFX.click(); onlineHost(); }
    if (inB(bJoin, tap)){ SFX.click(); const code = askText('Oda kodunu yaz (4 harf):', '', 6); if (code) onlineJoin(code.toUpperCase()); } };
  S.draw = c => { drawStadBg(c, 1 / 60); c.fillStyle = 'rgba(5,10,26,.78)'; c.fillRect(0, 0, W, H); uiBtn(c, BACK, '◀ Geri', { size:17 });
    txt(c, 'ÇEVRİM İÇİ MAÇ', 480, 90, 34, '#f2c230', 'center', 'italic 900', 4);
    uiBtn(c, bHost, '➕  ODA KUR', { size:24, bg:'#1f9d55' }); uiBtn(c, bJoin, '🔑  ODAYA KATIL (kod ile)', { size:22 });
    txt(c, 'Odayı kuran telefon maçı yönetir. Arkadaşların oda kodunu yazarak katılır.', 480, 380, 15, 'rgba(255,255,255,.8)', 'center');
    txt(c, 'En fazla 4\'e 4 · boş yerleri botlar doldurur · internet hızına göre küçük gecikme olabilir', 480, 406, 13, 'rgba(255,255,255,.6)', 'center'); };
  return S;
}
async function onlineHost(){
  Object.assign(ON, { role:'host', code:randCode(), list:[meEntry(0)], n:2, dur:300, hostId:NET.id, status:'Bağlanıyor…', gotLobby:true });
  cur = Lobby(); const base = await roomTopic(ON.code); netOpen(base, onNetMsg); hostAnnounce();
}
async function onlineJoin(code){
  Object.assign(ON, { role:'client', code, list:[], hostId:null, status:'Odaya bağlanılıyor…', gotLobby:false, joinT:0 });
  cur = Lobby(); const base = await roomTopic(code); netOpen(base, onNetMsg); sendJoin();
}
function sendJoin(){ netSend({ t:'join', e:meEntry(0) }); }
function hostAnnounce(){ netSend({ t:'lobby', list:ON.list, n:ON.n, dur:ON.dur, code:ON.code }); }
function onlineLeave(){ if (NET.base) netSend({ t:'bye' }); setTimeout(netClose, 250); ON.role = null; ON.list = []; }
function lobbyCap(){ return (ON.n + 1) * 2; }
function balanceTeam(){ const a = ON.list.filter(q => q.team === 0).length, b = ON.list.filter(q => q.team === 1).length; return a <= b ? 0 : 1; }
function onNetMsg(m){
  if (ON.role === 'host'){
    if (m.t === 'join'){ let e = ON.list.find(q => q.id === m.f); if (!e){ if (ON.list.length >= lobbyCap() || (cur && cur.kind === 'match')){ netSend({ t:'full', to:m.f }); return; } e = Object.assign(m.e, { id:m.f, team:balanceTeam(), gk:false }); ON.list.push(e); SFX.blip(); } hostAnnounce(); }
    else if (m.t === 'pick'){ const e = ON.list.find(q => q.id === m.f); if (e){ if (m.team != null) e.team = m.team; if (m.gk != null){ if (m.gk) for (const q of ON.list) if (q.team === e.team && q !== e) q.gk = false; e.gk = m.gk; } hostAnnounce(); } }
    else if (m.t === 'bye'){ ON.list = ON.list.filter(q => q.id !== m.f); hostAnnounce(); }
    else if (m.t === 'in' && cur && cur.kind === 'match'){ const M = cur.M, old = M.inputs[m.f]; const ev = (old && old.ev || []).concat(m.ev || []); M.inputs[m.f] = Object.assign(m, { ev }); }
    else if (m.t === 'hb'){ }
  } else if (ON.role === 'client'){
    if (m.t === 'lobby'){ ON.hostId = m.f; ON.list = m.list; ON.n = m.n; ON.dur = m.dur; ON.gotLobby = true; ON.status = ''; if (!m.list.find(q => q.id === NET.id) && !(cur && cur.kind === 'match')) sendJoin(); }
    else if (m.t === 'full'){ ON.status = 'Oda dolu ya da maç başlamış'; }
    else if (m.t === 'start'){ if (cur && cur.kind === 'match') return; ON.hostId = m.f; startOnline(m, 'client'); }
    else if (m.t === 'sn' && cur && cur.kind === 'match'){ cur.hostId = m.f; clientSnap(cur, m); }
    else if (m.t === 'res' && cur && cur.kind === 'match'){ cur.result = m; applyResult(cur.M, m); }
    else if (m.t === 'bye' && m.f === ON.hostId){ ON.status = 'Oda sahibi ayrıldı'; if (cur && cur.kind !== 'match'){ onlineLeave(); cur = Menu(); cur.msg = 'Oda sahibi odadan ayrıldı'; } }
  }
}
function applyResult(M, m){ M.score = m.sc; M.poss = m.ps; m.st.forEach((s, i) => { if (M.P[i]) M.P[i].st = s; }); M.goalsLog = m.log || M.goalsLog; M.state = 'end'; }
function startOnline(m, role){
  const def = { n:m.n, dur:m.dur, diff:1, net:role, myId:NET.id, seed:m.seed, list:m.list };
  const S = MatchScreen(def); S.hostId = ON.hostId; S.lastSnapAt = performance.now(); cur = S;
}
function Lobby(){
  const S = { kind:'lobby', t:0 }, bTeam = B_(60, 430, 200, 50), bGk = B_(280, 430, 200, 50), bStart = B_(700, 430, 220, 54), bCode = B_(40, 70, 300, 120);
  const bN = [1, 2, 3, 4].map((n, i) => [n, B_(520 + i * 82, 92, 74, 40)]), bD = [[180, '3 dk'], [300, '5 dk'], [480, '8 dk']].map((d, i) => [d[0], B_(520 + i * 108, 150, 98, 40), d[1]]);
  showControls(null);
  S.update = dt => { S.t += dt; ON.hbT += dt;
    if (ON.role === 'host' && ON.hbT > 2){ ON.hbT = 0; hostAnnounce(); }
    if (ON.role === 'client'){ ON.joinT += dt; if (!ON.gotLobby && ON.joinT > 1.6){ ON.joinT = 0; sendJoin(); } if (ON.hbT > 2){ ON.hbT = 0; netSend({ t:'hb' }); }
      if (ON.gotLobby && ON.hostId && NET.lastFrom[ON.hostId] && performance.now() - NET.lastFrom[ON.hostId] > 10000){ onlineLeave(); cur = Menu(); cur.msg = 'Oda bulunamadı / bağlantı koptu'; return; }
      if (!ON.gotLobby && S.t > 20){ onlineLeave(); cur = Menu(); cur.msg = 'Bu kodla oda bulunamadı'; return; } }
    if (!tap) return;
    if (inB(BACK, tap)){ onlineLeave(); cur = OnlineMenu(); return; }
    const me = ON.list.find(q => q.id === NET.id);
    if (me && inB(bTeam, tap)){ SFX.click(); if (ON.role === 'host'){ me.team = 1 - me.team; me.gk = false; hostAnnounce(); } else netSend({ t:'pick', team:1 - me.team, gk:false }); }
    if (me && inB(bGk, tap)){ SFX.click(); if (ON.role === 'host'){ if (!me.gk) for (const q of ON.list) if (q.team === me.team) q.gk = false; me.gk = !me.gk; hostAnnounce(); } else netSend({ t:'pick', gk:!me.gk }); }
    if (ON.role === 'host'){
      for (const [n, b] of bN) if (inB(b, tap) && ON.list.length <= (n + 1) * 2){ ON.n = n; SFX.click(); hostAnnounce(); }
      for (const [d, b] of bD) if (inB(b, tap)){ ON.dur = d; SFX.click(); hostAnnounce(); }
      if (inB(bStart, tap)){ const m = { t:'start', list:ON.list, n:ON.n, dur:ON.dur, seed:(Math.random() * 1e6) | 0 }; netSend(Object.assign({}, m), { rel:true }); SFX.whistle(); startOnline(m, 'host'); }
    } };
  S.draw = c => { drawStadBg(c, 1 / 60, .03); c.fillStyle = 'rgba(5,10,26,.82)'; c.fillRect(0, 0, W, H); uiBtn(c, BACK, '◀ Çık', { size:17 });
    c.fillStyle = 'rgba(255,255,255,.08)'; rr(c, bCode.x, bCode.y, bCode.w, bCode.h, 14); c.fill();
    txt(c, 'ODA KODU', bCode.x + bCode.w / 2, bCode.y + 30, 16, 'rgba(255,255,255,.75)', 'center', 'bold'); txt(c, ON.code, bCode.x + bCode.w / 2, bCode.y + 92, 58, '#f2c230', 'center', '900', 0);
    txt(c, ON.role === 'host' ? 'Bu kodu arkadaşlarına söyle' : (ON.gotLobby ? 'Odadasın — oda sahibi başlatınca maç başlar' : ON.status), bCode.x + bCode.w / 2, bCode.y + 140, 13, '#fff', 'center', 'normal', 0, 320);
    txt(c, 'Bağlantı: ' + (NET.okN ? '🟢 ' + NET.okN + ' sunucu' : '🟡 bağlanıyor…'), bCode.x + 10, bCode.y + 170, 13, '#fff');
    /* ayarlar (oda sahibi değiştirir) */
    txt(c, 'Takım boyutu', 520, 84, 14, '#fff'); for (const [n, b] of bN) uiBtn(c, b, n + "'e " + n, { on:ON.n === n, size:15, dis:ON.role !== 'host' && ON.n !== n });
    txt(c, 'Süre', 520, 142, 14, '#fff'); for (const [d, b, s] of bD) uiBtn(c, b, s, { on:ON.dur === d, size:15, dis:ON.role !== 'host' && ON.dur !== d });
    /* takımlar */
    for (let t = 0; t < 2; t++){ const x0 = 380 + t * 290, y0 = 210; c.fillStyle = KITS[t].col; rr(c, x0, y0, 270, 30, 8); c.fill(); txt(c, KITS[t].name + ' (' + ON.list.filter(q => q.team === t).length + ')', x0 + 135, y0 + 22, 16, '#fff', 'center', '900');
      ON.list.filter(q => q.team === t).forEach((q, i) => { const y = y0 + 52 + i * 34, R = rankOf(q.pts || 0); c.fillStyle = q.id === NET.id ? 'rgba(242,194,48,.22)' : 'rgba(255,255,255,.07)'; rr(c, x0, y - 22, 270, 30, 6); c.fill();
        rankBadge(c, x0 + 16, y - 7, R, 18); txt(c, (q.gk ? '🧤 ' : '') + q.name + (q.id === ON.hostId ? ' 👑' : ''), x0 + 32, y, 15, '#fff', 'left', 'bold', 0, 160); txt(c, R.name + ' ' + (q.pts || 0), x0 + 262, y, 12, R.col, 'right', 'bold'); });
      const empty = ON.n + 1 - ON.list.filter(q => q.team === t).length; if (empty > 0) txt(c, '+' + empty + ' boş yer (bot)', x0 + 135, y0 + 52 + ON.list.filter(q => q.team === t).length * 34, 13, 'rgba(255,255,255,.5)', 'center'); }
    const me = ON.list.find(q => q.id === NET.id);
    if (me){ uiBtn(c, bTeam, '⇄ Takım değiştir', { size:16 }); uiBtn(c, bGk, me.gk ? '⚽ Saha oyuncusu ol' : '🧤 Kaleci ol', { size:16, on:me.gk }); }
    if (ON.role === 'host') uiBtn(c, bStart, 'MAÇI BAŞLAT ▶', { bg:'#1f9d55', size:19 });
    if (ON.status && ON.role === 'client' && ON.gotLobby) pill(c, ON.status, 480, 520, 15, 'rgba(180,30,30,.9)', '#fff'); };
  return S;
}

/* =========================================================
   MAÇ SONU: istatistik + not + maçın oyuncusu + puan / rütbe
   ========================================================= */
function toResults(S){
  const M = S.M; CAMDRAG.on = false; showControls(null); try { crowdAmb(false); } catch(e){}
  const rows = M.P.map(p => { const win = Math.sign(M.score[p.team] - M.score[1 - p.team]); p.st.win = win; return { p, rt:playerRating(p.st, p.gk), win }; });
  const motm = rows.slice().sort((a, b) => b.rt - a.rt)[0];
  const totPoss = (M.poss[0] + M.poss[1]) || 1;
  /* kendi profilini güncelle */
  let my = null;
  if (M.me && !M.train){ const r = rows.find(q => q.p === M.me), P = prof(), d = matchPoints(r.win, r.rt, S.net === 'off');
    const s = M.me.st, xp = 60 + s.g * 25 + s.a * 15 + (r.win > 0 ? 40 : r.win === 0 ? 15 : 0) + (motm.p === M.me ? 30 : 0), lv0 = levelOf(P.xp);
    P.pts = Math.max(0, P.pts + d); P.xp += xp; P.games++; if (r.win > 0) P.wins++; else if (r.win < 0) P.losses++; else P.draws++;
    P.goals += s.g; P.assists += s.a; P.shots += s.sh; P.sot += s.sot; P.saves += s.sv; P.tackles += s.tk; if (motm.p === M.me) P.motm++; P.best = Math.max(P.best || 0, r.rt);
    P.hist = (P.hist || []).concat([{ r:r.win, s:M.score[M.me.team] + '-' + M.score[1 - M.me.team], m:S.net === 'off' ? 'Bot maçı ' + M.n + "'e " + M.n : 'Çevrim içi ' + M.n + "'e " + M.n, rt:r.rt, d }]).slice(-20); persist();
    my = { d, xp, lvUp:levelOf(P.xp) > lv0, rt:r.rt, win:r.win }; }
  /* odadaki oyuncuların sıralaması (gerçek oyuncular) */
  const humans = rows.filter(r => r.p.human && !M.train).map(r => ({ name:r.p.name, team:r.p.team, pts:Math.max(0, (r.p.pts || 0) + matchPoints(r.win, r.rt, S.net === 'off')), d:matchPoints(r.win, r.rt, S.net === 'off'), me:r.p === M.me })).sort((a, b) => b.pts - a.pts);
  if (!M.train && M.me){ (my && my.win > 0 ? SFX.win : my && my.win < 0 ? SFX.lose : SFX.ok)(); }
  cur = Results({ M, rows, motm, totPoss, my, humans, net:S.net });
}
function Results(R){
  const S = { t:0, tab:0 }, bOk = B_(700, 484, 230, 46), bTab = [B_(40, 484, 200, 46), B_(250, 484, 200, 46)];
  S.update = dt => { S.t += dt; if (!tap) return;
    if (inB(bOk, tap)){ SFX.click(); if (R.net !== 'off'){ onlineLeave(); } cur = Menu(); return; }
    bTab.forEach((b, i) => { if (inB(b, tap)){ S.tab = i; SFX.click(); } }); };
  S.draw = c => { const M = R.M; drawStadBg(c, 1 / 60, .02); c.fillStyle = 'rgba(5,10,26,.86)'; c.fillRect(0, 0, W, H);
    /* skor */
    c.fillStyle = KITS[0].col; rr(c, 220, 14, 180, 52, 10); c.fill(); c.fillStyle = KITS[1].col; rr(c, 560, 14, 180, 52, 10); c.fill();
    txt(c, KITS[0].name, 310, 48, 20, '#fff', 'center', '900'); txt(c, KITS[1].name, 650, 48, 20, '#fff', 'center', '900'); txt(c, M.score[0] + ' - ' + M.score[1], 480, 54, 40, '#f2c230', 'center', '900', 4);
    txt(c, 'Topla oynama  %' + Math.round(M.poss[0] / R.totPoss * 100) + ' — %' + Math.round(M.poss[1] / R.totPoss * 100), 480, 86, 14, '#fff', 'center', 'bold');
    if (S.tab === 0){
      const cols = [['OYUNCU', 60, 'left'], ['GOL', 300], ['ASİST', 350], ['ŞUT', 405], ['İSABET', 465], ['PAS %', 530], ['KAPMA', 595], ['KURTARIŞ', 670], ['NOT', 740]];
      for (const [h, x, a] of cols) txt(c, h, x, 116, 12, 'rgba(255,255,255,.6)', a || 'center', 'bold');
      R.rows.forEach((r, i) => { const p = r.p, s = p.st, y = 140 + i * 30; if (y > 470) return;
        c.fillStyle = p === M.me ? 'rgba(242,194,48,.2)' : i % 2 ? 'rgba(255,255,255,.04)' : 'rgba(255,255,255,.08)'; rr(c, 40, y - 20, 740, 27, 5); c.fill(); c.fillStyle = KITS[p.team].col; c.fillRect(40, y - 20, 5, 27);
        txt(c, (p.gk ? '🧤 ' : '') + (p.human ? '' : '🤖 ') + p.name + (R.motm.p === p ? '  ⭐' : ''), 60, y, 14, '#fff', 'left', 'bold', 0, 220);
        const vals = [s.g, s.a, s.sh, s.sot, s.pa ? Math.round(s.pc / s.pa * 100) : '-', s.tk, p.gk ? s.sv : '-']; [300, 350, 405, 465, 530, 595, 670].forEach((x, k) => txt(c, String(vals[k]), x, y, 14, '#fff', 'center'));
        txt(c, r.rt.toFixed(1), 740, y, 15, r.rt >= 7.5 ? '#7dff9a' : r.rt >= 6 ? '#fff' : '#ff8a8a', 'center', 'bold'); });
      /* maçın oyuncusu */
      c.fillStyle = 'rgba(242,194,48,.15)'; rr(c, 800, 104, 140, 160, 12); c.fill(); txt(c, '⭐ MAÇIN', 870, 130, 14, '#f2c230', 'center', 'bold'); txt(c, 'OYUNCUSU', 870, 148, 14, '#f2c230', 'center', 'bold');
      txt(c, R.motm.p.name, 870, 190, 18, '#fff', 'center', 'bold', 0, 130); txt(c, 'Not ' + R.motm.rt.toFixed(1), 870, 220, 16, '#7dff9a', 'center', 'bold');
    } else {
      txt(c, 'ODADAKİ SIRALAMA', 480, 124, 20, '#f2c230', 'center', 'bold');
      if (!R.humans.length) txt(c, '—', 480, 170, 16, '#fff', 'center');
      R.humans.forEach((h, i) => { const y = 160 + i * 36, Rk = rankOf(h.pts); c.fillStyle = h.me ? 'rgba(242,194,48,.2)' : 'rgba(255,255,255,.07)'; rr(c, 220, y - 24, 520, 32, 6); c.fill();
        txt(c, (i + 1) + '.', 240, y, 17, '#fff', 'left', 'bold'); rankBadge(c, 280, y - 8, Rk, 20); txt(c, h.name, 300, y, 16, '#fff', 'left', 'bold');
        txt(c, Rk.name + ' · ' + h.pts, 600, y, 15, Rk.col, 'right', 'bold'); txt(c, (h.d >= 0 ? '+' : '') + h.d, 720, y, 15, h.d >= 0 ? '#7dff9a' : '#ff8a8a', 'right', 'bold'); });
    }
    /* kendi sonucum */
    if (R.my){ const P = prof(), Rk = rankOf(P.pts); c.fillStyle = 'rgba(255,255,255,.08)'; rr(c, 800, 280, 140, 190, 12); c.fill();
      rankBadge(c, 870, 316, Rk, 40); txt(c, Rk.name, 870, 360, 16, Rk.col, 'center', 'bold'); txt(c, (R.my.d >= 0 ? '+' : '') + R.my.d + ' puan', 870, 386, 18, R.my.d >= 0 ? '#7dff9a' : '#ff8a8a', 'center', 'bold');
      txt(c, P.pts + ' toplam', 870, 408, 13, '#fff', 'center'); txt(c, '+' + R.my.xp + ' XP', 870, 432, 14, '#f2c230', 'center', 'bold'); if (R.my.lvUp) txt(c, 'SEVİYE ATLADIN!', 870, 456, 13, '#7dff9a', 'center', 'bold'); }
    uiBtn(c, bTab[0], '📊 İstatistikler', { on:S.tab === 0, size:16 }); uiBtn(c, bTab[1], '🏆 Sıralama', { on:S.tab === 1, size:16 }); uiBtn(c, bOk, 'TAMAM', { bg:'#1f9d55' }); };
  return S;
}

/* =========================================================
   GÜNCELLEME + ANA DÖNGÜ
   ========================================================= */
let UPDATE_MSG = '';
async function hardUpdate(){
  UPDATE_MSG = 'Güncelleniyor…';
  try { if (window.caches){ const ks = await caches.keys(); await Promise.all(ks.map(k => caches.delete(k))); } } catch(e){}
  try { if (navigator.serviceWorker){ const rs = await navigator.serviceWorker.getRegistrations(); await Promise.all(rs.map(r => r.unregister())); } } catch(e){}
  location.replace(location.pathname + '?u=' + Date.now());
}
async function checkVersion(manual){
  try { const r = await fetch('version.json?t=' + Date.now(), { cache:'no-store' }); if (!r.ok) throw 0; const j = await r.json();
    if (j.v && j.v !== VERSION){ let tried = null; try { tried = sessionStorage.getItem('pcf_upd'); } catch(e){} if (tried !== j.v){ try { sessionStorage.setItem('pcf_upd', j.v); } catch(e){} UPDATE_MSG = 'Yeni sürüm (' + j.v + ') yükleniyor…'; setTimeout(hardUpdate, 600); } }
    else if (manual){ UPDATE_MSG = 'Güncel sürümdesiniz (' + VERSION + ') ✓'; setTimeout(() => UPDATE_MSG = '', 2500); }
  } catch(e){ if (manual){ UPDATE_MSG = 'İnternet yok, sonra tekrar deneyin'; setTimeout(() => UPDATE_MSG = '', 2500); } }
}
if ('serviceWorker' in navigator){
  const hadCtrl = !!navigator.serviceWorker.controller; let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!hadCtrl || reloaded) return; reloaded = true; location.reload(); });
  addEventListener('load', () => { navigator.serviceWorker.register('sw.js', { updateViaCache:'none' }).then(reg => { reg.update().catch(() => {});
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible'){ reg.update().catch(() => {}); checkVersion(); } }); }).catch(() => {}); });
}
addEventListener('load', () => checkVersion());
if (location.search.indexOf('u=') >= 0){ try { history.replaceState(null, '', location.pathname); } catch(e){} }
let cur = null, hitstop = 0, shake = 0;
let last = performance.now();
function loop(now){
  const rdt = Math.min(.033, (now - last) / 1000); last = now;
  if (!paused){ gameTime += rdt; try { cur.update(rdt); } catch(e){ console.error(e); } tap = null; }
  tap = null; netTick();
  ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0); ctx.clearRect(0, 0, W, H);
  if (!window.__nodraw){ R3.begin(); try { cur.draw(ctx); } catch(e){ console.error(e); } R3.end(); }
  requestAnimationFrame(loop);
}
cur = Splash();
requestAnimationFrame(loop);
window.__sim = sec => { for (let i = 0; i < sec * 60; i++){ gameTime += 1 / 60; cur.update(1 / 60); tap = null; } };
