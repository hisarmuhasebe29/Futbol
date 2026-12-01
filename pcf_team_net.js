'use strict';
/* =========================================================
   PROFESYONEL ÇEVRİM İÇİ FUTBOL   ·   pcf_team_net.js
   Çevrim içi TAKIM MAÇI (11'e 11, iki kişi): odayı kuran LACİVERT takımı, katılan TURUNCU takımı yönetir.
   Maçı odayı kuran telefon hesaplar (team3d.js), arkadaşının telefonuna saniyede 12 anlık görüntü gider;
   arkadaşın joystick ve tuşları saniyede 20 kez geri gelir.
   ========================================================= */
const TN = { role:null, code:'', host:null, guest:null, dur:1, status:'', hbT:0, joinT:0, seen:new Set(), seq:0, evQ:[] };
const TN_DUR = [[3, 150], [5, 260], [8, 420]];
function tnLook(){ const P = prof(); return { name:myName(), num:P.num, skin:P.skin, hair:P.hair, hs:P.hs, face:P.face, beard:P.beard, boot:P.boot, hgt:P.hgt, foot:P.foot, pts:P.pts }; }
function TeamOnlineMenu(dur){
  const S = {}, bHost = B_(300, 170, 360, 64), bJoin = B_(300, 260, 360, 64); TN.dur = dur != null ? dur : 1; showControls(null);
  S.update = () => { if (!tap) return; if (inB(BACK, tap)){ cur = TeamSetup(); return; }
    if (inB(bHost, tap)){ SFX.click(); tnHost(); }
    if (inB(bJoin, tap)){ SFX.click(); const code = askText('Oda kodunu yaz (4 harf):', '', 6); if (code) tnJoin(code.toUpperCase()); } };
  S.draw = c => { drawStadBg(c, 1 / 60); c.fillStyle = 'rgba(5,10,26,.8)'; c.fillRect(0, 0, W, H); uiBtn(c, BACK, '◀ Geri', { size:17 });
    txt(c, 'TAKIM MAÇI · ARKADAŞA KARŞI', 480, 90, 30, '#f2c230', 'center', 'italic 900', 4);
    uiBtn(c, bHost, '➕  ODA KUR (lacivert takım)', { size:21, bg:'#1f9d55' }); uiBtn(c, bJoin, '🔑  ODAYA KATIL (turuncu takım)', { size:20 });
    txt(c, 'İki telefon: biri oda kurar, diğeri 4 harfli kodu yazar. Her biri kendi 11\'ini yönetir.', 480, 380, 15, 'rgba(255,255,255,.8)', 'center');
    txt(c, 'Maçı odayı kuran telefon yönetir · internet hızına göre küçük gecikme olabilir', 480, 406, 13, 'rgba(255,255,255,.6)', 'center'); };
  return S;
}
async function tnHost(){ Object.assign(TN, { role:'host', code:randCode(), host:Object.assign({ id:NET.id }, tnLook()), guest:null, status:'', seen:new Set() });
  cur = TeamLobby(); netOpen(await roomTopic('TAKIM-' + TN.code), tnMsg); tnAnnounce(); }
async function tnJoin(code){ Object.assign(TN, { role:'guest', code, host:null, guest:Object.assign({ id:NET.id }, tnLook()), status:'Odaya bağlanılıyor…', joinT:0, seq:0, evQ:[] });
  cur = TeamLobby(); netOpen(await roomTopic('TAKIM-' + code), tnMsg); netSend({ t:'tjoin', e:tnLook() }); }
function tnAnnounce(){ netSend({ t:'tlobby', host:TN.host, guest:TN.guest, dur:TN.dur, code:TN.code }); }
function tnLeave(){ if (NET.base) netSend({ t:'tbye' }); setTimeout(netClose, 250); TN.role = null; }
function tnMsg(m){
  if (TN.role === 'host'){
    if (m.t === 'tjoin'){ if (TN.guest && TN.guest.id !== m.f){ netSend({ t:'tfull', to:m.f }); return; } if (cur && cur.kind === 'tmatch' && !(TN.guest && TN.guest.id === m.f)){ netSend({ t:'tfull', to:m.f }); return; }
      if (!TN.guest) SFX.blip(); TN.guest = Object.assign({ id:m.f }, m.e); tnAnnounce(); }
    else if (m.t === 'tin' && cur && cur.kind === 'tmatch' && TN.guest && m.f === TN.guest.id){ cur.lastIn = performance.now();
      const ev = []; for (const [sq, k] of (m.ev || [])) if (!TN.seen.has(sq)){ TN.seen.add(sq); ev.push(k); } if (TN.seen.size > 400) TN.seen = new Set([...TN.seen].slice(-200));
      cur.M.g2In({ ix:m.ix, iy:m.iy, k:m.k, ev }); }
    else if (m.t === 'tbye' && TN.guest && m.f === TN.guest.id){ TN.guest = null; if (cur && cur.kind === 'tmatch'){ cur.gone = true; } else tnAnnounce(); }
  } else if (TN.role === 'guest'){
    if (m.t === 'tlobby'){ TN.host = m.host; TN.dur = m.dur; TN.hostId = m.f; TN.status = ''; TN.got = true; if (!(m.guest && m.guest.id === NET.id) && !(cur && cur.kind === 'tmatch')) netSend({ t:'tjoin', e:tnLook() }); }
    else if (m.t === 'tfull' && m.to === NET.id){ TN.status = 'Oda dolu ya da maç başlamış'; }
    else if (m.t === 'tstart'){ if (cur && cur.kind === 'tmatch') return; TN.hostId = m.f; cur = TeamGuest(m); }
    else if (m.t === 'tsn' && cur && cur.kind === 'tmatch' && cur.view){ cur.snap(m); }
    else if (m.t === 'tend' && cur && cur.kind === 'tmatch' && cur.view){ cur.end(m); }
    else if (m.t === 'tbye' && m.f === TN.hostId){ if (cur && cur.kind === 'tmatch' && cur.view && cur.endT != null) return; tnLeave(); cur = Menu(); cur.msg = 'Oda sahibi ayrıldı'; }
  }
}
function TeamLobby(){
  const S = { kind:'tlobby', t:0 }, bStart = B_(370, 440, 220, 56), bD = TN_DUR.map((d, i) => [i, B_(300 + i * 124, 320, 112, 44), d[0] + ' dk']); showControls(null);
  S.update = dt => { S.t += dt; TN.hbT += dt;
    if (TN.role === 'host' && TN.hbT > 2){ TN.hbT = 0; tnAnnounce(); }
    if (TN.role === 'guest'){ TN.joinT += dt; if (!TN.got && TN.joinT > 1.6){ TN.joinT = 0; netSend({ t:'tjoin', e:tnLook() }); }
      if (TN.hbT > 2){ TN.hbT = 0; netSend({ t:'thb' }); }
      if (TN.got && TN.hostId && NET.lastFrom[TN.hostId] && performance.now() - NET.lastFrom[TN.hostId] > 10000){ tnLeave(); cur = Menu(); cur.msg = 'Bağlantı koptu'; return; }
      if (!TN.got && S.t > 20){ tnLeave(); cur = Menu(); cur.msg = 'Bu kodla oda bulunamadı'; return; } }
    if (!tap) return;
    if (inB(BACK, tap)){ tnLeave(); cur = TeamOnlineMenu(TN.dur); return; }
    if (TN.role === 'host'){ for (const [i, b] of bD) if (inB(b, tap)){ TN.dur = i; SFX.click(); tnAnnounce(); }
      if (inB(bStart, tap) && TN.guest){ const m = { t:'tstart', dur:TN.dur, host:TN.host, guest:TN.guest }; netSend(Object.assign({}, m), { rel:true }); SFX.whistle(); cur = TeamHost(m); } } };
  S.draw = c => { drawStadBg(c, 1 / 60, .03); c.fillStyle = 'rgba(5,10,26,.84)'; c.fillRect(0, 0, W, H); uiBtn(c, BACK, '◀ Çık', { size:17 });
    txt(c, 'ODA KODU', 480, 62, 16, 'rgba(255,255,255,.75)', 'center', 'bold'); txt(c, TN.code, 480, 122, 58, '#f2c230', 'center', '900');
    txt(c, TN.role === 'host' ? 'Bu kodu arkadaşına söyle' : (TN.got ? 'Odadasın — oda sahibi başlatınca maç başlar' : TN.status), 480, 150, 14, '#fff', 'center');
    txt(c, 'Bağlantı: ' + (NET.okN ? '🟢 ' + NET.okN + ' sunucu' : '🟡 bağlanıyor…'), 480, 174, 13, '#fff', 'center');
    for (let t = 0; t < 2; t++){ const x0 = 170 + t * 330, e = t ? TN.guest : TN.host; c.fillStyle = KITS[t].col; rr(c, x0, 200, 290, 34, 8); c.fill(); txt(c, KITS[t].name, x0 + 145, 224, 17, '#fff', 'center', '900');
      c.fillStyle = 'rgba(255,255,255,.08)'; rr(c, x0, 242, 290, 50, 8); c.fill();
      if (e){ const R = rankOf(e.pts || 0); rankBadge(c, x0 + 24, 266, R, 22); txt(c, e.name + (t === 0 ? ' 👑' : ''), x0 + 46, 272, 17, '#fff', 'left', 'bold', 0, 150); txt(c, R.name + ' ' + (e.pts || 0), x0 + 280, 272, 13, R.col, 'right', 'bold'); }
      else txt(c, 'Rakip bekleniyor…', x0 + 145, 274, 15, 'rgba(255,255,255,.55)', 'center'); }
    txt(c, 'Süre', 480, 312, 14, '#fff', 'center');
    for (const [i, b, l] of bD) uiBtn(c, b, l, { on:TN.dur === i, size:15, dis:TN.role !== 'host' && TN.dur !== i });
    if (TN.role === 'host') uiBtn(c, bStart, TN.guest ? 'MAÇI BAŞLAT ▶' : 'Rakip bekleniyor…', { bg:TN.guest ? '#1f9d55' : null, dis:!TN.guest, size:18 });
    if (TN.status && TN.role === 'guest' && TN.got) pill(c, TN.status, 480, 520, 15, 'rgba(180,30,30,.9)', '#fff'); };
  return S;
}
/* ---------- ev sahibi: maçı hesaplar ---------- */
function TeamHost(m){
  stats = newStats();
  const S = { kind:'tmatch', view:false, snT:0, lastIn:performance.now(), gone:false };
  const end = M => { netSend({ t:'tend', sc:M.score.slice() }, { rel:true }); teamRecord(M, 'host'); setTimeout(tnLeave, 1500); return Menu(); };
  S.M = Match3D({ cam:'yayin', free:true, time:TN_DUR[m.dur][1], startMin:0, need:0, teams:['LAC', 'TUR'], obj:'Çevrim içi takım maçı', defs:[], vs:true, lookH:m.host, lookG:m.guest,
    onEnd:end, onQuit:() => { tnLeave(); return Menu(); } });
  const M = S.M;
  S.update = dt => { M.update(dt); if (cur !== S) return;
    S.snT -= dt; if (S.snT <= 0){ S.snT = 1 / 12; netSend({ t:'tsn', snp:M.mpSnap() }); }
    if (S.gone || performance.now() - S.lastIn > 10000){ tnLeave(); showControls(null); try { crowdAmb(false); } catch(e){} cur = Menu(); cur.msg = 'Rakip oyundan ayrıldı'; } };
  S.draw = c => M.draw(c);
  return S;
}
/* ---------- misafir: görüntüyü izler, kendi takımını yönetir ---------- */
function TeamGuest(m){
  stats = newStats();
  const S = { kind:'tmatch', view:true, buf:[], inT:0, lastSn:performance.now(), ctl:false, endT:null, sc:[0, 0] };
  const V = S.M = Match3D({ cam:'yayin', free:true, time:TN_DUR[m.dur][1], startMin:0, need:0, teams:['LAC', 'TUR'], obj:'Çevrim içi takım maçı', defs:[], view:true, lookH:m.host, lookG:m.guest });
  const all = () => V.teams[0].concat(V.teams[1]);
  S.snap = msg => { S.buf.push({ at:performance.now(), s:msg.snp }); if (S.buf.length > 6) S.buf.shift(); S.lastSn = performance.now(); };
  S.end = msg => { if (S.endT != null) return; S.endT = 0; V.score = msg.sc; teamRecord(V, 'guest'); };
  S.update = dt => {
    /* girdi gönder */
    const I = f3Input(); for (const k of ['shoot', 'pass', 'thru', 'lob', 'dash']) if (took(k)) TN.evQ.push([++TN.seq, k, performance.now()]);
    TN.evQ = TN.evQ.filter(e => performance.now() - e[2] < 1200);
    S.inT -= dt; if (S.inT <= 0 || TN.evQ.some(e => !e[3])){ S.inT = 1 / 20; const kb = (keys.shoot ? 1 : 0) | (keys.pass ? 2 : 0) | (keys.thru ? 4 : 0) | (keys.lob ? 8 : 0) | (keys.dash ? 16 : 0);
      netSend({ t:'tin', ix:Math.round(I.ix * 100) / 100, iy:Math.round(I.iy * 100) / 100, k:kb, ev:TN.evQ.map(e => { e[3] = 1; return [e[0], e[1]]; }) }); }
    /* görüntü: 110 ms geriden, iki anlık görüntü arasında yumuşat */
    const now = performance.now() - 110; let a = null, b = null;
    for (let i = 0; i < S.buf.length; i++){ if (S.buf[i].at <= now) a = S.buf[i]; else { b = S.buf[i]; break; } }
    if (!a && S.buf.length) a = S.buf[0];
    if (a){ V.mpApply(a.s); V.setView(a.s);
      if (b && b.at > a.at){ const k = clamp((now - a.at) / (b.at - a.at), 0, 1), P = all();
        b.s.tm.forEach((q, i) => { const p = P[i]; if (!p) return; p.x = lerp(p.x, q[0], k); p.z = lerp(p.z, q[1], k); });
        V.B.x = lerp(V.B.x, b.s.B[0], k); V.B.y = lerp(V.B.y, b.s.B[1], k); V.B.z = lerp(V.B.z, b.s.B[2], k); }
      const sc = a.s.sc; if (sc[0] !== S.sc[0] || sc[1] !== S.sc[1]){ const mine = sc[1] > S.sc[1]; S.sc = sc.slice(); SFX.net(); if (mine){ SFX.goal(); vib([80, 60, 200]); } else SFX.ooh(); }
      const cine = a.s.it >= 0 || a.s.rp; if (!cine && !S.ctl && a.s.st !== 'won'){ S.ctl = true; showControls('foot'); V.lastMode = ''; } else if ((cine || a.s.st === 'won') && S.ctl){ S.ctl = false; showControls(null); } }
    V.viewTick(dt);
    if (tap && inB(PAUSE_BTN, tap)){ S.ask = !S.ask; tap = null; }
    if (S.ask && tap){ if (inB({ x:330, y:266, w:300, h:54 }, tap)){ tnLeave(); showControls(null); try { crowdAmb(false); } catch(e){} cur = Menu(); return; } if (inB({ x:330, y:200, w:300, h:54 }, tap)) S.ask = false; }
    if (S.endT != null){ S.endT += dt; if (S.endT > 4.5 || (tap && S.endT > 1.5)){ tnLeave(); showControls(null); try { crowdAmb(false); } catch(e){} cur = Menu(); return; } }
    if (S.endT == null && performance.now() - S.lastSn > 10000){ tnLeave(); showControls(null); try { crowdAmb(false); } catch(e){} cur = Menu(); cur.msg = 'Bağlantı koptu'; }
  };
  S.draw = c => { V.draw(c); if (!S.buf.length){ c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(0, 0, W, H); txt(c, 'Maç yükleniyor…', 480, 270, 26, '#fff', 'center', 'bold'); }
    if (S.ask){ c.fillStyle = 'rgba(0,0,0,.72)'; c.fillRect(0, 0, W, H); txt(c, 'Maç devam ediyor', 480, 160, 34, '#f2c230', 'center', 'italic 900');
      button(c, { x:330, y:200, w:300, h:54 }, '▶  Oyuna dön', true, gameTime); button(c, { x:330, y:266, w:300, h:54, size:20 }, '⌂  Maçtan çık'); } };
  return S;
}
