(() => {
'use strict';
const $ = s => document.querySelector(s);
const stage = $('#stage'), vid = $('#vid'), card = $('#card'), flash = $('#flash'), snd = $('#snd'), lngB = $('#lng'), repB = $('#rep'), go = $('#go');
const CARD_AT = 7.6, END = 10.0;
const T = {
  es: { tag: 'Piercing, láser, chips e implantes.', ig: 'Instagram' },
  ca: { tag: 'Piercing, làser, xips i implants.', ig: 'Instagram' },
  en: { tag: 'Piercing, laser, chips and implants.', ig: 'Instagram' },
  ko: { tag: '피어싱, 레이저, 칩, 임플란트.', ig: '인스타그램' }
};
const ORDER = ['es', 'ca', 'en', 'ko'], LABEL = { es: 'ES', ca: 'CA', en: 'EN', ko: '한' };
let lang = (() => { const s = (navigator.languages && navigator.languages[0] || navigator.language || 'es').toLowerCase(); return s.startsWith('ca') ? 'ca' : s.startsWith('en') ? 'en' : s.startsWith('ko') ? 'ko' : s.startsWith('es') ? 'es' : 'en'; })();
function paint() { const t = T[lang]; document.documentElement.lang = lang; $('#tag').textContent = t.tag; $('#ig-l').textContent = '@chong_inkhunter'; $('#ig').dataset.k = t.ig; lngB.textContent = LABEL[lang]; }
$('#tel').href = ['https://', 'wa.me/', '34619', '969686'].join('');
$('#ig').href = ['https://', 'instagram.com/', 'chong_inkhunter'].join('');
lngB.onclick = () => { lang = ORDER[(ORDER.indexOf(lang) + 1) % ORDER.length]; paint(); };

/* ---------- audio sintetizado (sin ficheros, sin música) ---------- */
let AC = null, master = null, soundOn = true, fired = new Set();
function initAudio() {
  if (AC) return;
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  AC = new C(); master = AC.createGain(); master.gain.value = 0.9;
  const comp = AC.createDynamicsCompressor(); master.connect(comp); comp.connect(AC.destination);
}
function noiseBuf(d) { const b = AC.createBuffer(1, Math.ceil(AC.sampleRate * d), AC.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; return b; }
function env(g, t, a, peak, d) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function tone(f0, f1, a, d, peak, type = 'sine', t = AC.currentTime) {
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + a + d);
  env(g, t, a, peak, d); o.connect(g); g.connect(master); o.start(t); o.stop(t + a + d + 0.05);
}
function noise(f0, f1, q, a, d, peak, type = 'bandpass', t = AC.currentTime) {
  const s = AC.createBufferSource(); s.buffer = noiseBuf(a + d + 0.1);
  const fl = AC.createBiquadFilter(); fl.type = type; fl.Q.value = q;
  fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + a + d);
  const g = AC.createGain(); env(g, t, a, peak, d); s.connect(fl); fl.connect(g); g.connect(master); s.start(t); s.stop(t + a + d + 0.1);
}
const click = (p = 1) => { noise(5200, 2600, 6, .001, .05, .5 * p, 'bandpass'); tone(1900, 700, .001, .07, .16 * p, 'square'); tone(180, 90, .001, .09, .3 * p, 'triangle'); };
const CUES = [
  [0.05, () => { tone(46, 98, .9, .7, .5); noise(300, 1600, 1.2, .8, .6, .05); }],
  [0.6, () => { noise(700, 2400, 5, 1.0, 1.4, .07); tone(220, 340, 1.2, 1.2, .04, 'sawtooth'); }],
  [2.4, () => { noise(400, 3800, 2.2, .7, .5, .09, 'bandpass'); }],
  [3.3, () => { click(.9); }],
  [3.9, () => { click(1.2); tone(90, 70, .002, .4, .35, 'sine'); noise(8000, 3000, 1, .002, .14, .22, 'highpass'); }],
  [3.96, () => { tone(120, 1800, .45, .15, .09, 'sawtooth'); }],
  [4.85, () => { tone(70, 32, .004, .9, .9, 'sine'); noise(160, 60, .7, .004, .6, .5, 'lowpass'); }],
  [4.9, () => { for (let i = 0; i < 7; i++) noise(2500 + Math.random() * 5000, 800, 4, .001, .05, .12, 'bandpass', AC.currentTime + i * .11); }],
  ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => [6.9 + i * .17, () => { click(.55); tone(900 + i * 70, 300, .001, .12, .06, 'square'); }]),
  [8.9, () => { tone(520, 1040, .02, .9, .06, 'sine'); tone(780, 1560, .02, .9, .035, 'sine'); }]
];
function setSound(on) {
  soundOn = on; snd.dataset.on = on ? '1' : '0';
  if (master) master.gain.value = on ? .9 : 0;
  if (on && AC && AC.state === 'suspended') AC.resume().catch(() => {});
}
snd.onclick = () => { initAudio(); setSound(!(snd.dataset.on === '1')); };
const unlock = () => { initAudio(); if (AC && AC.state === 'suspended') AC.resume().then(() => setSound(true)).catch(() => {}); };
['pointerdown', 'touchstart', 'keydown'].forEach(e => window.addEventListener(e, unlock, { once: false, passive: true }));
function runCues(t) {
  if (!AC || AC.state !== 'running' || !soundOn) return;
  CUES.forEach((c, i) => { if (t >= c[0] && t < c[0] + 0.6 && !fired.has(i)) { fired.add(i); c[1](); } });
}

/* ---------- vídeo + capas HTML ---------- */
let chipFx = false, flashed = false, fl1 = false, fl2 = false, fl3 = false, cardOn = false, running = false;
function frame() {
  if (!running) return;
  const t = vid.currentTime || 0;
  $('#t-clock').textContent = (t < 10 ? '0' : '') + t.toFixed(1).padStart(4, '0');
  runCues(t);
  const g = (t > 4.85 && t < 5.5) || (t > 6.9 && t < 7.4) || (t > 8.3 && t < 8.55);
  stage.classList.toggle('glitch', g);
  stage.classList.toggle('turn', (t > 0.4 && t < 2.2) || (t > 4.5 && t < 5.2));
  stage.classList.toggle('zoom', t > 4.85 && t < 6.2);
  const p = Math.min(1, t / END); stage.style.setProperty('--p', p.toFixed(3));
  if (!fl1 && t >= 3.9) { fl1 = true; pulse(); }
  if (!chipFx && t >= 4.15) { chipFx = true; stage.classList.remove('chip'); void stage.offsetWidth; stage.classList.add('chip'); setTimeout(() => stage.classList.remove('chip'), 1700); }
  if (!fl2 && t >= 4.9) { fl2 = true; pulse(); }
  if (!fl3 && t >= 7.0) { fl3 = true; pulse(); }
  if (!flashed && t >= 7.35) { flashed = true; pulse(); stage.classList.add('logo'); }
  if (!cardOn && t >= CARD_AT) { cardOn = true; card.classList.add('in'); }
  if (t >= END - .05) { vid.pause(); if (!stage.classList.contains('settled')) { stage.classList.add('settled'); setTimeout(() => stage.classList.add('alive'), 400); } }
  requestAnimationFrame(frame);
}
function pulse() { flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go'); }
function reset() { chipFx = false; stage.classList.remove('chip', 'alive', 'touch'); flashed = false; fl1 = fl2 = fl3 = false; stage.classList.remove('logo', 'turn', 'zoom'); cardOn = false; fired.clear(); card.classList.remove('in'); flash.classList.remove('go'); stage.classList.remove('settled', 'glitch'); }
function start() {
  reset(); stage.classList.add('on'); vid.currentTime = 0;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { vid.currentTime = END - .1; vid.addEventListener('seeked', () => { cardOn = true; card.classList.add('in'); stage.classList.add('settled', 'alive'); }, { once: true }); return; }
  const p = vid.play(); running = true; requestAnimationFrame(frame);
  if (p && p.catch) p.catch(() => { go.hidden = false; });
}
go.onclick = () => { go.hidden = true; unlock(); vid.play(); };
repB.onclick = () => { unlock(); start(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) vid.pause(); else if (!stage.classList.contains('settled')) vid.play().catch(() => {}); });
const par = e => { const x = ((e.clientX ?? (e.touches && e.touches[0].clientX) ?? innerWidth / 2) / innerWidth - .5), y = ((e.clientY ?? (e.touches && e.touches[0].clientY) ?? innerHeight / 2) / innerHeight - .5); stage.style.setProperty('--mx', x.toFixed(3)); stage.style.setProperty('--my', y.toFixed(3)); };
window.addEventListener('pointermove', par, { passive: true }); window.addEventListener('touchmove', par, { passive: true });

/* ---------- mirada: la máscara sigue el dedo ---------- */
let lx = 0, ly = 0, tx = 0, ty = 0, touching = false, lastT = 0, rafL = 0;
const eL = $('#eyeL'), eR = $('#eyeR');
function lookTo(e) {
  const p = (e.touches && e.touches[0]) || e;
  tx = (p.clientX / innerWidth - .5) * 2; ty = (p.clientY / innerHeight - .5) * 2;
  touching = true; lastT = performance.now(); stage.classList.add('touch');
  if (!rafL) rafL = requestAnimationFrame(look);
}
function look() {
  if (touching && performance.now() - lastT > 1600) { touching = false; stage.classList.remove('touch'); tx = ty = 0; }
  lx += (tx - lx) * .12; ly += (ty - ly) * .12;
  stage.style.setProperty('--lx', lx.toFixed(3)); stage.style.setProperty('--ly', ly.toFixed(3));
  const tr = 'translate(' + (lx * 16).toFixed(1) + 'px,' + (ly * 10).toFixed(1) + 'px)';
  eL.style.transform = tr; eR.style.transform = tr;
  rafL = (touching || Math.abs(lx) + Math.abs(ly) > .003) ? requestAnimationFrame(look) : 0;
}
['pointerdown', 'pointermove', 'touchmove'].forEach(n => window.addEventListener(n, e => { if (stage.classList.contains('alive')) lookTo(e); }, { passive: true }));
paint();
initAudio(); if (AC && AC.state !== 'running') { snd.dataset.on = '0'; AC.addEventListener && AC.addEventListener('statechange', () => { if (AC.state === 'running') setSound(true); }); } else if (AC) snd.dataset.on = '1';
if (vid.readyState >= 2) start(); else { vid.addEventListener('loadeddata', start, { once: true }); vid.load(); }
})();
