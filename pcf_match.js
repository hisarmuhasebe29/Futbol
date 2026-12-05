'use strict';
/* =========================================================
   PROFESYONEL ÇEVRİM İÇİ FUTBOL   ·   pcf_match.js — maç motoru
   Her oyuncu sahadaki TEK futbolcuyu yönetir (boş yerleri botlar doldurur). Top fizikle hareket eder, ayağa yapışmaz:
   koşarken dokunup önüne iter, durunca kontrol eder; şutun yönü = kamera/nişan, gücü = basılı tutma süresi,
   yükseklik = nişanın yukarı açısı, falso = bırakırken joystik sağ/sol. Kafa vuruşu, kayarak müdahale, sprint (dayanıklılık),
   kaleci: yakalar / çeler / uçar. 1. şahıs ve 3. şahıs kamera.
   Çevrim içi: odayı kuran telefon fiziği yönetir (ev sahibi), diğerleri tuşlarını yollar; görüntü 15 kez/sn eşitlenir.
   ========================================================= */
const FW_ = 34;                                                   // saha yarı genişliği (z)
const PEN_X = GL - 16.5, PEN_Z = 20.16;                           // ceza sahası
const FIELD_SLOTS = { 1:['FW'], 2:['FW', 'DF'], 3:['FW', 'MF', 'DF'], 4:['FW', 'MF', 'MF', 'DF'] };
const HOME = { FW:[-.06, 0], MF:[-.34, 0], DF:[-.62, 0], GK:[-.97, 0] };
const DIFF_BOT = [{ react:.42, acc:.62, spd:.9, tackle:.4, gk:.55 }, { react:.3, acc:.78, spd:.97, tackle:.7, gk:.72 }, { react:.2, acc:.9, spd:1.03, tackle:1, gk:.86 }];
const SPD_RUN = 6.1, SPD_SPR = 8.1, REACH = 1.05;
const vlen = (x, z) => Math.hypot(x, z);
const fwd = y => [Math.cos(y), -Math.sin(y)];
MODES.pcf = { shoot:['H', '⚽'], pass:['I', '➡️'], thru:['J', '⤴️'], lob:['K', '🌙'], dash:['L', '💨'] };
MODES.pcfgk = { shoot:['H', '⚽'], pass:['I', '➡️'], jump:['J', '🧤'], tackle:['K', '🦶'], dash:['L', '💨'] };

/* ---------- maç kurulumu ----------
   def: { n (takım başı saha oyuncusu 1..4), dur (sn), diff, train (antrenman), list:[{ id, name, team, gk, prof, pts, bot }] , net:'off'|'host'|'client', myId } */
function newMatch(def){
  const M = { kind:'stad', def, n:def.n, dur:def.dur, clock:def.dur, t:0, state:'intro', stT:3.2, score:[0, 0], P:[], texts:[], conf:[], chat:[], bubbles:[],
    camPos:new THREE.Vector3(-30, 14, 0), camLook:new THREE.Vector3(0, 0, 0), focus:{ x:0, z:0 }, cheer:false, kickTeam:0, restartTeam:-1, restartPt:null, events:[], evId:0,
    cam:{ yaw:0, pitch:.06, mode:SAVE.cam1p ? '1p' : '3p', dragT:9 }, me:null, inputs:{}, lastIn:{}, snapT:0, sendT:0, tick:0, train:!!def.train, poss:[0, 0], goalsLog:[] };
  M.B = { x:0, y:BR, z:0, vx:0, vy:0, vz:0, spin:0, rot:0, yaw:0, last:null, prev:null, lastT:0, pass:null, shot:null, holder:null, inNet:0, life:0 };
  /* yuvaları doldur: her takım n saha oyuncusu + 1 kaleci */
  let bi = 0;
  for (let t = 0; t < 2; t++){
    if (def.train && t === 1){ M.P.push(mkPlayer(M, t, 'GK', null, bi++)); continue; }
    if (def.train && t === 0){ const h = def.list.find(q => q.team === 0) || def.list[0]; M.P.push(mkPlayer(M, 0, 'FW', h, bi++)); continue; }
    const humans = def.list.filter(q => q.team === t), gkH = humans.find(q => q.gk), fieldH = humans.filter(q => q !== gkH);
    M.P.push(mkPlayer(M, t, 'GK', gkH || null, bi++));
    FIELD_SLOTS[def.n].forEach((role, i) => M.P.push(mkPlayer(M, t, role, fieldH[i] || null, bi++)));
  }
  M.me = M.P.find(p => p.owner === def.myId) || null;
  M.liveOwners = new Set(def.list.filter(q => !q.bot).map(q => q.id));
  if (M.me) M.cam.yaw = M.me.team === 0 ? 0 : Math.PI;
  placeKick(M, 0);
  return M;
}
function mkPlayer(M, team, role, h, idx){
  const bp = h ? h.prof : botProf(idx * 7 + team * 31 + (M.def.seed || 1)), num = h ? (h.prof.num || 10) : (role === 'GK' ? 1 : [9, 8, 6, 4, 7][idx % 5]);
  M.usedNames = M.usedNames || new Set(); if (!h){ let k = BOT_NAMES.indexOf(bp.name); for (let n = 0; n < BOT_NAMES.length && M.usedNames.has(bp.name); n++){ k = (k + 1) % BOT_NAMES.length; bp.name = BOT_NAMES[k]; } }
  M.usedNames.add(h ? h.name : bp.name);
  const name = h ? h.name : bp.name, gk = role === 'GK';
  return { i:idx, id:'p' + idx, team, role, gk, owner:h ? h.id : null, human:!!h, name, num, look:lookFrom(bp, team, gk, num, name), prof:bp, pts:h ? (h.pts || 0) : 0,
    x:0, z:0, y:0, vx:0, vz:0, vy:0, yaw:team ? Math.PI : 0, sp:0, animT:Math.random() * 3, gph:Math.random() * 6, sta:1, kick:0, kickReq:null, touchCd:0, slideT:0, slideCd:0, slideDir:0,
    stun:0, jumpT:0, dive:null, hold:0, charge:0, chKind:0, think:0, decT:0, botRx:0, botRz:0, inp:{ mx:0, mz:0, sp:0 }, bubble:null,
    st:{ g:0, a:0, sh:0, sot:0, pa:0, pc:0, tk:0, sv:0, ga:0, pos:0, own:0 } };
}
const attDir = t => t === 0 ? 1 : -1;
function homeSpot(M, p){ const h = HOME[p.role], d = attDir(p.team), same = M.P.filter(q => q.team === p.team && q.role === p.role), k = same.indexOf(p), n = same.length;
  const z = n > 1 ? (k - (n - 1) / 2) * 18 : (p.role === 'FW' && M.n >= 3 ? 0 : 0); return { x:d * h[0] * GL, z }; }
function placeKick(M, team){
  for (const p of M.P){ const s = homeSpot(M, p); p.x = s.x; p.z = s.z + (p.role === 'FW' && p.team === team ? 0 : 0); p.vx = p.vz = 0; p.yaw = p.team ? Math.PI : 0; p.kick = 0; p.slideT = 0; p.stun = 0; p.dive = null; p.hold = 0; p.y = 0; p.kickReq = null;
    if (p.role === 'FW' && p.team === team && M.P.filter(q => q.team === team && q.role === 'FW')[0] === p){ p.x = -attDir(team) * .7; p.z = 0; } }
  const B = M.B; Object.assign(B, { x:0, y:BR, z:0, vx:0, vy:0, vz:0, spin:0, last:null, prev:null, pass:null, shot:null, holder:null, inNet:0 });
  M.kickTeam = team; M.restartTeam = team; M.restartPt = { x:0, z:0 };
}
function evt(M, e){ e.id = ++M.evId; e.at = M.t; M.events.push(e); if (M.events.length > 40) M.events.shift(); onEvt(M, e); }
/* olaylar (ses, yazı) — ev sahibinde ve ağdan gelince istemcide aynı şekilde çalışır */
function onEvt(M, e){
  if (e.k === 'kick') (e.pw > .62 ? SFX.ballKick : SFX.pass)(e.pw);
  else if (e.k === 'head') SFX.header();
  else if (e.k === 'post'){ SFX.post(); vib([30, 20, 30]); }
  else if (e.k === 'save'){ SFX.gloveCatch(); M.texts.push({ s:e.c ? 'TUTTU!' : 'KURTARIŞ!', t:0, col:'#7dff9a' }); }
  else if (e.k === 'goal'){ SFX.net(); SFX.goal && SFX.goal(); setTimeout(() => SFX.roar(), 150); vib([60, 40, 120]); M.cheer = true; M.conf = M.conf || []; if (typeof confetti === 'function') confetti(M, 70); M.goalBanner = { team:e.team, name:e.name, og:e.og, t:0, as:e.as }; confetti(M, 120);
    M.goalsLog.push({ team:e.team, name:e.name, min:e.min, og:e.og }); }
  else if (e.k === 'whistle'){ SFX.whistle(); if (e.s) M.texts.push({ s:e.s, t:0, col:'#ffffff' }); }
  else if (e.k === 'end'){ SFX.longWhistle(); }
  else if (e.k === 'chat'){ const p = M.P.find(q => q.id === e.p); if (p){ p.bubble = { s:e.s, t:0 }; M.chat.push({ name:p.name, s:e.s, team:p.team, t:0 }); if (M.chat.length > 5) M.chat.shift(); SFX.blip(); } }
  else if (e.k === 'tackle'){ SFX.tackleHit(); }
  else if (e.k === 'out'){ SFX.shortWhistle && SFX.shortWhistle(); M.texts.push({ s:e.s, t:0, col:'#f2c230' }); }
}

/* ---------- fizik: top ---------- */
function ballStep(M, dt){
  const B = M.B; if (B.holder){ const h = B.holder, f = fwd(h.yaw); B.x = h.x + f[0] * .38; B.z = h.z + f[1] * .38; B.y = 1.05 + (h.y || 0); B.vx = h.vx; B.vz = h.vz; B.vy = 0; return; }
  const px = B.x, py = B.y, pz = B.z;
  B.vy -= 9.8 * dt;
  const sp = Math.hypot(B.vx, B.vz);
  if (B.y > BR + .02){ const drag = Math.pow(.985, dt * 60); B.vx *= drag; B.vz *= drag; B.vy *= Math.pow(.995, dt * 60);
    if (Math.abs(B.spin) > .01 && sp > 1){ const k = B.spin * 3.2 * dt; B.vx += -B.vz / sp * k * sp * .12; B.vz += B.vx / sp * k * sp * .12; } B.spin *= Math.pow(.6, dt); }
  else { const fr = Math.max(0, sp - 3.2 * dt) / (sp || 1); B.vx *= fr * Math.pow(.88, dt); B.vz *= fr * Math.pow(.88, dt); B.spin *= Math.pow(.2, dt); }
  B.x += B.vx * dt; B.y += B.vy * dt; B.z += B.vz * dt;
  if (B.y < BR){ B.y = BR; if (B.vy < -1.4){ B.vy = -B.vy * .52; if (B.vy > 2.5) SFX.bounce && SFX.bounce(); } else B.vy = 0; }
  const s2 = Math.hypot(B.vx, B.vz); if (s2 > .05){ B.yaw = yawTo(B.vx, B.vz); B.rot -= s2 * dt / BR; }
  /* kale: direk / üst direk / gol / file */
  for (const sd of [1, -1]){
    const gx = sd * GL;
    if ((px - gx) * (B.x - gx) <= 0 && (sd * B.vx > 0)){
      const k = (gx - px) / ((B.x - px) || 1e-6), zc = pz + (B.z - pz) * k, yc = py + (B.y - py) * k;
      const postHit = Math.abs(Math.abs(zc) - GW) < BR + .07 && yc < GH + .05, barHit = Math.abs(yc - GH) < BR + .07 && Math.abs(zc) < GW;
      if (M.state === 'play' && (postHit || barHit)){ B.x = gx - sd * (BR + .02); B.vx = -B.vx * .55; if (barHit) B.vy = -Math.abs(B.vy) * .4 + (yc > GH ? 2 : -1); else B.vz += (zc > 0 ? 1 : -1) * Math.abs(B.vx) * .2 * Math.sign(Math.abs(zc) - GW || 1); evt(M, { k:'post' }); continue; }
      if (Math.abs(zc) < GW - BR * .5 && yc < GH - BR * .5){ if (M.state === 'play') goalScored(M, sd > 0 ? 0 : 1); B.inNet = sd; }
    }
    if (B.inNet === sd){ if (sd * B.x > GL + 1.8){ B.x = sd * (GL + 1.8); B.vx = -sd * Math.abs(B.vx) * .1; B.vz *= .4; } if (Math.abs(B.z) > GW - .1){ B.z = Math.sign(B.z) * (GW - .1); B.vz *= -.2; } if (B.y > GH - .1){ B.y = GH - .1; B.vy = -Math.abs(B.vy) * .2; } }
  }
  if (M.state !== 'play' || B.inNet) return;
  /* taç / korner / aut */
  if (Math.abs(B.z) > FW_ + BR){ const tm = B.last ? 1 - B.last.team : 0; restart(M, tm, { x:clamp(B.x, -GL + 1, GL - 1), z:Math.sign(B.z) * (FW_ - .3) }, 'TAÇ'); return; }
  if (Math.abs(B.x) > GL + BR){ const sd = Math.sign(B.x), defT = sd > 0 ? 1 : 0, lt = B.last ? B.last.team : 1 - defT;
    if (lt === defT) restart(M, 1 - defT, { x:sd * (GL - .5), z:Math.sign(B.z || 1) * (FW_ - .5) }, 'KORNER');
    else restart(M, defT, { x:sd * (GL - 5.5), z:0 }, 'AUT'); }
}
function restart(M, team, pt, label){
  const B = M.B; Object.assign(B, { x:pt.x, z:pt.z, y:BR, vx:0, vy:0, vz:0, spin:0, pass:null, shot:null });
  M.restartTeam = team; M.restartPt = pt; M.restartT = 6; evt(M, { k:'out', s:label });
  if (label === 'AUT'){ const g = M.P.find(p => p.team === team && p.gk); if (g){ g.x = pt.x - attDir(team) * .8; g.z = 0; } }
  else { const tk = M.P.filter(p => p.team === team && !p.gk).sort((a, b) => vlen(a.x - pt.x, a.z - pt.z) - vlen(b.x - pt.x, b.z - pt.z))[0]; if (tk && !tk.human){ const d = attDir(team); tk.x = pt.x - d * .8; tk.z = pt.z - Math.sign(pt.z) * .4; } }
}
function goalScored(M, team){
  const B = M.B; let sc = B.last, og = sc && sc.team !== team;
  if (og && B.lastShot && B.lastShot.team === team && M.t - B.lastShot.t < 4){ sc = B.lastShot.by; og = false; } /* sekip giren şut atana yazılır */
  M.score[team]++; M.state = 'goal'; M.stT = 3.6; M.scoredBy = team;
  let as = null;
  if (sc && !og){ sc.st.g++; if (B.prev && B.prev !== sc && B.prev.team === sc.team && M.t - B.prevT < 10){ B.prev.st.a++; as = B.prev.name; } }
  if (sc && og) sc.st.own++;
  for (const p of M.P) if (p.gk && p.team !== team) p.st.ga++;
  if (B.shot && B.shot.team === team && sc && !B.shot.on) B.shot.by.st.sot++;
  evt(M, { k:'goal', team, name:sc ? sc.name : '?', og:!!og, as, min:Math.max(0, Math.floor((M.dur - M.clock) / 60)) });
}
/* ---------- vuruş ---------- */
function doKick(M, p, R){ p.drib = false; p.sprDrib = false;
  const B = M.B, pw = clamp(R.power, 0, 1), f = fwd(R.yaw);
  let speed, vy;
  if (R.kind === 'lob'){ const D = clamp(R.dist || 20, 6, 55), T = .7 + D / 24, k = .907; speed = D * k / (1 - Math.exp(-k * T)); vy = 9.8 * T / 2 * 1.08; }   /* havada sürtünmeyi hesaba katar */
  else if (R.kind === 'pass'){ speed = 5 + pw * 17; vy = Math.max(0, R.pitch) * speed * .55; }
  else { speed = 9 + pw * 23; const ang = clamp(R.pitch * 1.15 + pw * .05 + .03, -.05, .85); vy = Math.sin(ang) * speed; speed *= Math.cos(ang); }
  if (!p.human){ const err = (1 - DIFF_BOT[M.def.diff != null ? M.def.diff : SAVE.diff || 1].acc) * .09 * (R.kind === 'pass' ? .6 : 1); const a = R.yaw + rand(-1, 1) * err; f[0] = Math.cos(a); f[1] = -Math.sin(a); }
  B.holder = null; B.vx = f[0] * speed + p.vx * .25; B.vz = f[1] * speed + p.vz * .25; B.vy = vy; B.y = Math.max(B.y, BR + .01); B.spin = (R.curl || 0) * (R.kind === 'pass' ? .4 : 1.1);
  touch(M, p); p.kick = .38; p.kickReq = null; p.touchCd = .3;
  /* istatistik: şut mu pas mı */
  const d = attDir(p.team), gx = d * GL, tLine = (gx - B.x) / (B.vx || 1e-6), zc = B.z + B.vz * tLine, dist = vlen(gx - B.x, B.z);
  if (R.kind === 'shot' && d * B.vx > 2 && tLine > 0 && Math.abs(zc) < GW + 4 && dist < 42){ p.st.sh++; B.shot = { by:p, team:p.team, t:M.t }; B.lastShot = B.shot; B.pass = null; }
  else { p.st.pa++; B.pass = { by:p, team:p.team, t:M.t, to:R.to != null ? R.to : -1 }; B.shot = null; }
  evt(M, { k:'kick', pw });
}
/* ayakta müdahale (oyuncu tuşu ve botlar) */
function standTackle(M, p){ const B = M.B, c = B.last; p.kick = .3;
  if (c && c.team !== p.team && !c.gk && !B.holder && p.stun <= 0 && vlen(B.x - p.x, B.z - p.z) < 1.7 && B.y < .7 && M.t - B.lastT < 1.2){
    if (Math.random() < (c.burstT > 0 ? .28 : .6)){ const f = fwd(p.yaw); c.drib = false; B.vx = f[0] * 3.2 + p.vx * .4; B.vz = f[1] * 3.2 + p.vz * .4; touch(M, p); p.touchCd = .25; c.stun = .45; evt(M, { k:'tackle', x:p.x, z:p.z }); SFX.tackleHit && SFX.tackleHit(); return true; }
    p.stun = .3; } SFX.whiff && p.human && SFX.whiff(); return false; }
function touch(M, p){ const B = M.B;
  if (B.last !== p){ if (B.pass && M.t - B.pass.t < 7 && B.pass.by !== p){ if (B.pass.team === p.team) B.pass.by.st.pc++; else if (!p.gk) p.st.int = (p.st.int || 0) + 1; } B.pass = null;
    if (B.last && B.last.team !== p.team && M.t - B.lastT < .7 && M.t - (B.ctrlT || 0) > .6 && !(M.t - (p.tkAt || -9) < 2.5) && !p.gk){ p.st.tk++; p.tkAt = M.t; }
    if (B.last) { B.prev = B.last; B.prevT = B.lastT; } B.ctrlT = M.t; }
  if (B.shot && B.shot.team !== p.team && p.gk){ if (!B.shot.on){ B.shot.on = 1; B.shot.by.st.sot++; p.st.sv++; } evt(M, { k:'save', c:!!B.holder }); }
  if (B.shot && B.shot.by !== p) B.shot = null;
  B.last = p; B.lastT = M.t; if (M.restartTeam >= 0 && p.team === M.restartTeam) M.restartTeam = -1; else if (M.restartTeam >= 0 && p.team !== M.restartTeam) M.restartTeam = -1;
}
/* ---------- oyuncu güncellemesi ---------- */
function playerStep(M, p, dt){
  const inp = p.inp, B = M.B;
  if (p.kick > 0) p.kick -= dt; if (p.touchCd > 0) p.touchCd -= dt; if (p.slideCd > 0) p.slideCd -= dt; if (p.stun > 0) p.stun -= dt; if (p.jumpT > 0) p.jumpT -= dt;
  if (p.kickReq && M.t - p.kickReq.t > .28) p.kickReq = null;
  if (p.bubble){ p.bubble.t += dt; if (p.bubble.t > 3) p.bubble = null; }
  p.animT += dt;
  /* zıplama */
  if (p.y > 0 || p.vy > 0){ p.vy -= 9.8 * dt; p.y += p.vy * dt; if (p.y <= 0){ p.y = 0; p.vy = 0; } }
  /* kaleci uçuşu */
  if (p.dive){ const D = p.dive; D.t += dt; const k = D.t / D.dur;
    if (k < 1){ p.vz = D.dz * 5.0 * (1 - k * .4); p.vx = D.dx * 2.2; p.roll = -D.dz * Math.min(1, k * 2.2) * 1.35 * attDir(p.team); p.yh = .2 + Math.sin(Math.min(1, k) * Math.PI) * D.h; }
    else if (k < 1.9){ p.vx *= .8; p.vz *= .8; p.yh = .1; } else { p.dive = null; p.roll = 0; p.yh = 0; }
    p.x += p.vx * dt; p.z += p.vz * dt; clampPlayer(p); p.sp = vlen(p.vx, p.vz); gkBall(M, p, dt); return; }
  if (p.stun > 0){ p.vx *= Math.pow(.05, dt); p.vz *= Math.pow(.05, dt); }
  else if (p.slideT > 0){ p.slideT -= dt; const f = fwd(p.slideDir), s = 9 * Math.max(0, p.slideT / .55); p.vx = f[0] * s; p.vz = f[1] * s; p.yaw = p.slideDir;
    if (B.y < .5 && !B.holder && vlen(B.x - (p.x + f[0] * .6), B.z - (p.z + f[1] * .6)) < .85){ const op = B.last && B.last.team !== p.team; B.vx = f[0] * 9 + rand(-1.5, 1.5); B.vz = f[1] * 9 + rand(-1.5, 1.5); B.vy = 1.5; touch(M, p); if (op) evt(M, { k:'tackle' }); }
    for (const q of M.P) if (q.team !== p.team && q.stun <= 0 && !q.gk && vlen(q.x - p.x, q.z - p.z) < .9){ q.stun = .9; q.vx += f[0] * 2; q.vz += f[1] * 2; } }
  else {
    const m = Math.min(1, vlen(inp.mx, inp.mz)), spr = inp.sp && p.sta > .06 && m > .3, bd = p.human ? 1 : DIFF_BOT[M.def.diff != null ? M.def.diff : SAVE.diff || 1].spd;
    if (p.burstT > 0) p.burstT -= dt; if (p.burstCd > 0) p.burstCd -= dt;
  const max = (spr ? SPD_SPR : SPD_RUN) * (p.burstT > 0 ? 1.4 : 1) * bd * (p.gk ? .96 : 1) * (p.charge > 0 ? .8 : 1), tx = m > .05 ? inp.mx / (m || 1) * max * m : 0, tz = m > .05 ? inp.mz / (m || 1) * max * m : 0;
    const acc = (m > .05 ? 20 : 26) * dt; const dvx = tx - p.vx, dvz = tz - p.vz, dl = vlen(dvx, dvz); if (dl > acc){ p.vx += dvx / dl * acc; p.vz += dvz / dl * acc; } else { p.vx = tx; p.vz = tz; }
    p.sta = clamp(p.sta + (spr ? -.2 : .11) * dt, 0, 1);
    if (p.charge > 0 && p.human && p.aimYaw != null) p.yaw = angLerp(p.yaw, p.aimYaw, Math.min(1, dt * 14));
    else if (vlen(p.vx, p.vz) > .6) p.yaw = angLerp(p.yaw, yawTo(p.vx, p.vz), Math.min(1, dt * 11));
    else if (p.aimYaw != null && p.human) p.yaw = angLerp(p.yaw, p.aimYaw, Math.min(1, dt * 5));
  }
  /* yeniden başlamada rakip 4 m uzakta durur */
  if (M.restartTeam >= 0 && p.team !== M.restartTeam && M.restartPt){ const dx = p.x - M.restartPt.x, dz = p.z - M.restartPt.z, d = vlen(dx, dz); if (d < 4){ p.x = M.restartPt.x + dx / (d || 1) * 4; p.z = M.restartPt.z + dz / (d || 1) * 4; } }
  if (M.state === 'kick' && M.kickTeam !== p.team){ if (vlen(p.x, p.z) < 6){ const d = vlen(p.x, p.z) || 1; p.x = p.x / d * 6; p.z = p.z / d * 6; } }
  if (M.state === 'kick' && attDir(p.team) * p.x > .2) p.x = attDir(p.team) * .2;
  p.x += p.vx * dt; p.z += p.vz * dt; clampPlayer(p);
  p.sp = vlen(p.vx, p.vz);
  /* top ile etkileşim */
  if (B.holder === p){ p.holdT = (p.holdT || 0) + dt;
    if (p.kickReq){ p.holdT = 0; doKick(M, p, p.kickReq); }
    else if (p.human && p.holdT > 6){ p.holdT = 0; const tgt = M.P.filter(q => q.team === p.team && !q.gk).sort((a, b) => openness(M, b, p.team) - openness(M, a, p.team))[0]; /* 6 sn'den fazla tutulamaz */
      if (tgt){ const dd = vlen(tgt.x - p.x, tgt.z - p.z); doKick(M, p, { kind:'pass', power:clamp((dd * .6 - 3) / 17, .2, 1), yaw:yawTo(tgt.x - p.x, tgt.z - p.z), pitch:dd > 20 ? .3 : .05, curl:0, t:M.t }); } else doKick(M, p, { kind:'pass', power:.6, yaw:p.yaw, pitch:.3, curl:0, t:M.t });
      M.texts.push({ s:'6 SANİYE — top bırakıldı', t:0, col:'#ff8a8a' }); }
    else if (!p.human && p.hold > 0){ p.hold -= dt; } return; }
  if (B.holder) return;
  const f = fwd(p.yaw), fx = p.x + f[0] * .32, fz = p.z + f[1] * .32, dx = B.x - fx, dz = B.z - fz, d = vlen(dx, dz);
  if (p.kickReq && (d < REACH || (p.drib && d < 2.4)) && B.y < 1.0 && M.state !== 'goal'){ p.drib = false; doKick(M, p, p.kickReq); return; }
  if (gkBall(M, p, dt)) return;
  /* kafa vuruşu */
  const head = 1.72 + p.y, hd2 = Math.hypot(B.x - p.x, B.z - p.z);
  if (B.y > 1.25 + p.y && B.y < 2.45 + p.y && hd2 < .62 && p.touchCd <= 0){
    const ay = p.aimYaw != null && p.human ? p.aimYaw : p.yaw, af = fwd(ay), bs = Math.hypot(B.vx, B.vz) * .35 + (p.y > 0 ? 9 : 7);
    B.vx = af[0] * bs; B.vz = af[1] * bs; B.vy = (p.human ? clamp(p.aimPitch || 0, -.4, .5) : -.1) * 6 + (B.y < head ? 1.5 : -1.5); touch(M, p); p.touchCd = .35; evt(M, { k:'head' });
    if (M.P && attDir(p.team) * B.vx > 4 && Math.abs(p.x - attDir(p.team) * GL) < 20){ p.st.sh++; B.shot = { by:p, team:p.team, t:M.t }; B.lastShot = B.shot; }
    return; }
  /* göğüs / uyluk ile indirme: bel hizasında gelen top */
  if (!p.gk && !p.drib && B.y > .62 && B.y < 1.25 + p.y && hd2 < .75 && p.touchCd <= 0 && p.slideT <= 0 && p.stun <= 0 && B.vy < 3){
    const rel = vlen(B.vx - p.vx, B.vz - p.vz);
    if (rel > 20 && Math.random() < .5){ B.vx = -B.vx * .3 + p.vx; B.vz = -B.vz * .3 + p.vz; B.vy = 2; p.touchCd = .3; touch(M, p); return; }   /* çok sert: sekti */
    B.vx = p.vx * .9 + f[0] * .7; B.vz = p.vz * .9 + f[1] * .7; B.vy = -1.2; p.touchCd = .12; touch(M, p); evt(M, { k:'chest', x:p.x, z:p.z }); return; }
  /* YARI YAPIŞKAN TOP SÜRME
     normal koşu: top ayağının dibinde (0,55–0,8 m) · sprint: 1,5–1,9 m öne açılır, rakip araya girebilir */
  const ctrlR = p.inp.sp && p.sp > SPD_RUN * .9 ? .7 : .95;
  if (!p.drib && d < ctrlR && B.y < .7 && p.touchCd <= 0 && p.slideT <= 0 && p.stun <= 0){
    const rvx = B.vx - p.vx, rvz = B.vz - p.vz, rel = vlen(rvx, rvz), o = B.last;
    /* rakip topu yakından sürüyorsa kendiliğinden alınmaz (MÜDAHALE / KAYARAK gerekir); sprintte top açıksa alınabilir */
    const guarded = o && o !== p && o.team !== p.team && o.drib && !o.sprDrib && M.t - B.lastT < .3;
    if (!(guarded && Math.random() > .04)){
      if (rel > 15 && !p.gk && Math.random() < clamp((rel - 15) / 16, 0, .65)){ const nl = d || 1; B.vx = -dx / nl * rel * .35 + p.vx; B.vz = -dz / nl * rel * .35 + p.vz; B.vy = Math.abs(B.vy) * .3 + .5; p.touchCd = .25; touch(M, p); return; }  /* sert top: kontrol kaçtı */
      if (o && o.drib && o !== p){ o.drib = false; if (o.team !== p.team) o.stun = Math.max(o.stun, .15); }
      p.drib = true; touch(M, p); p.touchCd = .1; } else p.touchCd = .3;
  }
  if (p.drib){
    const far = vlen(B.x - p.x, B.z - p.z);
    if (B.last !== p || B.holder || B.y > .95 || p.stun > 0 || p.slideT > 0 || far > 2.6 || M.state === 'goal'){ p.drib = false; p.sprDrib = false; }
    else {
      const spr = !!(p.inp.sp && p.sp > SPD_RUN * .9); p.sprDrib = spr;
      const lead = spr ? 1.5 + .4 * Math.sin(p.animT * 5) : .62 + Math.min(.28, p.sp * .045), k = spr ? 5 : 15, lat = spr ? 0 : (p.prof && p.prof.foot === 'Sol' ? -.2 : .2);   /* güçlü ayağın önünde */
      const tx = p.x + f[0] * lead + Math.sin(p.yaw) * lat, tz = p.z + f[1] * lead + Math.cos(p.yaw) * lat;
      B.vx = p.vx + (tx - B.x) * k; B.vz = p.vz + (tz - B.z) * k; if (B.y < .3){ B.vy = 0; B.y = BR; } B.lastT = M.t; B.spin = 0;
    }
  }
  if (B.last === p && d < 1.4) p.st.pos += dt;
}
/* kaleci: ceza sahasında yakalama / çelme (uçarken de) */
function gkBall(M, p, dt){ const B = M.B;
  if (B.holder) return false;
  if (p.gk && M.state === 'play' && Math.abs(B.x) > PEN_X && Math.sign(B.x) === -attDir(p.team) && Math.abs(B.z) < PEN_Z){
    const bs = Math.hypot(B.vx, B.vy, B.vz), reach = p.dive ? 1.05 : .85; let hd = 99;
    for (const k of [0, .5, 1]){ const bx = B.x - B.vx * dt * k, bz = B.z - B.vz * dt * k, by = B.y - B.vy * dt * k;
      const dyv = p.dive ? Math.max(0, Math.abs(by - (p.yh + .35)) - .45) : Math.max(0, by - (2.15 + p.y)); hd = Math.min(hd, Math.hypot(bx - p.x, bz - p.z, dyv)); }
    if (hd < reach && !(B.last === p && M.t - B.lastT < .4)){
      if (p.dive && hd > reach * .78 && bs > 14){ B.vx *= .5; B.vz = B.vz * .4 + Math.sign((B.z - p.z) || 1) * rand(3.5, 6); B.vy = Math.abs(B.vy) * .5 + rand(1, 3.5); touch(M, p); p.touchCd = .5; B.last = p; B.lastT = M.t + .3; return true; }
      if (bs > 23 || (p.dive && bs > 16 && Math.random() < .45)){ const n = [B.x - p.x, B.z - p.z], nl = vlen(n[0], n[1]) || 1; B.vx = attDir(p.team) * Math.abs(B.vx) * .35 + n[0] / nl * 3; B.vz = n[1] / nl * 6 + B.vz * .2; B.vy = Math.abs(B.vy) * .4 + 2; touch(M, p); p.touchCd = .4; }
      else { B.holder = p; B.vx = B.vz = B.vy = 0; p.hold = p.human ? 99 : rand(1.2, 2.2); touch(M, p); }
      return true; }
  }
  return false;
}
function clampPlayer(p){ p.x = clamp(p.x, -GL - 3, GL + 3); p.z = clamp(p.z, -FW_ - 3, FW_ + 3); }
function separate(M){
  const L = M.P;
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++){ const a = L[i], b = L[j], dx = b.x - a.x, dz = b.z - a.z, d = vlen(dx, dz);
    if (d < .78 && d > 1e-4){ const push = (.78 - d) / 2, nx = dx / d, nz = dz / d; a.x -= nx * push; a.z -= nz * push; b.x += nx * push; b.z += nz * push;
      if (a.team !== b.team){ const rv = Math.abs((a.vx - b.vx) * nx + (a.vz - b.vz) * nz); if (rv > 7.5){ const loser = a.sp < b.sp ? a : b; if (loser.stun <= 0 && !loser.gk){ loser.stun = .45; } } } } }
}

/* ---------- bot yapay zekâsı ---------- */
function botThink(M, p, dt){
  const B = M.B, D = DIFF_BOT[M.def.diff != null ? M.def.diff : (SAVE.diff != null ? SAVE.diff : 1)], d = attDir(p.team), inp = p.inp;
  p.think -= dt; p.decT -= dt; inp.sp = 0;
  if (M.state === 'goal' || M.state === 'end'){ inp.mx = inp.mz = 0; return; }
  if (p.gk) return gkThink(M, p, dt, D);
  /* kovalayan: takımın topa en yakını (insan oyuncu yakınsa o gider) */
  const mates = M.P.filter(q => q.team === p.team && !q.gk), tb = q => vlen(B.x - q.x, B.z - q.z) / 7 + (q.human ? -.35 : 0);
  let chaser = mates[0]; for (const q of mates) if (tb(q) < tb(chaser)) chaser = q;
  if (B.pass && B.pass.team === p.team && B.pass.to >= 0 && M.t - B.pass.t < 3.5 && !B.holder){ const rc = M.P[B.pass.to]; if (rc && rc.team === p.team && !rc.gk && (!rc.human || (rc.owner && !M.liveOwners.has(rc.owner)) || rc === p)) chaser = rc; }
  if (M.restartTeam >= 0 && M.restartTeam !== p.team && p === chaser){ chaser = null; }
  const f = fwd(p.yaw), fx = p.x + f[0] * .32, fz = p.z + f[1] * .32, have = vlen(B.x - fx, B.z - fz) < .95 && B.y < .6 && !B.holder;
  if (p === chaser || B.holder === p){
    if (B.holder && B.holder.team !== p.team) return supportMove(M, p, dt, D);
    if (have && p.decT <= 0){
      const gx = d * GL, dg = vlen(gx - p.x, p.z), opp = M.P.filter(q => q.team !== p.team);
      const near = opp.filter(q => vlen(q.x - p.x, q.z - p.z) < 3.2 && (q.x - p.x) * d > -1).length;
      if ((dg < 25 && Math.abs(p.z) < 24 && Math.random() < .5 + (25 - dg) / 30) || (dg < 32 && Math.abs(p.z) < 18 && Math.random() < .12)){ const az = (Math.random() < .5 ? -1 : 1) * rand(.6, GW - .5), yaw = yawTo(gx - B.x, az - B.z);
        p.kickReq = { kind:'shot', power:clamp(.45 + dg / 34, .45, 1) * rand(.88, 1.04), yaw, pitch:rand(-.02, .1) + (dg > 18 ? .05 : 0), curl:rand(-.3, .3), t:M.t }; p.decT = .6; return; }
      if (near && Math.random() < .55){ const tgt = mates.filter(q => q !== p && (q.x - p.x) * d > -6 && laneOpen(M, p, q)).sort((a, b) => openness(M, b, p.team) - openness(M, a, p.team))[0];
        if (tgt){ const lead = .35, tx = tgt.x + tgt.vx * lead, tz = tgt.z + tgt.vz * lead, dd = vlen(tx - B.x, tz - B.z);
          p.kickReq = { kind:'pass', power:clamp((dd * .62 + 2 - 5) / 17, .12, 1), yaw:yawTo(tx - B.x, tz - B.z), pitch:dd > 22 ? .25 : 0, curl:0, to:M.P.indexOf(tgt), t:M.t }; p.decT = .5; return; } }
      /* sıkışma: rakip dibindeyse topu ileri / ortaya şişir */
      const tight = opp.filter(q => !q.gk && vlen(q.x - p.x, q.z - p.z) < 1.5).length;
      if (tight && (Math.abs(B.z) > 26 || Math.random() < .35)){ const tx = clamp(B.x + d * rand(14, 24), -GL + 8, GL - 8), tz = rand(-12, 12);
        p.kickReq = { kind:'pass', power:rand(.45, .7), yaw:yawTo(tx - B.x, tz - B.z), pitch:rand(.05, .3), curl:0, t:M.t }; p.decT = .6; return; }
      p.decT = .25;
    }
    /* çizgi kenarında topa dibinden sahip olmasa da çek */
    if (!have && p.decT <= 0 && Math.abs(B.z) > 29 && vlen(B.x - p.x, B.z - p.z) < 1.0 && B.y < .6 && !B.holder){ const tx = clamp(B.x + d * rand(8, 18), -GL + 8, GL - 8);
      p.kickReq = { kind:'pass', power:rand(.4, .6), yaw:yawTo(tx - B.x, rand(-10, 10) - B.z), pitch:rand(.05, .25), curl:0, t:M.t }; p.decT = .6; p.yaw = yawTo(B.x - p.x, B.z - p.z); return; }
    /* top sürme / topa gitme */
    if (have || vlen(B.x - p.x, B.z - p.z) < 1.6){
      const gx = d * GL; let dir = [gx - B.x, -B.z * .7 - (Math.abs(B.z) > 26 ? Math.sign(B.z) * 40 : 0)]; const dl = vlen(dir[0], dir[1]) || 1; dir = [dir[0] / dl, dir[1] / dl];
      const thr = M.P.filter(q => q.team !== p.team && vlen(q.x - p.x, q.z - p.z) < 4)[0]; if (thr){ const s = Math.sign((thr.z - p.z) || 1); dir = [dir[0], dir[1] - s * .6]; const l2 = vlen(dir[0], dir[1]); dir = [dir[0] / l2, dir[1] / l2]; }
      const qx = B.x - dir[0] * .45, qz = B.z - dir[1] * .45, toQ = vlen(qx - p.x, qz - p.z), behind = ((B.x - p.x) * dir[0] + (B.z - p.z) * dir[1]) > .05;
      if (toQ > .5 && !behind){ inp.mx = (qx - p.x) / toQ; inp.mz = (qz - p.z) / toQ; }
      else { inp.mx = dir[0]; inp.mz = dir[1]; inp.sp = !thr && vlen(gx - p.x, p.z) > 20 ? 1 : 0; }
    } else {
      const t = Math.min(1.2, vlen(B.x - p.x, B.z - p.z) / 7.5), tx = B.x + B.vx * t, tz = B.z + B.vz * t, dl = vlen(tx - p.x, tz - p.z) || 1;
      inp.mx = (tx - p.x) / dl; inp.mz = (tz - p.z) / dl; inp.sp = dl > 6 ? 1 : 0;
      const car = B.last && B.last.team !== p.team && M.t - B.lastT < .5 ? B.last : null;
      if (car && vlen(car.x - p.x, car.z - p.z) < 1.7 && p.slideCd <= 0 && Math.random() < D.tackle * dt * 2.2){ p.slideT = .55; p.slideCd = 2.5; p.slideDir = yawTo(B.x - p.x, B.z - p.z); }
      else if (car && car.drib && vlen(B.x - p.x, B.z - p.z) < 1.4 && !(p.tkCd > M.t) && Math.random() < D.tackle * dt * 4){ p.tkCd = M.t + 1.1; p.yaw = yawTo(B.x - p.x, B.z - p.z); standTackle(M, p); }
    }
    return;
  }
  supportMove(M, p, dt, D);
}
function laneOpen(M, p, q){ const ax = q.x - p.x, az = q.z - p.z, L2 = ax * ax + az * az || 1; for (const o of M.P){ if (o.team === p.team) continue; const t = clamp(((o.x - p.x) * ax + (o.z - p.z) * az) / L2, 0, 1); if (t > .05 && vlen(p.x + ax * t - o.x, p.z + az * t - o.z) < 1.5 + t * 1.2) return false; } return true; }
function openness(M, q, team){ let m = 99; for (const o of M.P) if (o.team !== team) m = Math.min(m, vlen(o.x - q.x, o.z - q.z)); return m; }
function supportMove(M, p, dt, D){
  const B = M.B, d = attDir(p.team), h = homeSpot(M, p), inp = p.inp;
  const attacking = B.last && B.last.team === p.team;
  let tx = h.x + B.x * .5 + (attacking ? d * 8 : -d * 3), tz = h.z * .85 + B.z * .35;
  if (p.role === 'FW' && attacking) tx = clamp(B.x + d * 14, -GL + 6, GL - 6);
  if (p.role === 'DF') tx = d > 0 ? Math.min(tx, B.x - 6) : Math.max(tx, B.x + 6);
  tx = clamp(tx, -GL + 3, GL - 3); tz = clamp(tz, -FW_ + 3, FW_ - 3);
  if (p.think <= 0){ p.think = D.react + rand(0, .3); p.botRx = tx; p.botRz = tz; }
  const dx = p.botRx - p.x, dz = p.botRz - p.z, dl = vlen(dx, dz);
  if (dl < 1.2){ inp.mx = inp.mz = 0; p.yaw = angLerp(p.yaw, yawTo(B.x - p.x, B.z - p.z), .1); } else { const k = Math.min(1, dl / 4); inp.mx = dx / dl * k; inp.mz = dz / dl * k; inp.sp = dl > 14 ? 1 : 0; }
}
function gkThink(M, p, dt, D){
  const B = M.B, d = attDir(p.team), gx = -d * GL, inp = p.inp;
  if (B.holder === p){ inp.mx = inp.mz = 0; p.hold -= dt; if (p.hold <= 0){ const tgt = M.P.filter(q => q.team === p.team && !q.gk).sort((a, b) => openness(M, b, p.team) - openness(M, a, p.team))[0];
      if (tgt && Math.random() < .55){ const dd = vlen(tgt.x - p.x, tgt.z - p.z); p.kickReq = { kind:'pass', power:clamp((dd * .6 - 3) / 17, .2, 1), yaw:yawTo(tgt.x - p.x, tgt.z - p.z), pitch:dd > 20 ? .3 : .05, curl:0, t:M.t }; }
      else p.kickReq = { kind:'shot', power:rand(.7, .95), yaw:yawTo(d * GL * .3 - p.x, rand(-15, 15) - p.z), pitch:.42, curl:0, t:M.t }; doKick(M, p, p.kickReq); }
    return; }
  if (p.dive) return;
  /* şut geliyor mu: kale çizgisine varış noktası */
  const toward = -d * B.vx > 3, tLine = toward ? (gx - B.x) / (B.vx || -1e-6) : 99;
  if (toward && tLine > 0 && tLine < 1.3 && Math.abs(B.x - gx) < 30){
    const zc = B.z + B.vz * tLine, yc = Math.max(BR, B.y + B.vy * tLine - 4.9 * tLine * tLine);
    if (Math.abs(zc) < GW + .8 && yc < GH + .5){ if (!p.react){ p.react = { t:0, zc:zc + rand(-1, 1) * (1 - D.gk) * 1.6, yc }; } p.react.t += dt;
      if (p.react.t > D.react * .9){ const dz = p.react.zc - p.z;
        if (Math.abs(dz) > .8 && tLine < .85){ p.dive = { t:0, dur:.6, dz:Math.sign(dz) * Math.min(1, Math.abs(dz) / 3.3), dx:d * .3, h:clamp(p.react.yc - .6, 0, 1.1) }; p.react = null; return; }
        inp.mx = 0; inp.mz = clamp(dz, -1, 1) * .6; return; } } }
  else p.react = null;
  /* çıkış: ceza sahasında boş top */
  const inBox = Math.abs(B.x) > PEN_X && Math.sign(B.x) === -d && Math.abs(B.z) < PEN_Z, myT = vlen(B.x - p.x, B.z - p.z) / 6.5;
  const oppT = Math.min(...M.P.filter(q => q.team !== p.team).map(q => vlen(B.x - q.x, B.z - q.z) / 7));
  if (inBox && myT < oppT * .85 && B.y < 1.5){ const dl = vlen(B.x - p.x, B.z - p.z) || 1; inp.mx = (B.x - p.x) / dl; inp.mz = (B.z - p.z) / dl; inp.sp = 1; return; }
  /* çizgide konumlan: top ile kale ortası arasında */
  const ang = Math.atan2(B.z, Math.max(.01, (B.x - gx) * d)), r = 1.1 + Math.min(2.2, Math.abs(B.x - gx) / 22);
  const tx = gx + d * r * Math.cos(ang), tz = clamp(Math.sin(ang) * r * 1.6, -GW + .4, GW - .4), dx = tx - p.x, dz = tz - p.z, dl = vlen(dx, dz);
  if (dl > .25){ inp.mx = dx / Math.max(dl, 1); inp.mz = dz / Math.max(dl, 1); } else { inp.mx = inp.mz = 0; }
  p.yaw = angLerp(p.yaw, yawTo(B.x - p.x, B.z - p.z), .12);
}

/* ---------- maç adımı (ev sahibi / çevrimdışı) ---------- */
function matchStep(M, dt){
  M.t += dt; for (const q of M.texts) q.t += dt; M.texts = M.texts.filter(q => q.t < 2.2);
  for (const c of M.chat) c.t += dt; M.chat = M.chat.filter(c => c.t < 9);
  if (M.goalBanner){ M.goalBanner.t += dt; if (M.goalBanner.t > 3.4) M.goalBanner = null; }
  if (M.state === 'intro'){ M.stT -= dt; if (M.stT <= 0){ M.state = 'kick'; M.stT = .8; evt(M, { k:'whistle', s:'BAŞLA!' }); } }
  else if (M.state === 'kick'){ if (M.B.last || vlen(M.B.x, M.B.z) > .6){ M.state = 'play'; } }
  else if (M.state === 'goal'){ M.stT -= dt; if (M.stT <= 0){ M.cheer = false; placeKick(M, 1 - M.scoredBy); M.state = 'kick'; evt(M, { k:'whistle' }); } }
  if ((M.state === 'play' || M.state === 'kick') && !M.train){ M.clock -= dt; if (M.clock <= 0){ M.clock = 0; M.state = 'end'; M.endT = 0; evt(M, { k:'end' }); } }
  if (M.state === 'end'){ M.endT += dt; }
  if (M.restartT > 0){ M.restartT -= dt; if (M.restartT <= 0) M.restartTeam = -1; }
  /* top sahibi takımın topla oynama süresi */
  if (M.B.last && M.state === 'play') M.poss[M.B.last.team] += dt;
  for (const p of M.P){ if (!p.human || (p.owner && !M.liveOwners.has(p.owner))) botThink(M, p, dt); }
  for (const p of M.P) playerStep(M, p, dt);
  separate(M);
  if (M.state !== 'intro') ballStep(M, dt);
  if (M.train) trainStep(M, dt);
}
/* antrenman: sınırsız süre, top kaçınca önüne gelir, rakip kalede bot kaleci */
function trainStep(M, dt){
  const B = M.B, me = M.me; if (!me) return;
  if (M.state === 'goal' && M.stT < 2.4){ M.state = 'play'; M.cheer = false; resetTrainBall(M); }
  if (M.restartTeam >= 0){ M.restartTeam = -1; resetTrainBall(M); }
  if (Math.abs(B.x) > GL + 4 || Math.abs(B.z) > FW_ + 2) resetTrainBall(M);
  if (M.state === 'kick') M.state = 'play';
}
function resetTrainBall(M){ const me = M.me, B = M.B; Object.assign(B, { x:clamp(me.x + 2, -GL + 5, GL - 8), z:clamp(me.z, -20, 20), y:BR, vx:0, vy:0, vz:0, spin:0, inNet:0, holder:null, shot:null }); }
