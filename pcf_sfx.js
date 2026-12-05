/* =========================================================
   PÇF v.4 — GERÇEKÇİ MAÇ SESLERİ (PSO tarzı)
   Hiçbir ses dosyası kullanılmaz; hepsi oyunun içinde Web Audio ile üretilir.
   • Top vuruşu: tok gövde + deri "pat" + çok kısa çıt; şut gücüne göre şiddet
   • Pas yumuşak, top sürme dokunuşu hafif, kontrol/kafa/sekme ayrı
   • File "fış"ı, direk "tang"ı (metal çınlama), kaleci eldiveni, kayma
   • Gerçek hakem düdüğü (bilye titreşimli), tribün: sürekli uğultu katmanları,
     kaleye yaklaştıkça yükselen gerilim, golde patlama, kaçan pozisyonda "ooo",
     taraftar ıslıkları, alkış; kendi oyuncunun koşu adımları
   ========================================================= */
(function(){
  if (typeof SFX === 'undefined') return;
  const T = () => AC.currentTime;
  /* filtreli gürültü (tip: lowpass/highpass/bandpass), isteğe bağlı frekans süpürme */
  function nz(d, vol, delay, type, f, Q, f2, att){
    if (!AC) return; const t = T() + (delay || 0), s = AC.createBufferSource(); s.buffer = nbuf();
    const fl = AC.createBiquadFilter(); fl.type = type || 'lowpass'; fl.frequency.setValueAtTime(f || 1000, t); if (Q) fl.Q.value = Q; if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + d);
    const g = AC.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + (att || .002)); g.gain.exponentialRampToValueAtTime(.0001, t + (att || .002) + d);
    s.connect(fl); fl.connect(g); g.connect(SFXG); s.start(t, Math.random() * 1.5); s.stop(t + d + (att || 0) + .05); }
  /* tok gövde: hızlı perde düşüşlü sinüs */
  function thump(f0, f1, d, vol, delay){
    if (!AC) return; const t = T() + (delay || 0), o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(25, f1), t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .002); g.gain.exponentialRampToValueAtTime(.0001, t + d + .02);
    o.connect(g); g.connect(SFXG); o.start(t); o.stop(t + d + .06); }
  /* çınlama (metal): uyumsuz kısmi tonlar, uzun sönüm */
  function ring(parts, vol, delay){
    if (!AC) return; const t = T() + (delay || 0);
    for (const [f, d, k] of parts){ const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol * k, t + .003); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(SFXG); o.start(t); o.stop(t + d + .05); } }
  /* kalabalık sesi (ünlü "ooo"/"bööö"): çok sayıda hafif kaymış ses + formant süzgeci */
  function voices(n, fLo, fHi, form, d, vol, delay, glide, rise){
    if (!AC) return; const t = T() + (delay || 0), bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = form; bp.Q.value = .9;
    const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = form * 2.2; const g = AC.createGain();
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + (rise || .25)); g.gain.setValueAtTime(vol, t + d * .45); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    bp.connect(lp); lp.connect(g); g.connect(SFXG);
    for (let i = 0; i < n; i++){ const o = AC.createOscillator(); o.type = 'sawtooth'; const f = rand(fLo, fHi); o.frequency.setValueAtTime(f, t); if (glide) o.frequency.linearRampToValueAtTime(f * glide, t + d);
      const vib = AC.createOscillator(), vg = AC.createGain(); vib.frequency.value = rand(4, 6.5); vg.gain.value = f * .012; vib.connect(vg); vg.connect(o.frequency);
      const og = AC.createGain(); og.gain.value = 1 / n; o.connect(og); og.connect(bp); o.start(t + rand(0, .12)); o.stop(t + d + .1); vib.start(t); vib.stop(t + d + .1); }
    nz(d * .9, vol * .5, delay, 'bandpass', form * 1.6, .7, 0, rise || .25); }
  /* hakem düdüğü: bilyenin titreşimi (≈30 Hz), nefes sesi */
  function pea(parts){ let off = 0; for (const d of parts){ if (!AC) return; const t = T() + off;
      const o = AC.createOscillator(), o2 = AC.createOscillator(), g = AC.createGain(), am = AC.createGain(), lfo = AC.createOscillator(), lg = AC.createGain(), fm = AC.createGain();
      o.type = 'sine'; o.frequency.value = 3180; o2.type = 'triangle'; o2.frequency.value = 3240; lfo.type = 'sine'; lfo.frequency.value = rand(28, 34);
      lg.gain.value = .45; lfo.connect(lg); lg.connect(am.gain); am.gain.value = .55; fm.gain.value = 90; lfo.connect(fm); fm.connect(o.frequency); fm.connect(o2.frequency);
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.11, t + .015); g.gain.setValueAtTime(.11, t + d - .04); g.gain.exponentialRampToValueAtTime(.0001, t + d + .03);
      o.connect(am); o2.connect(am); am.connect(g); g.connect(SFXG); [o, o2, lfo].forEach(x => { x.start(t); x.stop(t + d + .08); });
      nz(d, .05, off, 'bandpass', 3300, 2.5, 0, .015); off += d + .11; } }
  /* taraftar ıslıkları */
  function fanWhistles(n, delay){ for (let i = 0; i < n; i++){ const f = rand(1500, 2700), d = rand(.25, .7); tone(f, d, 'sine', .03, rand(-500, 400), (delay || 0) + rand(0, 1.4)); } }
  function claps(n, span, vol, delay){ for (let i = 0; i < n; i++) nz(.025, vol, (delay || 0) + rand(0, span), 'bandpass', rand(1300, 2600), 1.1); }

  Object.assign(SFX, {
    /* --- top --- */
    ballKick(pw = .85){ pw = clamp(pw, .3, 1.2); thump(150, 52, .1, .42 + .3 * pw); nz(.035, .25 + .4 * pw, 0, 'bandpass', 1900, 1.3); nz(.008, .22 * pw, 0, 'highpass', 4500); nz(.07, .25, 0, 'lowpass', 600);
      if (pw > .85) nz(.35, .05 + .06 * (pw - .85) * 4, .03, 'bandpass', 700, 1.2, 2600, .1); },
    shoot(){ SFX.ballKick(1); },
    kick(){ SFX.ballKick(.7); },
    pass(pw = .45){ pw = clamp(pw, .2, .7); thump(175, 78, .065, .3 + .35 * pw); nz(.028, .18 + .3 * pw, 0, 'bandpass', 1500, 1.2); nz(.05, .14, 0, 'lowpass', 700); },
    lobKick(){ thump(125, 55, .1, .6); nz(.045, .4, 0, 'bandpass', 1200, 1.1); nz(.4, .05, .04, 'bandpass', 500, 1.1, 1800, .12); },
    touch(){ thump(210, 120, .03, .12); nz(.025, .07, 0, 'lowpass', 1300); nz(.02, .025, 0, 'highpass', 3500); },
    trap(){ thump(135, 70, .06, .32); nz(.05, .16, 0, 'lowpass', 900); },
    header(){ thump(230, 105, .055, .42); nz(.04, .32, 0, 'bandpass', 950, 1.4); nz(.06, .12, 0, 'lowpass', 500); },
    bounce(v = 1){ v = clamp(v, .2, 1); thump(115, 58, .055, .32 * v); nz(.03, .12 * v, 0, 'lowpass', 700); },
    /* --- kale --- */
    net(){ nz(.5, .3, 0, 'bandpass', 2600, .8, 700); nz(.3, .14, .02, 'lowpass', 500); for (let i = 0; i < 6; i++) nz(.03, .05, .04 + i * rand(.03, .06), 'highpass', 3000); },
    post(){ thump(160, 70, .07, .55); ring([[523, 1.3, .35], [1340, .9, .22], [2214, .6, .14], [3480, .4, .08], [4920, .25, .05]], .5); nz(.02, .3, 0, 'highpass', 3000); setTimeout(() => SFX.ooh(), 180); },
    gloveCatch(){ nz(.05, .55, 0, 'bandpass', 1100, .8); thump(165, 80, .07, .45); nz(.12, .1, .02, 'lowpass', 400); },
    glovePunch(){ thump(190, 90, .05, .5); nz(.04, .45, 0, 'bandpass', 1500, 1); },
    dive(){ nz(.22, .12, 0, 'bandpass', 2300, .9, 900); thump(75, 40, .14, .45, .18); nz(.12, .35, .18, 'lowpass', 380); },
    tackleHit(){ nz(.28, .14, 0, 'bandpass', 2100, .8, 800); thump(90, 45, .12, .45, .04); nz(.08, .3, .04, 'lowpass', 500); },
    slide(){ nz(.38, .16, 0, 'bandpass', 2400, .8, 700); },
    step(){ nz(.04, .06, 0, 'lowpass', 650); nz(.018, .022, 0, 'highpass', 3200); },
    jump(){ nz(.1, .05, 0, 'lowpass', 500); },
    land(){ thump(80, 45, .06, .2); nz(.05, .1, 0, 'lowpass', 500); },
    /* --- hakem --- */
    whistle(){ pea([.17, .42]); },
    shortWhistle(){ pea([.16]); },
    longWhistle(){ pea([.3, .3, 1.1]); },
    /* --- tribün --- */
    roar(d = 4){ if (AC && T() - (SFX._roarT || -9) < 1.2) return; SFX._roarT = T(); voices(16, 190, 330, 650, d, .3, 0, 1.06, .35); nz(d, .45, 0, 'bandpass', 900, .5, 0, .4); nz(d * .9, .26, .1, 'bandpass', 2200, .7, 0, .5); claps(60, d * .8, .05, .3); fanWhistles(8, .2); },
    goal(){ SFX.roar(4.6); crowdLevel(.34); setTimeout(() => crowdLevel(.18), 5200); },
    crowd(){ nz(2.2, .14, 0, 'bandpass', 800, .5); },
    ooh(){ voices(14, 175, 260, 420, 1.6, .34, 0, .9, .2); nz(1.4, .12, 0, 'bandpass', 700, .6, 0, .2); },
    boo(){ voices(12, 120, 175, 330, 2.4, .28, 0, .96, .35); fanWhistles(10, .1); },
    anticip(){ nz(1.8, .16, 0, 'bandpass', 950, .5, 1300, .9); },
    applause(){ claps(70, 2, .06); },
    chant(){ for (let i = 0; i < 8; i++){ claps(14, .06, .05, i * .32); if (i % 2 === 0) voices(8, 200, 260, 600, .45, .08, i * .32, 1, .05); } },
    airhorn(){ fanWhistles(10, 0); claps(40, 1.5, .05, .1); }
  });

  /* sürekli tribün uğultusu: alçak gürleme + orta uğultu + ses bandı (yavaş dalgalanan); ara ara kendiliğinden alkış/ıslık */
  let AMB = null;
  crowdAmb = function(on, level = .12){
    if (!AC) return;
    if (on && !AMB){ const master = AC.createGain(); master.gain.value = 0; master.gain.linearRampToValueAtTime(level, T() + 1.5); master.connect(SFXG);
      const mk = (type, f, Q, vol, lfoF, depth) => { const s = AC.createBufferSource(); s.buffer = nbuf(); s.loop = true; const fl = AC.createBiquadFilter(); fl.type = type; fl.frequency.value = f; if (Q) fl.Q.value = Q;
        const g = AC.createGain(); g.gain.value = vol; s.connect(fl); fl.connect(g); g.connect(master); s.start(T(), Math.random()); const out = [s];
        if (lfoF){ const l = AC.createOscillator(), lg = AC.createGain(); l.frequency.value = lfoF; lg.gain.value = vol * depth; l.connect(lg); lg.connect(g.gain); l.start(); out.push(l); } return out; };
      const nodes = [].concat(mk('lowpass', 330, 0, .9, .07, .3), mk('bandpass', 780, .5, .55, .13, .35), mk('bandpass', 1650, 1.1, .22, .31, .5));
      AMB = { master, nodes, base:level, timer:setInterval(() => { if (!AMB || document.hidden) return; const r = Math.random();
        if (r < .35) claps(Math.round(rand(8, 22)), 1.2, .03); else if (r < .55) fanWhistles(Math.round(rand(1, 3)), 0); else if (r < .62) SFX.chant(); }, 3200) };
      CROWD_NODE = { s:{ stop(){} }, g:master }; }
    else if (!on && AMB){ const a = AMB; AMB = null; CROWD_NODE = null; clearInterval(a.timer); a.master.gain.cancelScheduledValues(T()); a.master.gain.setValueAtTime(a.master.gain.value, T()); a.master.gain.linearRampToValueAtTime(0, T() + .8);
      setTimeout(() => { for (const n of a.nodes) try { n.stop(); } catch(e){} try { a.master.disconnect(); } catch(e){} }, 950); }
  };

  /* maç içi: top kaleye yaklaştıkça tribün yükselir; kendi oyuncunun koşu adımları */
  if (typeof drawMatch === 'function'){ const _dm = drawMatch;
    drawMatch = function(c, S){ try { const M = S && S.M; if (M && !S.gone && !S.pause && AC){ const now = T();
        if (M.state !== 'goal' && M.state !== 'end' && (!S._hT || now - S._hT > .3)){ S._hT = now; const B = M.B, near = clamp(1 - (GL - Math.abs(B.x)) / 24, 0, 1), lv = .1 + .2 * near * near;
          if (Math.abs(lv - (S._hL || 0)) > .015){ S._hL = lv; crowdLevel(lv); } }
        const me = M.me; if (me && (me.y || 0) <= .02 && M.state !== 'goal'){ const sp = Math.hypot(me.vx || 0, me.vz || 0); if (sp > 1.4){ S._stT = (S._stT || 0) - (now - (S._stN || now)); if (S._stT <= 0){ S._stT = clamp(.46 - sp * .035, .2, .42); SFX.step(); } } }
        S._stN = now; } } catch(e){}
      return _dm.apply(this, arguments); }; }
})();
