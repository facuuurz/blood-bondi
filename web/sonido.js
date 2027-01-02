// Todo el sonido, sintetizado en el momento: motor, calle, lluvia, golpes, voces y tres radios con música propia.
import { A, alCambiar } from './ajustes.js';
import { huella, MUJERES } from './textos.js';
import { GRABADAS } from './grabadas.js';
let ac, canal = {}, mudo = false, m = null, ruidoB, pique = 0, paso = 0, cambio = 0, aire = 0, guino = 0, escobilla = 0, vAntes = 0, ult = {}, vivo = false;
const VOL = { motor: 'vMotor', efectos: 'vEfectos', radio: 'vRadio', voces: 'vVoces' };
export const EMISORAS = ['cumbia', 'tango', 'rock', 'apagada'];

// El iPhone calla la web cuando está en silencio, salvo que la página avise que reproduce audio. Los más viejos lo entienden si hay un audio mudo sonando.
let despierto = false, mudito = null; const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || /Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
function parlante(si) {
  despierto = si; try { if (navigator.audioSession) { navigator.audioSession.type = si ? 'playback' : 'auto'; return; } } catch { } if (!IOS) return;
  if (!mudito) { if (!si) return; const n = 4000, b = new DataView(new ArrayBuffer(44 + n)), t = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))); t(0, 'RIFF'); b.setUint32(4, 36 + n, true); t(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 8000, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); t(36, 'data'); b.setUint32(40, n, true); for (let i = 0; i < n; i++) b.setUint8(44 + i, 128); mudito = new Audio(URL.createObjectURL(new Blob([b.buffer], { type: 'audio/wav' }))); mudito.loop = true; mudito.setAttribute('playsinline', ''); }
  si ? mudito.play().catch(() => { }) : mudito.pause();
}
/** Si el teléfono dejó el sonido dormido, cualquier toque lo despierta. */
for (const e of ['touchend', 'pointerup', 'click', 'keydown']) addEventListener(e, () => { if (!despierto || !ac || ac.state === 'running') return; ac.resume().catch(() => { }); if (mudito?.paused) mudito.play().catch(() => { }); }, { capture: true, passive: true });
export function prender() {
  parlante(true); if (ac) { if (ac.state !== 'running') ac.resume(); return; }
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
export const dormir = v => { if (v) { bocina(false); callar(); } if (!ac) return; parlante(!v); v ? ac.suspend() : ac.resume().catch(() => { }); };

const sale = (c, pan) => { if (c === 'fiesta') return esc.fiesta.g; if (!pan || !ac.createStereoPanner) return canal[c]; const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(canal[c]); return p; };
function nota(f, t, d, v, { tipo = 'triangle', f2, a = .008, c = 'efectos', pan, corte } = {}) { const o = ac.createOscillator(), g = ac.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + d); let s = o; if (corte) { const q = ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = corte; o.connect(q); s = q; } s.connect(g); g.connect(c === 'radio' ? canal.parlante : sale(c, pan)); o.start(t); o.stop(t + d + .02); }
function soplo(t, d, v, fr, { q = 1, tipo = 'bandpass', c = 'efectos', pan, a = 0 } = {}) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = ruidoB; f.type = tipo; f.frequency.value = fr; f.Q.value = q; if (a) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); } else g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(f); f.connect(g); g.connect(c === 'radio' ? canal.parlante : sale(c, pan)); s.start(t, Math.random()); s.stop(t + d); }
/** Bocina de aire: dos cornetas que arrancan flojas de presión y suenan mientras se aprieta. */
let corneta = null;
export function bocina(si = true) {
  if (!ac || ac.state !== 'running') return; const t = ac.currentTime;
  if (!si) { if (!corneta) return; const { g, o } = corneta; corneta = null; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .035); for (const x of o) { x.frequency?.setTargetAtTime(x.frequency.value * .93, t, .05); x.stop(t + .3); } soplo(t, .22, .05, 2600, { q: .6 }); return; } if (corneta) return;
  const g = ac.createGain(), ws = ac.createWaveShaper(), cu = new Float32Array(257); for (let i = 0; i < 257; i++) { const x = i / 128 - 1; cu[i] = Math.tanh(x * 3.2); } ws.curve = cu; const o = [], f1 = ac.createBiquadFilter(), f2 = ac.createBiquadFilter(), hp = ac.createBiquadFilter(), mz = ac.createGain(); f1.type = f2.type = 'peaking'; f1.frequency.value = 820; f1.gain.value = 9; f1.Q.value = 1.3; f2.frequency.value = 2100; f2.gain.value = 7; f2.Q.value = 1.6; hp.type = 'highpass'; hp.frequency.value = 190; mz.gain.value = .34;
  for (const [h, v] of [[233, 1], [294, .9], [349, .75]]) for (const d of [-3, 4]) { const x = ac.createOscillator(), k = ac.createGain(); x.type = 'sawtooth'; x.detune.value = d; x.frequency.setValueAtTime(h * .86, t); x.frequency.exponentialRampToValueAtTime(h, t + .09); k.gain.value = v * .3; x.connect(k); k.connect(mz); x.start(t); o.push(x); }
  const vib = ac.createOscillator(), vg = ac.createGain(); vib.frequency.value = 6.3; vg.gain.value = 1.6; vib.connect(vg); o.forEach(x => vg.connect(x.frequency)); vib.start(t); o.push(vib); const s = ac.createBufferSource(), sg = ac.createGain(), sf = ac.createBiquadFilter(); s.buffer = ruidoB; s.loop = true; sf.type = 'bandpass'; sf.frequency.value = 1500; sg.gain.value = .05; s.connect(sf); sf.connect(sg); sg.connect(g); s.start(t); o.push(s);
  mz.connect(ws); ws.connect(f1); f1.connect(f2); f2.connect(hp); hp.connect(g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.30, t + .05); g.gain.setTargetAtTime(.24, t + .08, .1); g.connect(canal.efectos); corneta = { g, o };
}
/** Dos toques cortos de un compañero que viene de frente. */
export function saludo() { if (!ac || ac.state !== 'running') return; const t = ac.currentTime + .05; for (const [d, l] of [[0, .13], [.2, .3]]) for (const f of [262, 330, 392]) nota(f, t + d, l, .05, { tipo: 'sawtooth', a: .02, corte: 2200, pan: -.45 }); }
/** El timbre de bajada: la campanilla eléctrica de arriba de la puerta. */
const timbre = () => { const t = ac.currentTime; for (let i = 0; i < 15; i++) for (const [f, v] of [[1870, .05], [2790, .034], [4310, .016]]) nota(f, t + i * .043, .16, v * (1 - i * .025), { tipo: 'sine', a: .002 }); };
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

// ── Voces grabadas ──
// Cada frase tiene un archivo en voces/f y otro en voces/m. Para poner una grabación propia, se reemplaza el archivo.
// Con dos tandas, los jóvenes y el obrero usan f2 y m2, y los demás f y m.
export const TANDAS = 2; const JOVENES = new Set([2, 3, 6, 8]), voz = q => (MUJERES.has(q) ? 'f' : 'm') + (TANDAS > 1 && JOVENES.has(q) ? 2 : '');
const voces = new Map(); let hablando = [];
const traer = (g, x) => { const k = `${g}/${huella(x)}`; if (!voces.has(k)) { if (voces.size > 140) voces.delete(voces.keys().next().value); voces.set(k, fetch(`voces/${k}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => ac.decodeAudioData(b)).catch(() => { voces.delete(k); return null; })); } return voces.get(k); };
const callar = () => { for (const v of hablando) try { v.s.stop(); } catch { } hablando = []; };
/** Dice una frase con la voz de esa persona. `quien` es el número de personaje, `pan` el costado y `lejos` los metros (0 si es adentro). */
export async function decir(x, { primero = false, grita = false, quien = 0, pan = 0, lejos = 0 } = {}) {
  if (!ac || mudo || !A.hablar || A.vGeneral * A.vVoces <= 0 || lejos > 45) return; const t0 = ac.currentTime; hablando = hablando.filter(v => v.fin > t0); if (primero) callar(); else if (hablando.length >= (grita ? 2 : 1)) { if (!grita) return; const v = hablando.shift(); try { v.s.stop(); } catch { } }
  const b = await traer(GRABADAS[huella(x)] ? 'x' : voz(quien), x); if (!b || mudo || ac.state !== 'running' || ac.currentTime - t0 > 1.2) return; const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime; s.buffer = b; s.playbackRate.value = [1, .97, 1.02, .98, .96, 1, 1.03, 1.01, 1.03, .99][quien % 10]; g.gain.value = (grita ? 1.25 : 1) * (lejos ? Math.min(1, 7 / (lejos + 2)) : .9);
  s.connect(g); if (lejos) { const e = ac.createBiquadFilter(); e.type = 'lowpass'; e.frequency.value = Math.max(1400, 9000 - lejos * 190); g.connect(e); const p = ac.createStereoPanner?.(); if (p) { p.pan.value = pan; e.connect(p); p.connect(canal.voces); } else e.connect(canal.voces); } else g.connect(canal.voces); s.start(); const d = b.duration / s.playbackRate.value; hablando.push({ s, fin: t + d }); bajaRadio = t + d;
}
let bajaRadio = 0;
/** Baja las frases de a poco mientras se juega, para que la primera vez no lleguen tarde. */
export async function precargar(l) { if (navigator.connection?.saveData) return; for (const x of l) for (const g of GRABADAS[huella(x)] ? ['x'] : TANDAS > 1 ? ['f', 'm', 'f2', 'm2'] : ['f', 'm']) { if (!vivo2) return; try { await fetch(`voces/${g}/${huella(x)}.mp3`, { priority: 'low' }).then(r => r.arrayBuffer()); } catch { } await new Promise(r => setTimeout(r, 40)); } } const vivo2 = true;

// ── Lo que se oye en la calle ──
let esc = null, tEsc = 0, golpe = 0;
/** `l` trae lo que está cerca: tipo, metros y costado. */
function escena(l, t) {
  esc ??= Object.fromEntries(['martillo', 'fiesta', 'bar'].map(k => { const g = ac.createGain(), p = ac.createStereoPanner?.(); g.gain.value = 0; if (p) { g.connect(p); p.connect(canal.efectos); } else g.connect(canal.efectos); const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = ruidoB; s.loop = true; f.type = 'bandpass'; f.frequency.value = k === 'martillo' ? 950 : 620; f.Q.value = k === 'bar' ? .7 : .9; const q = ac.createGain(); s.connect(f); f.connect(q); q.connect(g); s.start(0, Math.random()); if (k === 'martillo') { const o = ac.createOscillator(), z = ac.createGain(); o.type = 'square'; o.frequency.value = 17; z.gain.value = .5; q.gain.value = .5; o.connect(z); z.connect(q.gain); o.start(); } else if (k === 'bar') { const o = ac.createOscillator(), z = ac.createGain(); o.frequency.value = 3.1; z.gain.value = .35; q.gain.value = .6; o.connect(z); z.connect(q.gain); o.start(); } else q.gain.value = 0; return [k, { g, p }]; }));
  const V = { martillo: [.34, 45], fiesta: [.8, 60], bar: [.16, 26] }; for (const k in esc) { const e = l.filter(x => x.tipo === k).sort((a, b) => a.d - b.d)[0], [v, r] = V[k]; const x = e ? v * Math.max(0, 1 - e.d / r) ** 1.6 : 0; esc[k].v = x; esc[k].g.gain.setTargetAtTime(x, t, .2); if (e && esc[k].p) esc[k].p.pan.setTargetAtTime(e.pan, t, .2); }
  const m = l.find(x => x.tipo === 'bombos'); if (tEsc < t - 1) tEsc = t + .05; while (tEsc < t + .22) { const s = golpe++ % 16; if (esc.fiesta.v > .01) { const c = { c: 'fiesta' }; if (s % 4 === 0) nota(128, tEsc, .2, .55, { tipo: 'sine', f2: 44, ...c }); if (s % 4 === 2) soplo(tEsc, .05, .10, 7000, { tipo: 'highpass', ...c }); if (s % 2 === 0) nota([55, 55, 65.4, 49][(golpe >> 4) % 4] * (s % 8 === 6 ? 2 : 1), tEsc, .16, .26, { tipo: 'sawtooth', corte: 420, ...c }); if (s % 8 === 3 || s % 8 === 6) for (const k of [220, 277, 330]) nota(k, tEsc, .1, .05, { tipo: 'square', corte: 1700, ...c }); } if (m) { const k = Math.max(0, 1 - m.d / 75) ** 1.5; if ([0, 3, 6, 8, 10, 11, 14].includes(s)) nota(s % 8 === 0 ? 92 : 118, tEsc, .22, .5 * k, { tipo: 'sine', f2: 52, pan: m.pan }); if (s % 2 === 1) soplo(tEsc, .05, .07 * k, 3200, { q: 2, pan: m.pan }); } tEsc += .122; }
}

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
  if (e.timbre) timbre(); if (nuevo(118) && h[118]) { soplo(t, .22, .25, 1500, { q: .8 }); nota(320, t, .16, .2, { tipo: 'square', f2: 120 }); nota(840, t + .05, .1, .08, { tipo: 'triangle', f2: 400 }); } escena(c.escena ?? [], t); canal.radio.gain.setTargetAtTime(A.vRadio * (t < bajaRadio ? .38 : 1), t, .12); if (e.boc) bocinazo(ultimoGlobo(h, [10])); if (e.sube) nota(1760, t, .09, .05, { tipo: 'square' });
  if (e.puerta) { soplo(t, .55, .16, 2600, { q: .7, pan: .5 }); nota(150, t + .42, .08, .12, { tipo: 'square', f2: 80, pan: .5 }); }
  const gi = Math.abs(h[37]) > .45 || h[33] ? Math.floor(c.reloj * 2.6) % 2 : 0; if (gi !== guino) { guino = gi; if (c.cam === 0) nota(gi ? 1500 : 1150, t, .025, .05, { tipo: 'square' }); }
  if (c.lluvia && c.cam === 0) { const q = Math.floor(c.reloj / .75); if (q !== escobilla) { escobilla = q; soplo(t, .55, .03, 700, { q: 1.4, a: .18 }); } }
  if (Math.random() < dt * .035) bocinazo(Math.random() * 1.6 - .8);
  radio();
}
