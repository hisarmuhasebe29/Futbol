'use strict';
/* =========================================================
   PROFESYONEL ÇEVRİM İÇİ FUTBOL   ·   pcf_play.js — maç ekranı
   Kendi futbolcunu yönetme (joystik + tuşlar + ekranı kaydırarak nişan), kamera (3. şahıs / 1. şahıs / yayın),
   çizim (stat, oyuncular, top), ekran üstü bilgiler, hızlı sohbet, çevrim içi eşitleme.
   ========================================================= */
/* ---------- ekranı kaydırarak kamera / nişan ---------- */
const CAMDRAG = { id:null, x:0, y:0, dx:0, dy:0, on:false };
cv.addEventListener('pointerdown', e => { if (!CAMDRAG.on) return; const p = evXY(e); if (p.x < W * .38 || p.y < 60) return; CAMDRAG.id = e.pointerId; CAMDRAG.x = p.x; CAMDRAG.y = p.y; });
cv.addEventListener('pointermove', e => { if (e.pointerId !== CAMDRAG.id) return; const p = evXY(e); CAMDRAG.dx += p.x - CAMDRAG.x; CAMDRAG.dy += p.y - CAMDRAG.y; CAMDRAG.x = p.x; CAMDRAG.y = p.y; });
const camUp = e => { if (e.pointerId === CAMDRAG.id) CAMDRAG.id = null; };
cv.addEventListener('pointerup', camUp); cv.addEventListener('pointercancel', camUp);
/* fare ile (bilgisayarda): sağ tık sürükle → kamera */
addEventListener('keydown', e => { if (e.code === 'KeyC' && cur && cur.kind === 'match') cur.toggleCam(); if (e.code === 'KeyT' && cur && cur.kind === 'match') cur.wheel = !cur.wheel; if (e.code === 'KeyJ') CAMDRAG.dx -= 40; if (e.code === 'KeyL') CAMDRAG.dx += 40; if (e.code === 'KeyI') CAMDRAG.dy -= 25; if (e.code === 'KeyK') CAMDRAG.dy += 25; });

const PCF_ATT = { shoot:'<b>⚽</b><i>ŞUT</i>', pass:'<b>➡️</b><i>PAS</i>', thru:'<b>⤴️</b><i>ARA PAS</i>', lob:'<b>🌙</b><i>ORTA</i>', dash:'<b>💨</b><i>SPRİNT · ÇALIM</i>' };
const PCF_DEF = { shoot:'<b>🦶</b><i>MÜDAHALE</i>', pass:'<b>🔥</b><i>BASKI</i>', thru:'<b>⬆</b><i>KAFA</i>', lob:'<b>🛝</b><i>KAYARAK</i>', dash:'<b>💨</b><i>SPRİNT</i>' };
const PCF_CAMN = { '3p':'3. ŞAHIS', '1p':'1. ŞAHIS', tv:'YAYIN (YANDAN)', tepe:'TEPEDEN', kale:'KALE ARKASI' };
const BTN_CAM = { x:W - 150, y:10, w:44, h:38 }, BTN_CHAT = { x:W - 100, y:10, w:44, h:38 }, BTN_PAUSE = { x:W - 50, y:10, w:40, h:38 };
const fmtClock = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

function MatchScreen(def){
  const M = newMatch(def), S = { kind:'match', M, net:def.net || 'off', wheel:false, pause:false, prevK:{}, evQ:[], evSeq:0, lastEv:0, seenEv:new Set(), snapAge:0, gone:false };
  const me = M.me;
  showControls(me ? (me.gk ? 'pcfgk' : 'pcf') : null);
  if (me && me.gk){ setBtnHTML('shoot', '<b>⚽</b><i>ŞUT</i>'); setBtnHTML('pass', '<b>➡️</b><i>PAS</i>'); setBtnHTML('jump', '<b>🧤</b><i>UÇ / ZIPLA</i>'); setBtnHTML('tackle', '<b>🦶</b><i>KAY</i>'); setBtnHTML('dash', '<b>💨</b><i>SPRİNT</i>'); }
  else if (me){ S.att = true; for (const [k, h] of Object.entries(PCF_ATT)) setBtnHTML(k, h); }
  CAMDRAG.on = true; CAMDRAG.dx = CAMDRAG.dy = 0;
  try { stopMusic(); crowdAmb(true, .14); } catch(e){}
  S.toggleCam = () => { const L = ['3p', '1p', 'tv', 'tepe', 'kale']; M.cam.mode = L[(L.indexOf(M.cam.mode) + 1) % L.length]; if (!me && (M.cam.mode === '3p' || M.cam.mode === '1p' || M.cam.mode === 'kale')) M.cam.mode = 'tv'; SAVE.cam1p = M.cam.mode === '1p'; persist(); SFX.click(); M.texts = M.texts.filter(q => !q.cam); M.texts.push({ s:'KAMERA: ' + PCF_CAMN[M.cam.mode], t:0, col:'#ffffff', cam:1 }); };
  /* ---- yerel girdi ---- */
  function localInput(dt){
    const c = M.cam, sens = SAVE.sens || 1;
    if (CAMDRAG.dx || CAMDRAG.dy){ c.yaw -= CAMDRAG.dx * .0062 * sens; c.pitch = clamp(c.pitch + CAMDRAG.dy * .0042 * sens, -.3, .62); c.dragT = 0; CAMDRAG.dx = CAMDRAG.dy = 0; } else c.dragT += dt;
    if (!me) return null;
    const ix = Math.abs(JOY.x) > .1 ? JOY.x : (keys.right ? 1 : 0) - (keys.left ? 1 : 0), iy = Math.abs(JOY.y) > .1 ? -JOY.y : (keys.up ? 1 : 0) - (keys.down ? 1 : 0);
    const side = c.mode === 'tv' || c.mode === 'tepe', mapYaw = side ? Math.PI / 2 : c.mode === 'kale' ? (attDir(me.team) > 0 ? 0 : Math.PI) : c.yaw, free = !(c.mode === '3p' || c.mode === '1p');
    const f = fwd(mapYaw), r = [Math.sin(mapYaw), Math.cos(mapYaw)];
    let mx = f[0] * iy + r[0] * ix, mz = f[1] * iy + r[1] * ix; const ml = vlen(mx, mz); if (ml > 1){ mx /= ml; mz /= ml; }
    if (S.wheel || M.state === 'goal' || M.state === 'end' || M.state === 'intro'){ mx = mz = 0; }
    /* kamera kendiliğinden koşu yönüne döner (sen kaydırmıyorsan) */
    if (!free && c.dragT > 1.1 && me.sp > 2.5 && !me.charge && iy > .3) c.yaw = angLerp(c.yaw, yawTo(me.vx, me.vz), Math.min(1, dt * .9));
    const ev = [], B = M.B, bd = vlen(B.x - me.x, B.z - me.z), d0 = attDir(me.team);
    /* saldırı mı savunma mı: top bizdeyse ya da dibimdeyse saldırı tuşları */
    const oppBall = B.last && B.last.team !== me.team && M.t - B.lastT < 1.2 && vlen(B.x - B.last.x, B.z - B.last.z) < 2.5;
    const att = me.gk || (!oppBall && (bd < 2.2 || (B.last && B.last.team === me.team && M.t - B.lastT < 4)));
    if (!me.gk && att !== S.att){ S.att = att; for (const [k, h] of Object.entries(att ? PCF_ATT : PCF_DEF)) setBtnHTML(k, h); }
    const airNear = bd < 2.6 && B.y > 1.0 && !B.holder;
    if (!me.gk && !att){
      if (took('shoot')) ev.push({ k:'tackle' });
      if (took('lob')) ev.push({ k:'slide', yaw:vlen(mx, mz) > .3 ? yawTo(mx, mz) : yawTo(B.x - me.x, B.z - me.z) });
      if (took('thru')) ev.push({ k:'jump' });
      if (keys.pass && !S.wheel && M.state === 'play'){ const tx = B.x + B.vx * .25 - me.x, tz = B.z + B.vz * .25 - me.z, l = vlen(tx, tz) || 1; mx = tx / l; mz = tz / l; }   /* BASKI: topa koş */
      S.prevK.shoot = S.prevK.pass = 0; me.chKind = 0; me.charge = 0;
    } else if (!me.gk && airNear && (took('shoot') || took('pass') || took('thru'))) ev.push({ k:'jump' });
    else if (!me.gk){
      /* ARA PAS: önündeki boşluğa, koşan arkadaşın önüne */
      if (took('thru')){ const dirY = vlen(mx, mz) > .3 ? yawTo(mx, mz) : free ? me.yaw : c.yaw;
        const q = M.P.filter(q => q.team === me.team && q !== me && !q.gk).map(q => ({ q, a:Math.abs(Math.atan2(Math.sin(yawTo(q.x - me.x, q.z - me.z) - dirY), Math.cos(yawTo(q.x - me.x, q.z - me.z) - dirY))), d:vlen(q.x - me.x, q.z - me.z) })).filter(o => o.a < .8 && o.d < 45).sort((a, b) => (a.a * 8 + a.d * .05) - (b.a * 8 + b.d * .05))[0];
        let tx, tz; if (q){ tx = clamp(q.q.x + d0 * 7 + q.q.vx * .6, -GL + 3, GL - 3); tz = clamp(q.q.z + q.q.vz * .6, -FW_ + 3, FW_ - 3); } else { const f2 = fwd(dirY); tx = me.x + f2[0] * 16; tz = me.z + f2[1] * 16; }
        const dd = vlen(tx - me.x, tz - me.z); ev.push({ k:'kick', kind:'pass', to:q ? M.P.indexOf(q.q) : -1, power:clamp((dd * .62 + 2 - 5) / 17, .15, 1), yaw:yawTo(tx - me.x, tz - me.z), pitch:0, curl:0 }); }
      /* ORTA: havadan, ceza sahasındaki ya da önündeki arkadaşa */
      if (took('lob')){ const dirY = vlen(mx, mz) > .3 ? yawTo(mx, mz) : free ? me.yaw : c.yaw;
        const inBox = d0 * me.x > GL - 32 && Math.abs(me.z) > 9;
        let q = M.P.filter(q => q.team === me.team && q !== me && !q.gk).map(q => ({ q, a:Math.abs(Math.atan2(Math.sin(yawTo(q.x - me.x, q.z - me.z) - dirY), Math.cos(yawTo(q.x - me.x, q.z - me.z) - dirY))), d:vlen(q.x - me.x, q.z - me.z), box:d0 * q.x > GL - 18 && Math.abs(q.z) < 12 })).filter(o => (inBox ? o.box : o.a < .7) && o.d > 6 && o.d < 55).sort((a, b) => a.a - b.a)[0];
        let tx, tz; if (q){ tx = q.q.x + q.q.vx * .6 + d0 * 1.2; tz = q.q.z + q.q.vz * .6; } else if (inBox){ tx = d0 * (GL - 9); tz = -Math.sign(me.z) * 2; } else { const f2 = fwd(dirY); tx = me.x + f2[0] * 24; tz = me.z + f2[1] * 24; }
        const dd = vlen(tx - me.x, tz - me.z); ev.push({ k:'kick', kind:'lob', to:q ? M.P.indexOf(q.q) : -1, power:.6, dist:dd, yaw:yawTo(tx - me.x, tz - me.z), pitch:.5, curl:clamp(ix, -1, 1) * .5 }); }
    }
    /* SPRİNT: basılı tut koş · tek dokunuş ÇALIM (kısa hız patlaması) */
    if (!me.gk && took('dash')) ev.push({ k:'burst' });
    /* şut / pas: basılı tut → güç; bırak → vur */
    for (const [k, kind, rate] of (!me.gk && !att) || (airNear && !me.gk) ? [] : [['shoot', 1, .95], ['pass', 2, .7]]){
      const on = !!keys[k], was = !!S.prevK[k]; S.prevK[k] = on;
      if (on && !was && !me.chKind){ me.chKind = kind; me.charge = .001; }
      if (on && me.chKind === kind) me.charge = Math.min(1, me.charge + dt / rate);
      if (!on && was && me.chKind === kind){
        let yaw = c.yaw, pw = me.charge, pitch = free ? .05 + (kind === 1 ? Math.max(0, iy) * .25 : 0) : c.pitch;
        if (free){ yaw = vlen(mx, mz) > .3 ? yawTo(mx, mz) : me.yaw; if (kind === 1 && Math.abs(d0 * GL - me.x) < 34 && !(vlen(mx, mz) > .3)) yaw = yawTo(d0 * GL - me.x, -me.z * .3); }
        let tm = null; if (kind === 2){ tm = M.P.filter(q => q.team === me.team && q !== me).map(q => ({ q, a:Math.abs(Math.atan2(Math.sin(yawTo(q.x - me.x, q.z - me.z) - yaw), Math.cos(yawTo(q.x - me.x, q.z - me.z) - yaw))), d:vlen(q.x - me.x, q.z - me.z) })).filter(o => o.a < .45 && o.d < 42).sort((a, b) => a.a - b.a)[0];
          if (tm){ const tx = tm.q.x + tm.q.vx * .3, tz = tm.q.z + tm.q.vz * .3; yaw = yawTo(tx - me.x, tz - me.z); pw = Math.max(pw, clamp((vlen(tx - me.x, tz - me.z) * .62 + 2 - 5) / 17, .1, 1) * .97); } }
        ev.push({ k:'kick', kind:kind === 1 ? 'shot' : 'pass', to:kind === 2 && tm ? M.P.indexOf(tm.q) : -1, power:pw, yaw, pitch:kind === 2 ? Math.max(0, pitch - .05) * .8 : pitch, curl:clamp(ix, -1, 1) * pw });
        me.chKind = 0; me.charge = 0; }
    }
    if (took('jump')){ if (me.gk && Math.abs(ix) > .35){ const dz = clamp(mz * 1.3, -1, 1); ev.push({ k:'dive', dz:Math.abs(dz) > .2 ? dz : Math.sign(mz || ix), dx:mx * .4 }); } else ev.push({ k:'jump' }); }
    if (me.gk && took('tackle')) ev.push({ k:'slide', yaw:vlen(mx, mz) > .3 ? yawTo(mx, mz) : me.yaw });
    return { mx, mz, sp:keys.dash ? 1 : 0, ay:free ? null : c.yaw, ap:c.pitch, ev };
  }
  S.sendChat = s => { S.wheel = false; if (S.net === 'client') S.evQ.push({ id:++S.evSeq, k:'chat', s }); else if (me) evt(M, { k:'chat', p:me.id, s }); };
  S.update = dt => {
    if (S.gone) return;
    const t0 = tap;
    if (tap && inB(BTN_CAM, tap)){ S.toggleCam(); tap = null; }
    if (tap && inB(BTN_CHAT, tap) && me){ S.wheel = !S.wheel; SFX.click(); tap = null; }
    if (tap && inB(BTN_PAUSE, tap)){ S.pause = !S.pause; SFX.click(); tap = null; }
    if (S.pause){ if (tap){ if (inB(PAUSE_RES, tap)){ S.pause = false; SFX.click(); } else if (inB(PAUSE_QUIT, tap)){ leaveMatch(S); } } if (S.net === 'off') return; }
    if (S.wheel && tap){ const k = wheelHit(tap); if (k >= 0) S.sendChat(QCHAT[k]); else if (k === -2) S.wheel = false; tap = null; }
    const I = localInput(dt);
    if (S.net === 'client'){ clientUpdate(S, dt, I); return; }
    if (me && I) applyInput(M, me, I);
    if (S.net === 'host') hostNet(S, dt);
    matchStep(M, dt);
    if (M.state === 'end' && M.endT > 2.8 && !S.done){ S.done = true; if (S.net === 'host') hostSendResult(S); toResults(S); }
  };
  S.draw = c => drawMatch(c, S);
  return S;
}
/* girdiyi oyuncuya uygula (ev sahibi / çevrimdışı) */
function applyInput(M, p, I){
  if (!I) return; p.inp.mx = I.mx; p.inp.mz = I.mz; p.inp.sp = I.sp; p.aimYaw = I.ay; p.aimPitch = I.ap;
  if (I.ch != null){ p.chKind = I.ch; p.charge = I.cg || 0; }
  for (const e of I.ev || []){
    if (e.k === 'kick') p.kickReq = { kind:e.kind, power:e.power, yaw:e.yaw, pitch:e.pitch, curl:e.curl, to:e.to, dist:e.dist, t:M.t };
    else if (e.k === 'burst'){ if (!(p.burstCd > 0) && p.stun <= 0){ p.burstT = .35; p.burstCd = 2.4; SFX.dash && SFX.dash(); } }
    else if (e.k === 'tackle'){ const B = M.B, c = B.last; p.kick = .3;   /* ayakta müdahale */
      if (c && c.team !== p.team && !c.gk && !B.holder && p.stun <= 0 && vlen(B.x - p.x, B.z - p.z) < 1.7 && B.y < .7 && M.t - B.lastT < 1.2){
        if (Math.random() < (c.burstT > 0 ? .28 : .6)){ const f = fwd(p.yaw); B.vx = f[0] * 3.2 + p.vx * .4; B.vz = f[1] * 3.2 + p.vz * .4; touch(M, p); p.touchCd = .25; c.stun = .45; evt(M, { k:'tackle', x:p.x, z:p.z }); SFX.tackleHit && SFX.tackleHit(); }
        else { p.stun = .3; SFX.whiff && SFX.whiff(); } }
      else SFX.whiff && SFX.whiff(); }
    else if (e.k === 'jump'){ if (p.y <= 0 && p.slideT <= 0 && p.stun <= 0){ p.vy = 4.3; p.y = .01; p.jumpT = .5; SFX.jump && SFX.jump(); } }
    else if (e.k === 'dive'){ if (p.gk && !p.dive && p.y <= 0 && M.B.holder !== p){ p.dive = { t:0, dur:.55, dz:clamp(e.dz, -1, 1), dx:e.dx || 0, h:.5 }; SFX.dive(); } }
    else if (e.k === 'slide'){ if (p.slideCd <= 0 && p.stun <= 0 && !p.gk && M.B.holder !== p){ p.slideT = .55; p.slideCd = 2.2; p.slideDir = e.yaw; SFX.slide && SFX.slide(); } }
    else if (e.k === 'chat'){ evt(M, { k:'chat', p:p.id, s:e.s }); }
  }
}
const PAUSE_RES = { x:340, y:200, w:280, h:56 }, PAUSE_QUIT = { x:340, y:272, w:280, h:56 };
function leaveMatch(S){ S.gone = true; CAMDRAG.on = false; try { crowdAmb(false); } catch(e){} if (S.net !== 'off'){ onlineLeave(); } showControls(null); cur = S.M.trainBack ? SkillMenu() : Menu(); }

/* ---------- çevrim içi: ev sahibi ---------- */
function hostNet(S, dt){
  const M = S.M, now = performance.now();
  for (const id in M.inputs){ const p = M.P.find(q => q.owner === id); const I = M.inputs[id]; if (!p || !I) continue;
    const evs = (I.ev || []).filter(e => e.id > (M.lastIn[id] || 0)); if (evs.length) M.lastIn[id] = Math.max(...evs.map(e => e.id));
    applyInput(M, p, Object.assign({}, I, { ev:evs })); I.ev = []; }
  for (const p of M.P) if (p.owner && p !== M.me){ const seen = NET.lastFrom[p.owner]; if (seen && now - seen > 9000) M.liveOwners.delete(p.owner); else if (seen) M.liveOwners.add(p.owner); }
  S.snapAge += dt; if (S.snapAge < 1 / 15) return; S.snapAge = 0;
  const r2 = v => Math.round(v * 100) / 100, B = M.B;
  const ev = M.events.filter(e => e.id > S.lastEv); if (ev.length) S.lastEv = ev[ev.length - 1].id;
  netSend({ t:'sn', k:++M.tick, cl:r2(M.clock), sc:M.score, st:M.state, sT:r2(M.stT), ps:[Math.round(M.poss[0]), Math.round(M.poss[1])],
    b:[r2(B.x), r2(B.y), r2(B.z), r2(B.vx), r2(B.vy), r2(B.vz), B.holder ? B.holder.i : -1],
    P:M.P.map(p => [r2(p.x), r2(p.z), r2(p.y), r2(p.yaw), r2(p.vx), r2(p.vz), r2(p.kick), r2(p.slideT), r2(p.stun), p.dive ? r2(p.dive.t) : -1, p.dive ? r2(p.dive.dz) : 0, r2(p.roll || 0), r2(p.yh || 0), p.chKind || 0, r2(p.charge || 0), M.liveOwners.has(p.owner) ? 1 : 0, r2(p.sta)]),
    ev:ev.map(e => Object.assign({}, e)) });
}
function hostSendResult(S){ const M = S.M; netSend({ t:'res', sc:M.score, ps:M.poss, st:M.P.map(p => p.st), log:M.goalsLog }, { rel:true }); }
/* ---------- çevrim içi: misafir ---------- */
function clientUpdate(S, dt, I){
  const M = S.M, me = M.me;
  M.t += dt; for (const q of M.texts) q.t += dt; M.texts = M.texts.filter(q => q.t < 2.2); for (const c of M.chat) c.t += dt; M.chat = M.chat.filter(c => c.t < 9);
  if (M.goalBanner){ M.goalBanner.t += dt; if (M.goalBanner.t > 3.4) M.goalBanner = null; }
  for (const p of M.P){ p.animT += dt; if (p.bubble){ p.bubble.t += dt; if (p.bubble.t > 3) p.bubble = null; } }
  /* tuşları gönder (20/sn) */
  S.sendT = (S.sendT || 0) + dt;
  if (I){ for (const e of I.ev){ e.id = ++S.evSeq; S.evQ.push(e); }
    if (me){ me.inp.mx = I.mx; me.inp.mz = I.mz; me.inp.sp = I.sp; me.aimYaw = I.ay; me.aimPitch = I.ap; }
    if (S.sendT > .05){ S.sendT = 0; S.evQ = S.evQ.filter(e => e.id > (S.ackEv || 0) - 0 && performance.now() - (e.at || (e.at = performance.now())) < 1500);
      netSend({ t:'in', to:S.hostId, mx:Math.round(I.mx * 100) / 100, mz:Math.round(I.mz * 100) / 100, sp:I.sp, ay:I.ay == null ? null : Math.round(I.ay * 1000) / 1000, ap:Math.round(I.ap * 1000) / 1000, ch:me ? me.chKind || 0 : 0, cg:me ? Math.round((me.charge || 0) * 100) / 100 : 0, ev:S.evQ }); } }
  /* ağdan gelen görüntüye yumuşak yaklaş + kendi oyuncunu önceden yürüt */
  const k = Math.min(1, dt * 9), B = M.B;
  for (const p of M.P){ if (p.nx == null) continue; p.nx += p.vx * dt; p.nz += p.vz * dt;
    if (p === me && me.stun <= 0 && me.slideT <= 0 && !me.dive){ const max = (me.inp.sp ? SPD_SPR : SPD_RUN) * (me.charge > 0 ? .8 : 1), tx = me.inp.mx * max, tz = me.inp.mz * max, a = 20 * dt;
      const pvx = me.pvx || 0, pvz = me.pvz || 0, dvx = tx - pvx, dvz = tz - pvz, dl = vlen(dvx, dvz); me.pvx = dl > a ? pvx + dvx / dl * a : tx; me.pvz = dl > a ? pvz + dvz / dl * a : tz;
      me.x += me.pvx * dt; me.z += me.pvz * dt; me.x = lerp(me.x, p.nx, Math.min(1, dt * 2.6)); me.z = lerp(me.z, p.nz, Math.min(1, dt * 2.6)); me.sp = vlen(me.pvx, me.pvz);
      if (me.chKind && me.aimYaw != null) me.yaw = angLerp(me.yaw, me.aimYaw, Math.min(1, dt * 14)); else if (me.sp > .6) me.yaw = angLerp(me.yaw, yawTo(me.pvx, me.pvz), Math.min(1, dt * 11)); }
    else { p.x = lerp(p.x, p.nx, k); p.z = lerp(p.z, p.nz, k); p.yaw = angLerp(p.yaw, p.nyaw, k); p.sp = vlen(p.vx, p.vz); } }
  if (B.nx != null && B.holderI < 0){ B.nvy -= 9.8 * dt; B.nx += B.vx * dt; B.ny = Math.max(BR, B.ny + B.nvy * dt); B.nz += B.vz * dt; B.x = lerp(B.x, B.nx, Math.min(1, dt * 14)); B.y = lerp(B.y, B.ny, Math.min(1, dt * 14)); B.z = lerp(B.z, B.nz, Math.min(1, dt * 14));
    const s2 = vlen(B.vx, B.vz); if (s2 > .05){ B.yaw = yawTo(B.vx, B.vz); B.rot -= s2 * dt / BR; } }
  else if (B.holderI >= 0){ const h = M.P[B.holderI], f = fwd(h.yaw); B.x = h.x + f[0] * .38; B.z = h.z + f[1] * .38; B.y = 1.05; }
  if ((performance.now() - (S.lastSnapAt || performance.now())) > 9000 && !S.done){ S.done = true; onlineLeave(); cur = Menu(); cur.msg = 'Bağlantı koptu (oda sahibi ayrıldı)'; showControls(null); CAMDRAG.on = false; }
  if (M.state === 'end' && S.result && !S.done){ S.done = true; toResults(S); }
}
function clientSnap(S, m){
  const M = S.M; S.lastSnapAt = performance.now(); if (m.k <= (S.lastK || 0)) return; S.lastK = m.k;
  M.clock = m.cl; M.score = m.sc; M.state = m.st; M.stT = m.sT; M.poss = m.ps;
  const B = M.B, b = m.b; B.nx = b[0]; B.ny = b[1]; B.nz = b[2]; B.vx = b[3]; B.nvy = b[4]; B.vz = b[5]; B.holderI = b[6]; if (B.x == null || Math.abs(B.x - b[0]) > 6){ B.x = b[0]; B.y = b[1]; B.z = b[2]; }
  m.P.forEach((a, i) => { const p = M.P[i]; if (!p) return; const first = p.nx == null;
    p.nx = a[0]; p.nz = a[1]; p.y = a[2]; p.nyaw = a[3]; p.vx = a[4]; p.vz = a[5]; p.kick = a[6]; p.slideT = a[7]; p.stun = a[8]; p.dive = a[9] >= 0 ? { t:a[9], dur:.55, dz:a[10] } : null; p.roll = a[11]; p.yh = a[12];
    if (p !== M.me){ p.chKind = a[13]; p.charge = a[14]; } p.live = a[15]; p.sta = a[16];
    if (first || Math.abs(p.x - a[0]) > 5 || Math.abs(p.z - a[1]) > 5){ p.x = a[0]; p.z = a[1]; p.yaw = a[3]; } });
  for (const e of m.ev || []) if (!S.seenEv.has(e.id)){ S.seenEv.add(e.id); onEvt(M, e); }
}

/* ---------- çizim ---------- */
function drawMatch(c, S){
  const M = S.M, me = M.me, B = M.B, dt = 1 / 60, cam = M.cam;
  /* kamera */
  if (cam.mode === 'tv' || !me){ M.fov = 38; camTo(M, B.x * .82, 21, 47, B.x * .9, 0, B.z * .4, .08); }
  else if (cam.mode === 'tepe'){ M.fov = 42; const fx = clamp(lerp(me.x, B.x, .5), -GL + 8, GL - 8), fz = clamp(lerp(me.z, B.z, .5), -26, 26); camTo(M, fx, 34, fz + 18, fx, 0, fz + 2.5, .1); }
  else if (cam.mode === 'kale'){ M.fov = 44; const d = attDir(me.team), fx = lerp(me.x, B.x, .35), fz = lerp(me.z, B.z, .35); camTo(M, fx - d * 22, 13, fz * .5, fx + d * 9, 0, fz * .8, .1); }
  else if (cam.mode === '1p'){ const f = fwd(cam.yaw), hy = 1.68 + (me.y || 0), cp = Math.cos(cam.pitch);
    M.fov = 68; M.camPos.set(me.x + f[0] * .14, hy, me.z + f[1] * .14); M.camLook.set(me.x + f[0] * 10 * cp, hy + Math.sin(cam.pitch) * 10 - 1.1, me.z + f[1] * 10 * cp); }
  else { const f = fwd(cam.yaw); let d = 4.6, h = 2.3 - cam.pitch * 1.1; const cx = me.x - f[0] * d;
    if (Math.abs(cx) > GL - .6 && Math.abs(me.z - f[1] * d) < GW + 2.5){ d = 3.3; h = 1.6; } /* kale içinde: üst direğin altından bak */
    M.fov = 56; camTo(M, me.x - f[0] * d, Math.max(.8, h), me.z - f[1] * d, me.x + f[0] * 6, .9 + cam.pitch * 7, me.z + f[1] * 6, M.camInit ? .22 : 1); M.camInit = 1; }
  M.focus.x = cam.mode === 'tv' || !me ? B.x : me.x; M.focus.z = cam.mode === 'tv' || !me ? B.z : me.z;
  M.board = [KITS[0].code, KITS[1].code, M.score[0], M.score[1], Math.floor((M.dur - M.clock) / 60), Math.floor((M.dur - M.clock) % 60), 1];
  M.screen = [String(M.score[0]), '-', String(M.score[1]), fmtClock(M.clock)];
  if (!f3Begin(M, dt)){ c.fillStyle = '#000'; c.fillRect(0, 0, W, H); txt(c, '3B grafik desteklenmiyor', 480, 270, 24, '#fff', 'center'); return; }
  /* oyuncular */
  for (const p of M.P){
    if (cam.mode === '1p' && p === me) continue;
    const id = 'pl' + p.i; let P;
    const celeb = M.state === 'goal' && M.scoredBy === p.team, sad = M.state === 'goal' && M.scoredBy !== p.team;
    if (p.gk && p.dive){ const K = { st:'dive', kt:p.dive.t, dd:p.dive.dur, roll:p.roll || 0, animT:p.animT }; P = keeperPose(K); }
    else if (p.gk && B.holder === p || (p.gk && B.holderI === p.i)) P = keeperPose({ hold:1, animT:p.animT });
    else if (p.slideT > 0) P = getPose({ slide:1 });
    else if (p.stun > .3) P = Object.assign(fbMove(p, dt), { lean:18, fa:[1.5, .5], ba:[-1, -.2] });
    else if (p.kick > 0) P = getPose({ animT:p.animT, atk:{ m:{ dur:.42, anim:'shoot' }, t:.42 - p.kick } });
    else if (p.chKind && p.charge > 0) P = Object.assign(getPose({ animT:p.animT, pose:'stand' }), { lean:6 + p.charge * 6, fl:[.3 + p.charge * .3, .05], bl:[-.3 - p.charge * .5, -.3 - p.charge * .6], fa:[.6, .9], ba:[-.6, .2] });
    else if (M.state === 'end') P = getPose({ animT:p.animT, pose:M.score[p.team] > M.score[1 - p.team] ? 'cheer' : M.score[p.team] < M.score[1 - p.team] ? 'sad' : 'stand' });
    else if (celeb && p.sp < 1) P = getPose({ animT:p.animT, pose:'cheer' });
    else if (sad && p.sp < 1) P = getPose({ animT:p.animT, pose:'sad' });
    else if (p.y > .05){ P = fbMove(p, dt); P.fl = [.9, .3]; P.bl = [-.2, -.6]; P.fa = [2.2, 2.6]; P.ba = [2.0, 2.4]; }
    else if (p.gk && p.sp < .6) P = keeperPose({ st:'wait', animT:p.animT, tz:0, z:0 });
    else P = fbMove(p, dt);
    R3.charW(id, p.look, P, p.x, (p.y || 0) + (p.yh || 0) * (p.dive ? 1 : 0), p.z, p.yaw, 1, sad ? 'sad' : celeb ? 'happy' : 'angry', false, null, { rx:p.roll || 0 });
  }
  f3Ball(B);
  /* nişan oku */
  if (me && me.chKind){ const yaw = cam.mode === '3p' || cam.mode === '1p' ? cam.yaw : me.yaw; f3Arrow(me.x, me.z, yaw, 2 + me.charge * 5, me.chKind === 1 ? '#ff6a3a' : '#7dff9a'); }
  if (me && cam.mode !== '1p') f3Ring('meRing', me.x, me.z, KITS[me.team].col, .55, .8);
  /* isimler + konuşma balonları */
  for (const p of M.P){ if (p === me && cam.mode === '1p') continue; const pr = R3.project(p.x, 2.25 + (p.y || 0), p.z); if (pr.behind) continue;
    const dd = vlen(p.x - M.camPos.x, p.z - M.camPos.z); if (dd > 45 && !p.bubble) continue;
    if (p.human || dd < 18) pill(c, (p.human ? '' : '🤖 ') + p.name, pr.x, pr.y - 6, p.human ? 13 : 11, p.team ? 'rgba(160,60,0,.85)' : 'rgba(12,35,102,.85)', p === me ? '#f2c230' : '#ffffff', { maxW:150 });
    if (p.bubble){ c.globalAlpha = Math.min(1, (3 - p.bubble.t) * 2); pill(c, '💬 ' + p.bubble.s, pr.x, pr.y - 34, 15, 'rgba(255,255,255,.95)', '#0c2366', { maxW:220 }); c.globalAlpha = 1; } }
  drawHud(c, S);
}
function drawHud(c, S){
  { const M = S.M, me = M.me; if (me && (M.B.holder === me || M.B.holderI === me.i)){ me.hT = (me.hT || 0) + 1 / 60; pill(c, 'Topu bırak: ŞUT veya PAS  (' + Math.max(0, Math.ceil(6 - me.hT)) + ')', 480, 420, 16, 'rgba(0,0,0,.7)', '#f2c230'); } else if (me) me.hT = 0; }
  if (S.M.conf && S.M.conf.length){ drawConf(c, S.M, 1 / 60); S.M.conf = S.M.conf.filter(q => q.life > 0); }
  const M = S.M, me = M.me;
  /* skor (görseldeki gibi sol üstte) */
  const x = 14, y = 10;
  c.fillStyle = 'rgba(8,12,30,.88)'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 330, y); c.lineTo(x + 316, y + 36); c.lineTo(x, y + 36); c.closePath(); c.fill();
  c.fillStyle = KITS[0].col; c.fillRect(x, y, 8, 36); drawLogo(c, x + 30, y + 18, 32);
  txt(c, KITS[0].code, x + 66, y + 26, 19, '#fff', 'center', '900');
  c.fillStyle = '#1c2340'; c.fillRect(x + 98, y + 3, 80, 30); txt(c, M.score[0] + '  -  ' + M.score[1], x + 138, y + 27, 22, '#ffffff', 'center', '900');
  txt(c, KITS[1].code, x + 212, y + 26, 19, '#fff', 'center', '900'); c.fillStyle = KITS[1].col; c.fillRect(x + 244, y + 6, 8, 24);
  c.fillStyle = 'rgba(8,12,30,.88)'; rr(c, x + 98, y + 38, 80, 22, 4); c.fill(); txt(c, M.train ? 'ANTRENMAN' : fmtClock(M.clock), x + 138, y + 54, M.train ? 12 : 15, M.clock < 30 && !M.train ? '#ff6a3a' : '#ffffff', 'center', 'bold');
  /* sağ üst tuşlar */
  for (const [b, s] of [[BTN_CAM, M.cam.mode === '1p' ? '👁' : M.cam.mode === '3p' ? '🎥' : '📺'], [BTN_CHAT, '💬'], [BTN_PAUSE, 'II']]){ if (b === BTN_CHAT && !me) continue; c.fillStyle = 'rgba(0,0,0,.5)'; rr(c, b.x, b.y, b.w, b.h, 8); c.fill(); txt(c, s, b.x + b.w / 2, b.y + 27, 19, '#fff', 'center', 'bold'); }
  txt(c, ({ '3p':'3. ŞAHIS', '1p':'1. ŞAHIS', tv:'YAYIN', tepe:'TEPEDEN', kale:'KALE ARK.' })[M.cam.mode], BTN_CAM.x + 22, BTN_CAM.y + 50, 9, '#ffffff', 'center', 'bold');
  /* mini harita */
  radar(c, M.P.map(p => ({ x:p.x, z:p.z, col:KITS[p.team].col, me:p === me, r:p === me ? 4 : 3 })).concat([{ x:M.B.x, z:M.B.z, col:'#ffffff', r:2.5 }]));
  /* güç çubuğu + dayanıklılık */
  if (me){ if (me.chKind) powerHud(c, me.charge, me.chKind === 1 ? 'ŞUT GÜCÜ — bırakınca vurur · ekranı yukarı kaydır = havadan' : 'PAS GÜCÜ — bırakınca pas');
    c.fillStyle = 'rgba(0,0,0,.55)'; rr(c, 380, 522, 200, 8, 4); c.fill(); c.fillStyle = me.sta > .3 ? '#7dff9a' : '#ff6a3a'; rr(c, 380, 522, 200 * me.sta, 8, 4); c.fill(); }
  /* sohbet kaydı (sol alt, görseldeki gibi) */
  M.chat.forEach((m, i) => { c.globalAlpha = Math.min(1, (9 - m.t) / 1.5); txt(c, m.name + ': ' + m.s, 16, 330 + i * 20, 14, m.team ? '#ffb37a' : '#9ec0ff', 'left', 'bold', 3); }); c.globalAlpha = 1;
  /* yazılar */
  M.texts.forEach((q, i) => { c.globalAlpha = Math.min(1, (2.2 - q.t) * 2); txt(c, q.s, 480, 130 + i * 34, 30, q.col, 'center', 'italic 900', 5); }); c.globalAlpha = 1;
  if (M.state === 'intro'){ const n = Math.ceil(M.stT - .2); txt(c, n > 0 ? String(n) : 'BAŞLA!', 480, 250, 90, '#f2c230', 'center', 'italic 900', 8); }
  if (M.goalBanner){ const g = M.goalBanner, a = Math.min(1, g.t * 3, (3.4 - g.t) * 2); c.globalAlpha = a; c.fillStyle = 'rgba(8,12,30,.8)'; c.fillRect(0, 170, W, 120);
    txt(c, g.og ? 'KENDİ KALESİNE!' : 'GOOOL!', 480, 236, 72, g.team ? KITS[1].col : '#f2c230', 'center', 'italic 900', 6); txt(c, g.name + (g.as ? '  ·  asist: ' + g.as : ''), 480, 274, 22, '#fff', 'center', 'bold'); c.globalAlpha = 1; }
  if (M.state === 'end'){ c.fillStyle = 'rgba(8,12,30,.75)'; c.fillRect(0, 190, W, 100); txt(c, 'MAÇ BİTTİ', 480, 252, 56, '#f2c230', 'center', 'italic 900', 6); }
  if (S.wheel) drawWheel(c);
  if (S.pause){ c.fillStyle = 'rgba(0,0,0,.7)'; c.fillRect(0, 0, W, H); txt(c, S.net === 'off' ? 'DURAKLATILDI' : 'MENÜ (maç devam ediyor)', 480, 160, 30, '#f2c230', 'center', '900');
    for (const [b, s] of [[PAUSE_RES, 'Devam et'], [PAUSE_QUIT, 'Maçtan çık']]){ c.fillStyle = b === PAUSE_QUIT ? '#b3122e' : '#1f4fb8'; rr(c, b.x, b.y, b.w, b.h, 12); c.fill(); txt(c, s, b.x + b.w / 2, b.y + 36, 22, '#fff', 'center', 'bold'); } }
  if (S.net === 'client' && S.lastSnapAt && performance.now() - S.lastSnapAt > 1500) txt(c, 'Bağlantı bekleniyor…', 480, 90, 18, '#ff6a3a', 'center', 'bold', 3);
}
/* hızlı sohbet çarkı */
const WHEEL_C = { x:480, y:270, r:150 };
function drawWheel(c){
  c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(20,30,60,.85)'; c.beginPath(); c.arc(WHEEL_C.x, WHEEL_C.y, WHEEL_C.r + 40, 0, 7); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 2; for (let i = 0; i < 8; i++){ const a = (i - .5) / 8 * Math.PI * 2 - Math.PI / 2; c.beginPath(); c.moveTo(WHEEL_C.x + Math.cos(a) * 42, WHEEL_C.y + Math.sin(a) * 42); c.lineTo(WHEEL_C.x + Math.cos(a) * (WHEEL_C.r + 40), WHEEL_C.y + Math.sin(a) * (WHEEL_C.r + 40)); c.stroke(); }
  QCHAT.forEach((s, i) => { const a = i / 8 * Math.PI * 2 - Math.PI / 2; txt(c, s, WHEEL_C.x + Math.cos(a) * 125, WHEEL_C.y + Math.sin(a) * 125 + 6, 15, '#fff', 'center', 'bold', 3, 110); });
  c.fillStyle = '#0c2366'; c.beginPath(); c.arc(WHEEL_C.x, WHEEL_C.y, 40, 0, 7); c.fill(); txt(c, '✕', WHEEL_C.x, WHEEL_C.y + 9, 26, '#fff', 'center', 'bold');
}
function wheelHit(p){ const dx = p.x - WHEEL_C.x, dy = p.y - WHEEL_C.y, d = Math.hypot(dx, dy); if (d < 42) return -2; if (d > WHEEL_C.r + 40) return -2;
  let a = Math.atan2(dy, dx) + Math.PI / 2; if (a < 0) a += Math.PI * 2; return Math.round(a / (Math.PI * 2) * 8) % 8; }
