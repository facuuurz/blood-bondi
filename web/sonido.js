// Todo el sonido, sintetizado en el momento: motor, calle, lluvia, golpes, voces y tres radios con música propia.
import { A, alCambiar } from './ajustes.js';
let ac, canal = {}, mudo = false, m = null, ruidoB, pique = 0, paso = 0, cambio = 0, aire = 0, guino = 0, escobilla = 0, vAntes = 0, ult = {}, vivo = false;
const VOL = { motor: 'vMotor', efectos: 'vEfectos', radio: 'vRadio' };
export const EMISORAS = ['cumbia', 'tango', 'rock', 'apagada'];

export function prender() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C();
  const cp = ac.createDynamicsCompressor(); cp.threshold.value = -16; cp.ratio.value = 5; cp.connect(ac.destination); canal.general = ac.createGain(); canal.general.connect(cp);
  for (const k in VOL) { canal[k] = ac.createGain(); canal[k].connect(canal.general); }
  // La radio suena por un parlante chico, arriba del chofer.
  const pa = ac.createBiquadFilter(), pb = ac.createBiquadFilter(); pa.type = 'highpass'; pa.frequency.value = 170; pb.type = 'lowpass'; pb.frequency.value = 5200; pa.connect(pb); pb.connect(canal.radio); canal.parlante = pa;
  ruidoB = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = ruidoB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const osc = (t, k) => { const o = ac.createOscillator(); o.type = t; o.connect(k); o.start(); return o; }, filtro = (t, f, q = .7) => { const b = ac.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; return b; }, gan = (v, a) => { const g = ac.createGain(); g.gain.value = v; g.connect(a); return g; };
  const lazo = (f, a) => { const s = ac.createBufferSource(); s.buffer = ruidoB; s.loop = true; const g = gan(0, a); s.connect(f); f.connect(g); s.start(0, Math.random()); return g; };
  // Motor: tres tonos del ciclo diésel, el golpeteo y el ruido de admisión.
  const g = gan(0, canal.motor), f = filtro('lowpass', 240, .9); f.connect(g); const golpe = ac.createGain(); golpe.gain.value = .5; golpe.connect(f); const lfo = osc('square', gan(.32, golpe.gain));
  m = { g, f, lfo, o: [osc('sawtooth', golpe), osc('square', golpe), osc('triangle', f)], adm: lazo(filtro('bandpass', 900, .8), canal.motor), rueda: lazo(filtro('lowpass', 420), canal.motor), agua: lazo(filtro('highpass', 2600), canal.motor),
    lluvia: lazo(filtro('highpass', 1700), canal.efectos), techo: lazo(filtro('bandpass', 420, .6), canal.efectos), calle: lazo(filtro('lowpass', 260), canal.efectos), chirrido: lazo(filtro('bandpass', 1250, 7), canal.efectos) };
  pique = ac.currentTime + .3; volumenes();
}
export function volumenes() { if (!ac) return; const t = ac.currentTime; canal.general.gain.setTargetAtTime(mudo ? 0 : A.vGeneral, t, .03); for (const k in VOL) canal[k].gain.setTargetAtTime(A[VOL[k]], t, .03); }
alCambiar(k => { if (k === '*' || /^v[A-Z]|emisora/.test(k)) volumenes(); if (k === 'hablar' && !A.hablar) callar(); });
export const silenciar = v => { mudo = v; volumenes(); if (v) callar(); }, estaMudo = () => mudo;
export const dormir = v => { if (ac) v ? ac.suspend() : ac.resume(); if (v) callar(); };

const sale = (c, pan) => { if (!pan || !ac.createStereoPanner) return canal[c]; const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(canal[c]); return p; };
function nota(f, t, d, v, { tipo = 'triangle', f2, a = .008, c = 'efectos', pan, corte } = {}) { const o = ac.createOscillator(), g = ac.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + d); let s = o; if (corte) { const q = ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = corte; o.connect(q); s = q; } s.connect(g); g.connect(c === 'radio' ? canal.parlante : sale(c, pan)); o.start(t); o.stop(t + d + .02); }
function soplo(t, d, v, fr, { q = 1, tipo = 'bandpass', c = 'efectos', pan, a = 0 } = {}) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = ruidoB; f.type = tipo; f.frequency.value = fr; f.Q.value = q; if (a) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); } else g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(f); f.connect(g); g.connect(c === 'radio' ? canal.parlante : sale(c, pan)); s.start(t, Math.random()); s.stop(t + d); }
export const bocina = () => { if (!ac) return; const t = ac.currentTime; for (const f of [185, 233, 277]) nota(f, t, .55, .085, { tipo: 'sawtooth', a: .02, corte: 1700 }); };
const bocinazo = pan => { const t = ac.currentTime, f = 330 + Math.random() * 130, n = Math.random() < .4 ? 2 : 1; for (let i = 0; i < n; i++) for (const k of [1, 1.26]) nota(f * k, t + i * .24, n > 1 ? .18 : .5, .05, { tipo: 'sawtooth', pan, corte: 2400 }); };
export const festejo = k => { if (!ac) return; const t = ac.currentTime, e = { 1: [72, 76, 79, 84], 2: [72, 79], 3: [84], 4: [67, 74], 5: [76, 79], logro: [67, 72, 76, 79, 84], tic: [76] }[k] ?? [72]; e.forEach((n, i) => nota(hz(n), t + i * .075, .26, .07, { tipo: 'triangle' })); };

// ── Radio ──
const hz = n => 440 * 2 ** ((n - 69) / 12), R = { c: 'radio' };
const CB = [45, 52, 57, 52, 43, 50, 55, 50, 41, 48, 53, 48, 40, 47, 52, 56], CM = [69, 0, 72, 76, 0, 74, 72, 0, 71, 0, 74, 79, 0, 77, 74, 0, 69, 0, 72, 77, 0, 76, 72, 0, 71, 68, 71, 76, 0, 74, 71, 0];
const TA = [[38, 62, 65, 69], [38, 62, 65, 69], [43, 62, 67, 70], [45, 61, 64, 67], [38, 62, 65, 69], [46, 62, 65, 70], [45, 61, 64, 67], [38, 62, 65, 69]], TM = [74, 0, 73, 74, 77, 0, 76, 74, 69, 0, 0, 68, 69, 0, 0, 0, 70, 0, 69, 70, 74, 0, 72, 70, 69, 0, 67, 65, 64, 0, 61, 0, 74, 77, 0, 81, 79, 0, 77, 76, 77, 0, 74, 0, 70, 0, 69, 70, 73, 0, 76, 0, 79, 77, 76, 73, 74, 0, 0, 69, 74, 0, 0, 0];
const RA = [40, 40, 43, 45, 40, 40, 38, 43], RM = [0, 0, 64, 67, 69, 0, 67, 64, 0, 0, 64, 67, 71, 69, 67, 0, 0, 0, 67, 69, 71, 0, 74, 71, 69, 67, 64, 0, 62, 64, 0, 0];
const TEMAS = {
  cumbia: [.158, (s, p) => { soplo(p, s % 4 === 0 ? .11 : .045, s % 4 === 0 ? .05 : .028, 5200, { q: 3, ...R }); const g = s % 64; if (g % 4 === 2) nota(hz(CB[(g >> 2) % 16]), p, .24, .15, R); if (g % 8 === 0) nota(105, p, .16, .18, { tipo: 'sine', f2: 48, ...R }); if (g % 8 === 6) soplo(p, .08, .05, 1700, { q: 2, ...R }); if (g % 4 > 1) { const r = [57, 55, 53, 52][(g >> 4) % 4]; for (const k of [12, r === 57 ? 15 : 16, 19]) nota(hz(r + k), p, .09, .02, { tipo: 'square', ...R }); } const n = CM[(g >> 1) % 32]; if (n && g % 2 === 0 && (s >> 6) % 2) nota(hz(n), p, .2, .04, { tipo: 'square', ...R }); }],
  tango: [.235, (s, p) => { const g = s % 64, a = TA[g >> 3]; if (g % 2 === 0) { nota(hz(a[0] + (g % 4 ? 7 : 0)), p, .30, .20, { a: .012, ...R }); for (const n of a.slice(1)) nota(hz(n), p, .15, .030, { tipo: 'sawtooth', corte: 1500, ...R }); } if (g % 8 === 7) { nota(hz(a[0] - 3), p, .22, .10, { f2: hz(a[0]), ...R }); } if ((s >> 6) % 3) { const n = TM[g]; if (n) { let l = 1; while (l < 4 && !TM[(g + l) % 64]) l++; for (const k of [.997, 1.004]) nota(hz(n) * k, p, .235 * l + .1, .045, { tipo: 'sawtooth', a: .03, corte: 2300, ...R }); } } }],
  rock: [.118, (s, p) => { const g = s % 64, r = RA[g >> 3]; if (g % 8 === 0 || g % 16 === 10) nota(120, p, .17, .26, { tipo: 'sine', f2: 42, ...R }); if (g % 8 === 4) { soplo(p, .16, .16, 1900, { q: .7, ...R }); nota(190, p, .09, .09, { f2: 120, ...R }); } if (g % 2 === 0) { soplo(p, .04, .035, 8000, { q: 1, tipo: 'highpass', ...R }); nota(hz(r), p, .2, .15, { tipo: 'sawtooth', corte: 500, ...R }); } if (g % 8 === 0 || g % 8 === 3 || g % 8 === 6) for (const k of [12, 19, 24]) nota(hz(r + k), p, .28, .034, { tipo: 'square', corte: 1900, ...R }); const n = RM[(g >> 1) % 32]; if (n && g % 2 === 0 && (s >> 6) % 2) for (const k of [1, 1.005]) nota(hz(n) * k, p, .26, .034, { tipo: 'sawtooth', corte: 2800, ...R }); }],
};
function radio() { const T = TEMAS[A.emisora]; if (!T || !A.vRadio) { pique = ac.currentTime + .1; return; } if (pique < ac.currentTime - 1) pique = ac.currentTime + .05; while (pique < ac.currentTime + .25) { T[1](paso, pique); paso++; pique += T[0]; } }

// ── Voces del navegador ──
let voz = null; const elegir = () => { try { const v = speechSynthesis.getVoices(); voz = v.find(x => /es[-_]AR/i.test(x.lang)) || v.find(x => /es[-_](419|UY|MX|US|CO|CL)/i.test(x.lang)) || v.find(x => /^es/i.test(x.lang)) || null; } catch { } };
try { elegir(); speechSynthesis.onvoiceschanged = elegir; } catch { }
const callar = () => { try { speechSynthesis.cancel(); } catch { } };
export function decir(x, grita) { const v = A.vGeneral * A.vVoces; if (mudo || !A.hablar || !voz || v <= 0) return; try { if (speechSynthesis.speaking) { if (!grita) return; callar(); } const u = new SpeechSynthesisUtterance(x.replace(/[¡¿]/g, '')); u.voice = voz; u.lang = voz.lang; u.rate = grita ? 1.22 : 1.05; u.pitch = .7 + Math.random() * .75; u.volume = Math.min(1, v * (grita ? 1.25 : .9)); speechSynthesis.speak(u); } catch { } }

/** De qué lado viene algo que está en (x, y) del mapa: -1 izquierda, 1 derecha. */
const lado = (h, x, y) => { const dx = x - h[31], dy = y - h[32], l = Math.hypot(dx, dy) || 1; return Math.max(-1, Math.min(1, (-dx * Math.sin(h[34]) + dy * Math.cos(h[34])) / l)) * .85; };
const ultimoGlobo = (h, tipos) => { let b = null, v = 0; for (let k = 0; k < 6; k++) { const o = 40 + k * 8; if (h[o + 3] > v && tipos.includes(h[o + 4]) && !h[o + 6]) { v = h[o + 3]; b = o; } } return b == null ? 0 : lado(h, h[b], h[b + 1]); };
export const olvidar = () => { ult = {}; };

/** Una vez por cuadro. `h` es el tablero, `gas` lo que se acelera y `c` el clima, la cámara y si se está jugando. */
export function sonar(h, gas, c, dt) {
  const nuevo = k => { const a = ult[k] ?? h[k], r = h[k] !== a; ult[k] = h[k]; return r; }, e = { choque: nuevo(12), timbre: nuevo(14), boc: nuevo(15), sube: nuevo(16), puerta: nuevo(17) };
  if (!ac || ac.state !== 'running') return; const t = ac.currentTime, v = Math.abs(h[5]), j = c.jugando, ad = c.cam === 0 ? 1 : .8, set = (g, x, k = .1) => g.gain.setTargetAtTime(x, t, k);
  // Caja de cuatro marchas.
  const top = [4.2, 8.6, 13, 19], mar = v < top[0] ? 0 : v < top[1] ? 1 : v < top[2] ? 2 : 3, b = mar ? top[mar - 1] : 0, r = (v - b) / (top[mar] - b); if (mar !== m.mar) { if (m.mar != null && mar > m.mar) { cambio = .22; if (j) soplo(t, .16, .05, 1500, { q: .6 }); } m.mar = mar; } cambio = Math.max(0, cambio - dt);
  const rpm = (mar ? .42 : .26) + r * (mar ? .5 : .62) + gas * .05, f = 24 + rpm * 74, carga = cambio > 0 ? 0 : gas;
  m.o[0].frequency.setTargetAtTime(f, t, .06); m.o[1].frequency.setTargetAtTime(f * .501, t, .06); m.o[2].frequency.setTargetAtTime(f * 2.01, t, .06); m.lfo.frequency.setTargetAtTime(f / 3, t, .06); m.f.frequency.setTargetAtTime(170 + rpm * 420 + carga * 330, t, .08);
  set(m.g, (j ? .13 + carga * .08 : .025) * ad); set(m.adm, j ? (rpm * .018 + carga * .03) * ad : 0); set(m.rueda, Math.min(v / 18, 1) * (j ? .15 : .03)); set(m.agua, c.mojado && j ? Math.min(v / 14, 1) * .07 : 0);
  set(m.lluvia, c.lluvia ? (j ? .045 : .02) : 0, .4); set(m.techo, c.lluvia && j && c.cam === 0 ? .16 : 0, .3); set(m.calle, j ? .10 : .05, .5); set(m.chirrido, j && h[111] ? (c.mojado ? .05 : .16) * Math.min(v / 9, 1) : 0, .05);
  if (!j) return;
  // El aire de los frenos al quedar parado.
  aire -= dt; if (v < .25 && vAntes >= .25 && aire <= 0) { aire = 2.5; soplo(t, .5, .13, 3400, { q: .6, a: .02 }); } vAntes = v;
  if (e.choque) { const k = Math.min(h[11] / 8, 1), p = ultimoGlobo(h, [1]); soplo(t, .35 + k * .4, .35 + k * .5, 700, { q: .6, tipo: 'lowpass' }); nota(90, t, .3, .4, { tipo: 'square', f2: 34 }); for (let i = 0; i < 6; i++) soplo(t + .04 + i * .05, .14, .10 * k, 3800 + i * 700, { q: 5, pan: p }); }
  if (e.timbre) { nota(1320, t, .5, .12, { tipo: 'sine' }); nota(1050, t + .16, .6, .12, { tipo: 'sine' }); } if (e.boc) bocinazo(ultimoGlobo(h, [10])); if (e.sube) nota(1760, t, .09, .05, { tipo: 'square' });
  if (e.puerta) { soplo(t, .55, .16, 2600, { q: .7, pan: .5 }); nota(150, t + .42, .08, .12, { tipo: 'square', f2: 80, pan: .5 }); }
  const gi = Math.abs(h[37]) > .45 || h[33] ? Math.floor(c.reloj * 2.6) % 2 : 0; if (gi !== guino) { guino = gi; if (c.cam === 0) nota(gi ? 1500 : 1150, t, .025, .05, { tipo: 'square' }); }
  if (c.lluvia && c.cam === 0) { const q = Math.floor(c.reloj / .75); if (q !== escobilla) { escobilla = q; soplo(t, .55, .03, 700, { q: 1.4, a: .18 }); } }
  if (Math.random() < dt * .035) bocinazo(Math.random() * 1.6 - .8);
  radio();
}
