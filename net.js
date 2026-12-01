'use strict';
/* =========================================================
   PROFESYONEL ÇEVRİM İÇİ FUTBOL   ·   net.js — çevrim içi bağlantı
   Hesapsız, ücretsiz halka açık MQTT sunucuları (WebSocket) — aynı anda üçüne bağlanır, hangisi çalışırsa onu kullanır.
   Oda kodu → konu adı (özet). Odayı kuran telefon maçı yönetir (fizik onda); diğerleri tuşlarını gönderir, görüntüyü alır.
   ========================================================= */
const MQTT_URLS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
const MP_LOCAL = /[?&]mp=local/.test(location.search);
const MP_TEST_BROKER = (location.search.match(/[?&]broker=([^&]+)/) || [])[1];
/* ---------- MQTT 3.1.1 istemcisi (WebSocket üzerinden, kütüphanesiz) ---------- */
function mqttClient(url, sub, onMsg, onState){
  const C = { url, ws:null, ok:false, q:[], buf:new Uint8Array(0), pid:1, dead:false };
  const enc = new TextEncoder(), dec = new TextDecoder();
  const vlen = n => { const a = []; do { let b = n % 128; n = Math.floor(n / 128); if (n > 0) b |= 128; a.push(b); } while (n > 0); return a; };
  const str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
  const pkt = (h, body) => { const L = vlen(body.length), u = new Uint8Array(1 + L.length + body.length); u[0] = h; u.set(L, 1); u.set(body, 1 + L.length); return u; };
  const raw = u => { try { if (C.ws && C.ws.readyState === 1) C.ws.send(u); } catch(e){} };
  C.publish = (topic, text, retain) => { const t = str(topic), p = enc.encode(text), body = new Uint8Array(t.length + p.length); body.set(t); body.set(p, t.length);
    const u = pkt(0x30 | (retain ? 1 : 0), body); if (C.ok) raw(u); else if (C.q.length < 40) C.q.push(u); };
  function open(){
    if (C.dead) return;
    try { C.ws = new WebSocket(url, ['mqtt']); } catch(e){ onState(C, 'fail'); return; }
    C.ws.binaryType = 'arraybuffer';
    C.ws.onopen = () => raw(pkt(0x10, new Uint8Array([...str('MQTT'), 4, 2, 0, 30, ...str(('pcf' + NET.id + Math.random().toString(36).slice(2, 7)).slice(0, 22))])));
    C.ws.onmessage = ev => feed(new Uint8Array(ev.data));
    C.ws.onclose = () => { C.ok = false; onState(C, 'closed'); if (!C.dead) setTimeout(open, 2500); };
    C.ws.onerror = () => {};
  }
  function feed(d){
    const b = new Uint8Array(C.buf.length + d.length); b.set(C.buf); b.set(d, C.buf.length); C.buf = b;
    while (C.buf.length >= 2){
      let mul = 1, len = 0, i = 1, byte;
      do { if (i >= C.buf.length) return; byte = C.buf[i++]; len += (byte & 127) * mul; mul *= 128; } while (byte & 128);
      if (C.buf.length < i + len) return;
      handle(C.buf[0] >> 4, C.buf[0] & 15, C.buf.subarray(i, i + len)); C.buf = C.buf.slice(i + len);
    }
  }
  function handle(type, flags, b){
    if (type === 2){ if (b[1] === 0){ C.ok = true; const s = str(sub); raw(pkt(0x82, new Uint8Array([C.pid >> 8, C.pid & 255, ...s, 0]))); C.pid++; for (const u of C.q) raw(u); C.q = []; onState(C, 'ok'); } else onState(C, 'fail'); }
    else if (type === 3){ const tl = (b[0] << 8) | b[1], topic = dec.decode(b.subarray(2, 2 + tl)); let o = 2 + tl; if ((flags >> 1) & 3) o += 2; onMsg(C, topic, dec.decode(b.subarray(o)), !!(flags & 1)); }
  }
  C.ping = setInterval(() => { if (C.ok) raw(new Uint8Array([0xC0, 0])); }, 15000);
  C.close = () => { C.dead = true; clearInterval(C.ping); try { if (C.ok) raw(new Uint8Array([0xE0, 0])); C.ws && C.ws.close(); } catch(e){} };
  open(); return C;
}
/* test için yerel taşıyıcı (BroadcastChannel) */
function localClient(sub, onMsg, onState){
  const bc = new BroadcastChannel('pcf-mp-local'), C = { url:'local', ok:true, dead:false }, base = sub.replace('/#', '');
  bc.onmessage = e => { const m = e.data; if (m.topic.startsWith(base)) onMsg(C, m.topic, m.text, m.retain); };
  C.publish = (topic, text, retain) => { bc.postMessage({ topic, text, retain }); if (retain) try { localStorage.setItem('pcfmp:' + topic, text); } catch(e){} };
  setTimeout(() => { onState(C, 'ok'); try { for (let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); if (k.startsWith('pcfmp:' + base)) onMsg(C, k.slice(5), localStorage.getItem(k), true); } } catch(e){} }, 30);
  C.close = () => { C.dead = true; bc.close(); };
  return C;
}


/* ---------- ağ katmanı: tekrar gönderim (ack), çift mesaj ayıklama ---------- */
const NET = { id:Math.random().toString(36).slice(2, 10), cl:[], base:null, seq:0, seen:new Set(), pend:new Map(), okN:0, onMsg:null, lastFrom:{} };
function netOpen(base, onMsg){
  netClose(); NET.base = base; NET.seen = new Set(); NET.pend = new Map(); NET.okN = 0; NET.onMsg = onMsg; NET.lastFrom = {};
  const onState = () => { NET.okN = NET.cl.filter(x => x.ok).length; };
  const urls = MP_TEST_BROKER ? [decodeURIComponent(MP_TEST_BROKER)] : MQTT_URLS;
  NET.cl = MP_LOCAL ? [localClient(base + '/#', netRaw, onState)] : urls.map(u => mqttClient(u, base + '/#', netRaw, onState));
}
function netClose(){ for (const C of NET.cl) try { C.close(); } catch(e){} NET.cl = []; NET.base = null; NET.okN = 0; }
function netRaw(C, topic, payload, retained){
  let m; try { m = JSON.parse(payload); } catch(e){ return; }
  if (!m || m.f === NET.id || (m.to && m.to !== NET.id)) return;
  if (m.r) netSend({ t:'ack', a:m.s, to:m.f });
  const key = m.f + ':' + m.s; if (NET.seen.has(key)) return; NET.seen.add(key); if (NET.seen.size > 6000) NET.seen = new Set([...NET.seen].slice(-3000));
  NET.lastFrom[m.f] = performance.now();
  if (m.t === 'ack'){ NET.pend.delete(m.a); return; }
  if (NET.onMsg) NET.onMsg(m, topic, retained);
}
/* opt.rel: ulaşana kadar tekrar gönder · opt.room: oda ilanı konusu · opt.retain */
function netSend(m, opt = {}){
  if (!NET.base) return;
  m.f = NET.id; m.s = ++NET.seq; if (opt.rel) m.r = 1;
  const text = JSON.stringify(m), topic = NET.base + (opt.room ? '/room' : '/m');
  for (const C of NET.cl) C.publish(topic, text, !!opt.retain);
  if (m.r) NET.pend.set(m.s, { text, topic, n:0, t:performance.now() });
}
function netTick(){ const now = performance.now(); for (const [s, p] of NET.pend){ if (now - p.t > 450){ p.t = now; if (++p.n > 20){ NET.pend.delete(s); continue; } for (const C of NET.cl) C.publish(p.topic, p.text); } } }
async function roomTopic(code){
  const s = 'pcf:' + String(code).trim().toUpperCase();
  try { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return 'pcf-arena1/' + [...new Uint8Array(h)].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join(''); }
  catch(e){ let h = 2166136261; for (const ch of s){ h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return 'pcf-arena1/x' + h.toString(16); }
}
