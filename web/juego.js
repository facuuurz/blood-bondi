// La página: carga, menús, tablero y el ritmo del juego. Las reglas están en los archivos .blood; el dibujo, en motor.js.
import { bajar } from './bajar.js';
import { Motor, CALIDADES } from './motor.js';
import { armarGente } from './gente.js';
import { MAPA, OF, MODOS } from './memoria.js';
import { A, FABRICA, poner, alCambiar, deFabrica, extras, leer, guardar, MOVIL } from './ajustes.js';
import { t, traducir, frases, queja, num } from './textos.js';
import * as S from './sonido.js';
import { enchufar, leerMandos, joystick, mirada, soltar, temblar, nombreTecla, pedirInclinacion, conPad } from './controles.js';
import * as Pr from './progreso.js';
import { Ciudad } from './ciudad.js';
import { armarSucesos, ponerSucesos, punto } from './sucesos.js';
window.armarGente = armarGente;
const $ = i => document.getElementById(i), cv = $('c'), PASO = 1 / 60;
const el = (n, p = {}, ...h) => { const e = Object.assign(document.createElement(n), p); e.append(...h.filter(x => x != null)); return e; };
const svg = (d, c = 'ic', v = '0 0 24 24') => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', v); s.setAttribute('class', c); s.setAttribute('aria-hidden', 'true'); s.innerHTML = d; return s; };
const ESTRELLA = '<path d="M12 2.6l2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.1 1.1-6.5L2.6 9.5l6.5-.9z"/>', HECHO = '<path d="M4 12.5l5 5L20 6.5"/>', NO = '<path d="M6 6l12 12M18 6L6 18"/>', AUN = '<circle cx="12" cy="12" r="8"/>';
const estrellas = n => { const e = el('span', { className: 'est' }); e.setAttribute('role', 'img'); e.setAttribute('aria-label', t('estrellas', { n })); for (let i = 0; i < 3; i++) e.append(svg(ESTRELLA, i < n ? 'si' : '')); return e; };

let RAMALES = [], E, mem, G, F, U, mot, rec = null, puesto = '', puestoJ = '';
const MAPAS = {};
// Qué se está manejando: ramal, modo, hora, clima, semilla y, si es el del día, la fecha.
let viaje = { ramal: 0, modo: 'recorrido', hora: 'dia', clima: 'despejado' }, objs = [];
let cam = 1, jugando = false, enPausa = false, foto = false, listo = false, parado = false, tocando = false, acc = 0, antes = 0, salto = true, vistos = {}, vp = null, ult = {};
const elegido = Object.assign({ modo: 'recorrido', hora: 'auto', clima: 'despejado' }, leer('elegido', {}));
const GUIAS = { celeste: { fl: 0x35b6ff, css: '#2f9be8', listo: 0x3fe07a }, ambar: { fl: 0xffb000, css: '#e08a00', listo: 0x5b8cff }, magenta: { fl: 0xff3fd0, css: '#e0189f', listo: 0xffffff } };
const vistas = () => { if (!F || F.buffer !== mem.buffer) { F = new Float32Array(mem.buffer, G); U = new Uint32Array(mem.buffer, G); } };
const hud = () => { vistas(); return F.subarray(OF.hud.p, OF.hud.p + 256); };

// La chance es 0,00001 %: una vez cada diez millones de viajes se prende fuego el tuyo.
let fuegoP = null; function quemarse(si) { if (fuegoP) { mot.bus.remove(fuegoP); fuegoP = null; } if (!si) return; fuegoP = (mot.escena.tb ??= new mot.TramBondi(mot)).armar(0, 0, 0, true); mot.bus.add(fuegoP); setTimeout(() => jugando && avisar(t('tuFuego'), 7000), 6000); }

// ── Avisos ──
let avT, evT, avHasta = 0; const lector = x => { $('lector').textContent = x; };
function avisar(x, ms = 2200) { nCajas = 0; const a = $('aviso'); a.textContent = x; a.style.opacity = 1; lector(x); clearTimeout(avT); avT = setTimeout(() => a.style.opacity = 0, ms); avHasta = performance.now() + ms; }
function evento(x, mal) { const a = $('evento'); a.textContent = x; a.className = mal ? 'mal' : ''; salta(a, 'aparece'); a.style.opacity = 1; clearTimeout(evT); evT = setTimeout(() => a.style.opacity = 0, 1500); }
function tostada(x, ms = 4200) { const d = el('div', { textContent: x }); $('tostadas').append(d); setTimeout(() => d.remove(), ms); }

/** Ubica los avisos: entre el cartel y los botones si entran, y si no, abajo del cartel. */
function acomodar(W) { const i = document.querySelector('.izq').getBoundingClientRect(), d = $('derecha').getBoundingClientRect(), s = $('centro').style, g = d.left - i.right; if (!i.width) return; if (g >= 230) { s.left = (i.right + d.left) / 2 + 'px'; s.top = i.top + 'px'; s.maxWidth = g - 24 + 'px'; } else { s.left = (i.left + d.left - 8) / 2 + 'px'; s.top = i.bottom + 8 + 'px'; s.maxWidth = d.left - 8 - i.left + 'px'; } }
// ── Globos ──
const globos = [...Array(6)].map(() => { const d = el('div', { hidden: true }); $('globos').append(d); return d; }); let cajas = [], nCajas = 0, piso = 600;
const MANDA = new Set([1, 19, 20, 21, 24, 25, 26]), CHARLA = { poca: 3, normal: MOVIL ? 1 : .75, mucha: .2 };
/** Parte una frase larga en oraciones, para mostrar de a una mientras se dice. */
const partes = x => { if (x.length < 62) return [x]; const o = []; for (const q of x.match(/[^.!?]+[.!?]+\s*/g) ?? [x]) { if (o.length && (o.at(-1).length < 26 || q.trim().length < 14)) o[o.length - 1] += q; else o.push(q); } return o.map(q => q.trim()); };
const GRITA = new Set([0, 1, 2, 6, 8, 10, 15, 18, 21, 28, 29, 30, 31]), ENOJO = new Set([0, 1, 2, 6, 10, 18, 21, 30, 31]);
function dibujarGlobos(h, W, H) {
  if (nCajas++ % 20 === 0) { acomodar(W); piso = $('velo').getBoundingClientRect().top || H - 90; cajas = [document.querySelector('.izq'), $('derecha'), ...(+$('aviso').style.opacity || +$('evento').style.opacity ? [$('centro')] : [])].map(e => e.getBoundingClientRect()); }
  let adentro = 0; for (let k = 0; k < 6; k++) {
    const b = 40 + k * 8, d = globos[k], vida = h[b + 3]; if (!jugando || vida <= 0) { d.hidden = true; continue; }
    if (vistos[k] !== h[b + 7]) { vistos[k] = h[b + 7]; const quien = h[b + 5] / 1000 | 0, l = frases(h[b + 4], quien); if (!l.length) { h[b + 3] = 0; d.hidden = true; continue; } let i = h[b + 5] % 1000 % l.length; for (let q = 0; q < l.length && globos.some(g => g.frase === l[i] && !g.hidden); q++) i = (i + 1) % l.length; d.textContent = l[i]; d.frase = l[i]; d.partes = partes(l[i]); d.className = h[b + 6] ? 'adentro' : ENOJO.has(h[b + 4]) ? 'calle' : ''; const ex = h[b] - h[31], ey = h[b + 1] - h[32], le = Math.hypot(ex, ey) || 1; S.decir(l[i], { primero: MANDA.has(h[b + 4]), grita: GRITA.has(h[b + 4]), quien, lejos: h[b + 6] ? 0 : le, pan: h[b + 6] ? (k % 3 - 1) * .3 : Math.max(-.9, Math.min(.9, (-ex * Math.sin(h[34]) + ey * Math.cos(h[34])) / le)) }); }
    const dura = h[b + 4] === 24 ? 12 : 2.9, va = dura - vida; if (!A.globos || dura > 3 && va > d.frase.length / 14 + 1) { d.hidden = true; continue; }
    if (d.partes.length > 1) { let k2 = va * 14, n = 0; while (n < d.partes.length - 1 && k2 > d.partes[n].length) k2 -= d.partes[n++].length; if (d.textContent !== d.partes[n]) d.textContent = d.partes[n]; }
    d.hidden = false; const w = d.offsetWidth, hh = d.offsetHeight; let x, y;
    if (h[b + 6]) { x = W / 2 + (k % 2 ? 1 : -1) * W * .12; y = H * (cam === 0 ? .30 : .26) + adentro++ * (hh + 8); }
    else { const p = [h[b], h[b + 2] + .6, h[b + 1]], c = [0, 1, 3].map(r => vp[r] * p[0] + vp[4 + r] * p[1] + vp[8 + r] * p[2] + vp[12 + r]); if (c[2] > .5) { x = (c[0] / c[2] * .5 + .5) * W; y = (.5 - c[1] / c[2] * .5) * H - hh - 10; } else { x = c[0] > 0 ? W * .16 : W * .84; y = H * .46; } }
    x = Math.max(8, Math.min(W - w - 8, x - w / 2)); y = Math.max(8, y); for (const c of cajas) if (c.width && x < c.right + 8 && x + w > c.left - 8 && y < c.bottom + 8) y = c.bottom + 10; y = Math.min(piso - hh - 10, y);
    const s = Math.min(1, ((h[b + 4] === 24 ? 12 : 2.9) - vida) * 9) * Math.min(1, vida * 6); d.style.transform = `translate(${x}px,${y}px) scale(${s.toFixed(3)})`;
  }
}

// ── Tablero ──
let nm = 0; const viejoT = {}; const pon = (i, v) => { if (viejoT[i] !== v) { viejoT[i] = v; $(i).textContent = v; } };
/** Un saltito en la ficha cuando cambia algo que importa. */
const salta = (e, c = 'salta') => { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); };
let ptsV = 0;
const mmss = s => { const a = Math.abs(Math.round(s)); return (s < 0 ? '-' : '') + (a / 60 | 0) + ':' + String(a % 60).padStart(2, '0'); };
// Colores del mapa: todo en verdes, con las avenidas amarillas.
const COLORES = { fondo: '#3f9d5a', manzanas: ['#8fdc9b', '#7fd28d', '#9ce4a7'], verde: '#2f8a46', plaza: '#5dbb6d', agua: '#3aa0dc', calle: '#ffffff', avenida: '#ffe14a' };
const COLORES_N = { fondo: '#0f2b1b', manzanas: ['#1f5433', '#1b4c2e', '#245c39'], verde: '#123d22', plaza: '#2c6b40', agua: '#123f66', calle: '#9fc7ab', avenida: '#d9b23a' };
/** Junta los triángulos de una superficie en manzanas: las que comparten un vértice son la misma. */
function manzanas(c) { const P = c.v.length / 2, pa = new Int32Array(P).map((_, i) => i), ra = i => { while (pa[i] !== i) i = pa[i] = pa[pa[i]]; return i; }, igual = new Map(); for (let i = 0; i < P; i++) { const k = c.v[i * 2] + ',' + c.v[i * 2 + 1], o = igual.get(k); if (o == null) igual.set(k, i); else pa[ra(i)] = ra(o); } for (let i = 0; i < c.i.length; i += 3) { pa[ra(c.i[i + 1])] = ra(c.i[i]); pa[ra(c.i[i + 2])] = ra(c.i[i]); } const m = new Map(); for (let i = 0; i < c.i.length; i += 3) { const r = ra(c.i[i]); let p = m.get(r); if (!p) m.set(r, p = new Path2D); for (let j = 0; j < 3; j++) { const q = c.i[i + j] * 2; j ? p.lineTo(c.v[q], c.v[q + 1]) : p.moveTo(c.v[q], c.v[q + 1]); } p.closePath(); } return [...m.values()]; }
function pintarBarrio(x, d, fino, K = COLORES) {
  d.capas ??= { vereda: manzanas(d.vereda), pasto: manzanas(d.pasto), plazoleta: manzanas(d.plazoleta), agua: manzanas(d.agua) }; x.lineCap = x.lineJoin = 'round'; const capa = (l, c) => l.forEach((p, i) => { x.fillStyle = x.strokeStyle = Array.isArray(c) ? c[i * 7 % c.length] : c; x.lineWidth = fino * .5; x.fill(p); x.stroke(p); });
  capa(d.capas.agua, K.agua); capa(d.capas.vereda, K.manzanas); capa(d.capas.plazoleta, K.plaza); capa(d.capas.pasto, K.verde); for (const av of [0, 1]) for (const q of d.trazos) if ((q.w > 12.5) === !!av) { x.strokeStyle = av ? K.avenida : K.calle; x.lineWidth = Math.max(q.w * .8, fino * (av ? 1.5 : 1)); x.stroke(q.t); }
}
/** El plano del barrio con el recorrido se dibuja una sola vez por viaje; después solo se gira y se mueve. */
let plano = null;
function armarPlano() {
  const d = MAPAS[puesto], n = viaje.hora === 'noche', g = GUIAS[A.guia] ?? GUIAS.celeste; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < rec.p.length; i += 3) { x0 = Math.min(x0, rec.p[i]); x1 = Math.max(x1, rec.p[i]); y0 = Math.min(y0, rec.p[i + 1]); y1 = Math.max(y1, rec.p[i + 1]); } const b = 420; x0 -= b; y0 -= b; x1 += b; y1 += b;
  const k = Math.min(.62, (MOVIL ? 2600 : 4000) / Math.max(x1 - x0, y1 - y0)), c = plano?.c ?? document.createElement('canvas'); c.width = (x1 - x0) * k; c.height = (y1 - y0) * k; const x = c.getContext('2d'); x.fillStyle = (n ? COLORES_N : COLORES).fondo; x.fillRect(0, 0, c.width, c.height); x.scale(k, k); x.translate(-x0, -y0); x.lineCap = 'round'; x.lineJoin = 'round';
  const KC = n ? COLORES_N : COLORES; if (ciudad) for (const av of [0, 1]) for (const c of ciudad.enCaja(x0, y0, x1, y1)) { x.strokeStyle = av ? KC.avenida : KC.calle; x.lineWidth = av ? 12 : 7; x.stroke(ciudad.plano(c)[av]); } pintarBarrio(x, d, 4, KC); if (rec.desvio) { x.save(); x.strokeStyle = '#1d1726'; x.lineWidth = 7; x.setLineDash([10, 16]); x.beginPath(); for (let i = 0; i < rec.desvio.viejo.length; i += 3) x.lineTo(rec.desvio.viejo[i], rec.desvio.viejo[i + 1]); x.stroke(); x.restore(); } for (const [w, q] of [[19, '#fff'], [15, '#1d1726'], [9, g.css]]) { x.strokeStyle = q; x.lineWidth = w; x.stroke(rec.traza); } for (const s of suc.lista) { x.fillStyle = '#ff8a1e'; x.beginPath(); x.moveTo(s.x, s.y - 17); x.lineTo(s.x + 16, s.y + 12); x.lineTo(s.x - 16, s.y + 12); x.fill(); } plano = { c, k, x0, y0, x1, y1, rec, clave: viaje.hora + A.guia + !!ciudad };
}
function mapa(h) {
  if (plano?.rec !== rec || plano.clave !== viaje.hora + A.guia + !!ciudad) armarPlano(); const x = (mapa.x ??= $('map').getContext('2d')), k = .62, { c, x0, y0 } = plano; x.save(); x.fillStyle = viaje.hora === 'noche' ? COLORES_N.fondo : COLORES.fondo; x.fillRect(0, 0, 224, 300); x.translate(112, 205); x.rotate(-h[34] - Math.PI / 2); x.scale(k, k); x.translate(-h[31], -h[32]); x.drawImage(c, x0, y0, c.width / plano.k, c.height / plano.k);
  // Lejos del recorrido el plano ya dibujado no llega: se completan las calles en el momento.
  if (ciudad && (h[31] < x0 + 300 || h[32] < y0 + 300 || h[31] > plano.x1 - 300 || h[32] > plano.y1 - 300)) { const K = viaje.hora === 'noche' ? COLORES_N : COLORES; x.save(); x.lineCap = 'round'; for (const av of [0, 1]) for (const c of ciudad.enCaja(h[31] - 340, h[32] - 340, h[31] + 340, h[32] + 340)) { x.strokeStyle = av ? K.avenida : K.calle; x.lineWidth = av ? 12 : 7; x.stroke(ciudad.plano(c)[av]); } x.restore(); }
  for (let i = h[9]; i < rec.paradas.length; i++) { const p = rec.paradas[i]; x.fillStyle = i === h[9] ? '#cf2233' : '#1b3f93'; x.beginPath(); x.arc(p.x, p.y, i === h[9] ? 13 : 9, 0, 7); x.fill(); } x.restore();
  x.fillStyle = '#cf2233'; x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); x.roundRect(103, 187, 18, 38, 5); x.stroke(); x.fill();
}
const LUCES = [null, ['rojo', '#cf2233', 'M2 2h12v12H2z'], ['amarillo', '#c98a00', 'M8 1l7 13H1z'], ['verde', '#16803f', 'M8 1a7 7 0 1 0 .01 0z']];
function tablero(h) {
  const P = rec.paradas, k = Math.min(h[9], P.length - 1), d = Math.max(0, Math.round(h[10]));
  if (viejoT.prox !== P[k].n) { pon('prox', P[k].n); pon('prox0', t(k === P.length - 1 ? 'ultima' : 'proxima')); lector(`${t(k === P.length - 1 ? 'ultima' : 'proxima')}: ${P[k].n}`); }
  pon('dist', h[33] ? t(Math.abs(h[5]) < .7 ? 'subiendo' : 'frena') : d + ' m'); if (viejoT.nPas != null && viejoT.nPas !== h[2]) salta($('nPas').parentNode); if (viejoT.nPut != null && viejoT.nPut !== h[6]) salta($('nPut').parentNode, 'tiembla'); if (viejoT.mult != null && viejoT.mult !== '×' + (h[101] || 1)) salta($('cRacha')); pon('nPas', h[2]); pon('nPut', h[6]); pon('iPut', queja(h[6])); pon('vel', Math.round(Math.abs(h[5]) * 3.6)); ptsV = h[100] < ptsV || A.quieto ? h[100] : Math.min(h[100], ptsV + Math.max(3, (h[100] - ptsV) * .12)); pon('pts', num(ptsV)); pon('mult', '×' + (h[101] || 1)); pon('nRacha', h[102]); $('cRacha').classList.toggle('viva', h[101] > 1);
  if (viaje.modo !== 'paseo') { pon('reloj', h[1] >= 0 ? mmss(h[1]) : t('tardeR') + ' ' + mmss(-h[1])); $('cReloj').style.color = h[1] < 0 ? 'var(--rojo)' : ''; } $('bronca').lastElementChild.firstElementChild.style.transform = `scaleX(${h[3] / 100})`;
  const l = LUCES[h[109]];
  luzEnPantalla(h, l); colado(h); fuera(h); $('aro').setAttribute('transform', `rotate(${h[37] * 130} 50 50)`); if (nm++ % 3 === 0) mapa(h);
}
/** Lejos del recorrido: para qué lado queda y un botón para volver. */
let fueraDe = 0; function fuera(h) {
  const e = $('fuera'), va = h[21] > 45 && h[0] === 1; fueraDe = va ? fueraDe + 1 : 0; const ver = fueraDe > 90; if (e.hidden === ver) { e.hidden = !ver; nCajas = 0; if (ver) avisar(t('fuera1'), 2400); } if (!ver) return; const p = punto(rec.p, h[93]), a = Math.atan2(p.y - h[32], p.x - h[31]) - h[34]; $('fuFlecha').style.transform = `rotate(${a}rad)`; pon('fuD', `${Math.round(Math.hypot(p.x - h[31], p.y - h[32]) / 10) * 10} m`); const c = ciudad?.calle(h[31], h[32], 14); pon('fuC', c ? ciudad.nombres[c.q.n] + (c.q.lo ? ' ' + Math.floor(Math.min(c.q.lo, c.q.hi) / 100) * 100 : '') : '');
}
$('fuVolver').onclick = e => { e.currentTarget.blur(); E.back(G); vistas(); salto = true; cur.n = -1; copiar(); };
/** El semáforo que viene, grande y con lo que conviene hacer. */
function luzEnPantalla(h, l) {
  const e = $('luz'), va = !!l && h[110] < 90; if (e.hidden === va) { e.hidden = !va; nCajas = 0; } if (!va) return; const s = Math.ceil(h[116]), v = Math.max(Math.abs(h[5]), 4.5), k = l[0] === 'verde' ? h[110] / v < h[116] + 1 ? 'cruza' : 'noLlega' : l[0] === 'amarillo' ? h[110] < 7 ? 'cruza' : 'frenaYa' : h[110] / v > h[116] && h[116] < 6 ? 'yaAbre' : 'frenaYa';
  if (viejoT.luzG !== l[0]) { viejoT.luzG = l[0]; e.className = 'luz ' + l[0]; } pon('luzT', t(k)); pon('luzS', `${Math.round(h[110] / 5) * 5} m · ${s} s`);
}
/** Alguien subió sin pagar: el chofer decide. */
let qrAnt = 0; function colado(h) { const e = $('colado'), q = h[128] | 0, va = h[120] > 0 && q !== 2; if (va && viejoT.colK !== (q ? 1 : 0)) { viejoT.colK = q ? 1 : 0; const [p, a, b] = q ? ['qrT', 'qrPasa', 'qrOtra'] : ['coladoT', 'dejar', 'bajar']; e.querySelector('p').textContent = t(p); $('cSi').firstElementChild.textContent = t(a); $('cNo').firstElementChild.textContent = t(b); nCajas = 0; } if (h[131] !== qrAnt) { if (h[131] > qrAnt) avisar(t('qr' + h[129]), 2800); qrAnt = h[131]; } if (e.hidden === va) { e.hidden = !va; if (va) { S.festejo('tic'); lector(t(q ? 'qrT' : 'coladoT')); } } if (va) $('cBarra').style.transform = `scaleX(${Math.min(1, h[121] / (q ? 14 : 11))})`; }
const decidir = v => { if (jugando && hud()[128] > 0) { if (hud()[128] === 1) { E.fare(G, v); if (!v) avisar(t('qrPrueba'), 3600); } return; } if (jugando && hud()[120] > 0) { const q = hud()[122]; E.fare(G, v);
  // El que se queda abajo se despacha otra vez desde la vereda.
  if (!v) setTimeout(() => { if (!jugando) return; const h = hud(); let b = -1; for (let k = 0; k < 6; k++) if (h[44 + k * 8] === 21) b = 40 + k * 8; if (b > 0 && Math.hypot(h[b] - h[31], h[b + 1] - h[32]) < 40) E.remark(G, 21, h[b], h[b + 1], 2.3, 0, q); }, 2900); avisar(t(v ? 'coladoSi' : 'coladoNo'), 1600); } };
$('cSi').onclick = e => { decidir(1); e.currentTarget.blur(); }; $('cNo').onclick = e => { decidir(0); e.currentTarget.blur(); };

// ── La calle viva ──
let suc = { lista: [], gente: [], fiestas: [], bares: [] }, tCanto = 0, tCom = 0, tCalle = 6, tDesc = 25, ruidos = [], nRu = 0;
const COMENTA = { pozo: 12, caños: 12, asfalto: 12, marcha: 13, choque: 14, moto: 14, pelea: 15 };
/** El pasaje comenta lo que ve y la calle hace su ruido. */
let tSalu = 4, saludos = 0; function calleViva(h, dt) {
  // Control de horario: el reloj corre desde que arrancás. Se llega a tiempo manejando fino o salteando alguna parada.
  const C = suc.control; if (C && viaje.modo !== 'paseo' && h[0] === 1) { C.t ??= ((C.s - rec.paradas[0].s + 42) / 5.4 + C.m * 14) * MODOS[viaje.modo].tiempo * .84; if (!C.dicho) { C.dicho = 1; setTimeout(() => jugando && avisar(t('ctrlIni', { p: C.n }), 5200), 11000); } if (!C.fin) { C.t -= dt; const falta = C.s - h[93], va = falta / Math.max(C.t, 1) > 7.5; pon('reControl', (C.t < 0 ? '−' : '') + mmss(Math.abs(C.t))); $('cControl').classList.toggle('mal', va); if (va && !C.justo && C.t > 12 && falta < 700) { C.justo = 1; avisar(t('ctrlJusto'), 4600); } if (falta <= 0) { C.fin = 1; const ok = C.t >= 0; E.prize(G, ok ? 500 : 0, ok ? -12 : 7); avisar(t(ok ? 'ctrlBien' : 'ctrlMal', { s: mmss(Math.abs(C.t)) }), 4600); S.festejo(ok ? 1 : 'tic'); } } } const verC = !!C && !C.fin && viaje.modo !== 'paseo'; if ($('cControl').hidden === verC) { $('cControl').hidden = !verC; nCajas = 0; }
  // No pasa ninguno y de golpe vienen cinco.
  if (!suc.cinco) suc.cinco = { s: suc.siempreCinco ? 120 : Math.random() < .5 ? rec.p.at(-1) * (.25 + Math.random() * .45) : 1e9 }; const V = suc.cinco; if (!V.ya && h[93] > V.s && h[21] < 12 && !h[33]) { V.ya = 1; E.convoy(G, 5); } if (V.ya && !V.dicho && h[130] >= 2) { V.dicho = 1; avisar(t('cinco'), 5200); S.saludo(); setTimeout(() => S.saludo(), 1300); }
  tCanto -= dt; tCom -= dt; for (const s of suc.lista) {
    const ds = s.s - h[93], d = Math.hypot(s.x - h[31], s.y - h[32]); if (s.corta && !s.aviso && ds < 150 && ds > -40) { s.aviso = 1; avisar(t(s.tipo === 'marcha' ? 'desvioMarcha' : 'desvioObra') + (s.salteadas.length ? ' ' + t('desvioParada', { p: s.salteadas.join(', ') }) : ''), 6500); setTimeout(() => jugando && E.remark(G, 26, 0, 0, 0, 1, 0), 2600); }
    if (s.tipo === 'trambondi') { if (!s.dicho && d < 46) { s.dicho = 1; avisar(t('tramFuego'), 5200); if (Pr.logro('trambondi')) setTimeout(() => jugando && tostada(t('nuevoL', { x: t('a_trambondi') })), 2200); } continue; }
    if (!s.dicho && tCom <= 0 && d < 42) { s.dicho = 1; tCom = 4; E.remark(G, COMENTA[s.tipo], 0, 0, 0, 1, 0); } 
    if (tCanto <= 0 && d < 38 && (s.tipo === 'marcha' || s.tipo === 'pelea')) { tCanto = 9; E.remark(G, s.tipo === 'marcha' ? 29 : 30, s.x, s.y, 2.1, 0, Math.random() * 10 | 0); }
  }
  // Cada tanto alguien de la calle le grita a otro: un auto parado o un vecino.
  if ((tCalle -= dt) <= 0) { const cerca = []; for (let i = 0; i < 150; i++) { const o = OF.cars.p + i * 32, d = Math.hypot(F[o + 2] - h[31], F[o + 3] - h[32]); if (U[o] && d > 5 && d < 30) cerca.push([F[o + 2], F[o + 3], 1.9, i % 10]); } for (const p of suc.gente) { const d = Math.hypot(p.x - h[31], p.y - h[32]); if (d > 4 && d < 24 && !p.baila) cerca.push([p.x, p.y, 2.2, p.quien]); } tCalle = 3; if (cerca.length) { const [x, y, z, q] = cerca[Math.random() * cerca.length | 0]; E.remark(G, 31, x, y, z, 0, q); tCalle = 24 + Math.random() * 22; } }
  // Otro de la 1010 que viene de frente: luces y bocinazo, como entre compañeros.
  if ((tSalu -= dt) <= 0) { tSalu = .25; for (let i = 0; i < 150; i++) { const o = OF.cars.p + i * 32; if (U[o] !== 1 || U[o + 1] !== 7 || U[o + 11] !== 0x1b3f93) continue; const dx = F[o + 2] - h[31], dy = F[o + 3] - h[32], f = dx * Math.cos(h[34]) + dy * Math.sin(h[34]), l = Math.abs(-dx * Math.sin(h[34]) + dy * Math.cos(h[34])); if (f > 8 && f < 34 && l < 13 && Math.cos(F[o + 4] - h[34]) < -.7) { tSalu = 22; mot.saluda = { i, t: mot.reloj + 1.1 }; S.saludo(); if (!saludos++) avisar(t('saludo'), 2600); break; } } }
  // Los descansos: al chofer si va lento o porque sí, y entre los que viajan.
  if ((tDesc -= dt) <= 0) { tDesc = 38 + Math.random() * 35; const k = Math.random() < .55 ? 32 : 33; if (h[2] > 2 && !h[33] && h[120] < 1 && frases(k).length) E.remark(G, k, 0, 0, 0, 1, 0); }
  for (const b of suc.fiestas) if (!b.dicho && tCom <= 0 && Math.hypot(b.x - h[31], b.y - h[32]) < 26) { b.dicho = 1; tCom = 6; E.remark(G, 16, 0, 0, 0, 1, 0); } if (viaje.clima === 'lluvia' && !suc.llueve && tCom <= 0 && h[93] > 160) { suc.llueve = 1; tCom = 5; E.remark(G, 17, 0, 0, 0, 1, 0); }
  if (nRu++ % 12 === 0) { const c = Math.cos(h[34]), s = Math.sin(h[34]), q = (tipo, o) => { const dx = o.x - h[31], dy = o.y - h[32], d = Math.hypot(dx, dy); return d < 80 && { tipo, d, pan: Math.max(-.9, Math.min(.9, (-dx * s + dy * c) / (d || 1))) }; }; ruidos = [...suc.lista.map(x => x.tipo === 'pozo' || x.tipo === 'caños' ? q('martillo', x) : x.tipo === 'marcha' ? q('bombos', x) : null), ...suc.fiestas.map(x => q('fiesta', x)), ...suc.bares.map(x => q('bar', x))].filter(Boolean); }
}
function novedades(h) {
  const c = k => { const a = ult[k] ?? h[k], r = h[k] !== a; ult[k] = h[k]; return r; }, mu = c(18), sa = c(19), ev = c(103), ch = c(12), rAnt = ult.racha ?? 0; ult.racha = h[102]; if (!jugando) return;
  if (c(123)) { if (h[124] > 0) { avisar(t('inspMal', { n: h[124], p: num(h[124] * 250) }), 4200); temblar(.4, 200); } else avisar(t('inspBien'), 3200); } if (c(125) && h[125] > 0) setTimeout(() => jugando && avisar(t('vendedor'), 2600), 1800);
  if (mu) avisar(t('multa')); if (sa) avisar(t('salteada')); if (ev) { evento(`${t('e' + h[104])} +${num(h[105])}`); S.festejo(h[104]); } else if (rAnt >= 4 && h[102] === 0) evento(t('rachaNo'), true); if (ch) temblar(Math.min(1, .35 + h[11] / 10), 160 + Math.min(h[11], 8) * 40);
}
// Consejos del primer viaje, cada uno cuando hace falta.
let pasoT = 9, esperaT = 0;
function consejos(h, dt) {
  if (pasoT > 4 || (esperaT -= dt) > 0 || performance.now() < avHasta) return; const di = (i, ms = 5200) => { avisar(t('c' + i, { g: A.teclas.g.map(nombreTecla).join(' / ') }), ms); esperaT = ms / 1000 + .6; };
  if (pasoT === 0) { di(1); pasoT = 1; } else if (pasoT === 1 && h[10] < 75 && Math.abs(h[5]) > 2) { di(2); pasoT = 2; } else if (pasoT === 2 && h[90] > .5) { di(3); pasoT = 3; } else if (pasoT === 3 && h[109] === 1 && h[110] < 80) { di(4); pasoT = 4; } else if (pasoT === 4) { pasoT = 9; guardar('visto', 1); }
}

// ── Mapas ──
async function traerMapa(n) { if (MAPAS[n]?.bin) return MAPAS[n]; const [j, b, luz] = await Promise.all([fetch(`datos/${n}.json`).then(r => { if (!r.ok) throw new Error(n); return r.json(); }), bajar(`datos/${n}.bin`), new Promise((ok, no) => { const i = new Image; i.onload = () => ok(i); i.onerror = no; i.src = `datos/${n}_luz.webp`; })]); return MAPAS[n] = Object.assign(j, { bin: b, luz }); }
/** Pide a Blood los vértices de las casas `a` a `b`. */
const levantar = (a, b) => { if (a >= MAPAS[puesto ?? '']?.tam.houses[0]) E.shops(G, a, b); const nv = E.build(G, a, b); vistas(); const w = OF.v.p, pos = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), nor = new Int8Array(nv * 3), capa = new Float32Array(nv), tinte = new Uint8Array(nv * 4), by = new Uint8Array(mem.buffer, G), sb = new Int8Array(mem.buffer, G); for (let i = 0; i < nv; i++) { const q = w + i * 7, z = q * 4; pos[i * 3] = F[q]; pos[i * 3 + 1] = F[q + 1]; pos[i * 3 + 2] = F[q + 2]; nor[i * 3] = sb[z + 12]; nor[i * 3 + 1] = sb[z + 13]; nor[i * 3 + 2] = sb[z + 14]; capa[i] = by[z + 15]; tinte.set(by.subarray(z + 16, z + 20), i * 4); uv[i * 2] = F[q + 5]; uv[i * 2 + 1] = F[q + 6]; } const ng = U[32 + 24]; return { n: nv, pos, uv, nor, capa, tinte, luces: ng ? F.slice(OF.glow.p, OF.glow.p + ng * 6) : null, frentes: U[32 + 25] ? F.slice(OF.fronts.p, OF.fronts.p + U[32 + 25] * 12) : null }; };
// La ciudad de afuera de los recorridos baja aparte, sin hacer esperar.
const CIUDADES = {}; let ciudad = null;
function traerCiudad(n) { return CIUDADES[n] ??= Ciudad.traer(n).catch(e => { console.warn('sin ciudad', e.message); delete CIUDADES[n]; return null; }); }
function ponerCiudad(n) {
  if (ciudad) { ciudad.sacar(); ciudad = mot.ciudad = null; } Ciudad.desenchufar(U, F);
  return ponerCiudad.va = traerCiudad(n).then(c => { if (!c || puesto !== n || ciudad) return ciudad; vistas(); c.enchufar(U, F, MAPAS[n]); c.poner(mot, () => { vistas(); return { U, F, d: MAPAS[n] }; }, levantar); return ciudad = mot.ciudad = c; });
}
/** Le cuenta a Blood por dónde pasa Corrientes, un punto cada 40 metros. */
function despierta(d) { let i = 0; const C = d.recorridos.filter(r => /corrientes|abasto/i.test(r.n)); E.awake(G, 0, 1e7, 1e7); for (const r of C) { let s = 1e9; for (let k = 0; k < r.p.length * (/abasto/i.test(r.n) ? .45 : 1); k += 3) { if (k) s += Math.hypot(r.p[k] - r.p[k - 3], r.p[k + 1] - r.p[k - 2]); if (s >= 40) { s = 0; E.awake(G, i++, r.p[k], r.p[k + 1]); } } } }
/** Copia el mapa a la memoria de Blood y arma la escena. */
function ponerMapa(n) {
  if (puesto === n) return; const d = MAPAS[n]; vistas(); const cab = 64, I = new Uint32Array(d.bin); U.set(I.subarray(0, cab), 0); let p = cab; for (const [k] of MAPA) { if (k === 'skins' || !d.tam[k]) continue; const o = OF[k], c = d.tam[k][0] * o.w; U.set(I.subarray(p, p + c), o.p); p += c; }
  // Tabla de fachadas para que Blood sepa qué textura va en cada pared.
  const K = OF.skins, T0 = { alta: 0, baja: 1, medianera: 2 }; mot.fach.forEach((f, i) => { const q = K.p + i * 8; U[q] = T0[f.tipo] ?? 0; U[q + 1] = (f.estilos ?? []).reduce((a, e) => a | 1 << e, 0); F[q + 2] = f.ancho_m; F[q + 3] = f.alto_m; F[q + 4] = f.pisos || 1; F[q + 5] = f.vanos || 4; U[q + 6] = f.tenible ? 1 : 0; U[q + 7] = f.local != null ? 2 + f.local : f.vivienda ? 1 : 0; }); U[32 + K.i] = mot.fach.length; { const L = mot.fach.filter(f => f.local != null); F[20] = mot.fach.findIndex(f => f.local === 0); F[21] = mot.fach.findIndex(f => f.nombre === 'persianas_grafitis'); F[22] = L.length; F[23] = mot.capaCartel; F[24] = mot.capaToldo; F[25] = mot.capaPubli; }
  ponerLuz(d); d.trazos ??= trazos(I, d); d.frentes ??= frentes(I, d); d.ejes ??= ejes(I, d);
  puesto = null; despierta(d); E.shops(G, 0, d.tam.houses[0]); mot.ponerMapa(d, levantar); mot.aliviar(); puesto = n; ponerCiudad(n);
}
const desdeBin = (I, d) => { const N = d.tam, off = k => { let p = 64; for (const [q] of MAPA) { if (q === k) return p; p += N[q][0] * OF[q].w; } }; return [off, new Float32Array(d.bin), N]; };
function trazos(I, d) { const [off, f, N] = desdeBin(I, d), e = off('edges'), c = off('epts'), l = []; for (let i = 0; i < N.edges[0]; i++) { const q = e + i * 10, a = I[q + 2], n = I[q + 3], P = new Path2D; for (let k = 0; k < n; k++) P.lineTo(f[c + (a + k) * 3], f[c + (a + k) * 3 + 1]); const m = c + (a + (n >> 1)) * 3; l.push({ t: P, w: f[q + 5], x: f[m], y: f[m + 1], r: f[q + 4] }); } return l; }
/** Lados de edificios que dan a la calle: para colgar carteles. */
function frentes(I, d) { const [off, f, N] = desdeBin(I, d), h = off('houses'), c = off('corners'), l = []; for (let i = 0; i < N.houses[0]; i++) { const q = h + i * 8, a = I[q], n = I[q + 1]; for (let k = 0; k < n; k++) { const u = c + (a + k) * 3, v = c + (a + (k + 1) % n) * 3; if (I[u + 2]) l.push([f[u], f[u + 1], f[v], f[v + 1], f[q + 2], I[q + 3], I[q + 4] + k]); } } return l; }
/** Ejes de las cuadras con su ancho: para tapas, parches y manchas. */
function ejes(I, d) { const [off, f, N] = desdeBin(I, d), e = off('edges'), c = off('epts'), l = []; for (let i = 0; i < N.edges[0]; i++) { const q = e + i * 10, p = []; for (let k = 0; k < I[q + 3]; k++) { const u = c + (I[q + 2] + k) * 3; p.push(f[u], f[u + 1]); } l.push({ p, w: f[q + 5], l: f[q + 4] }); } return l; }
function ponerLuz(d) { const T = mot.T, x = new T.Texture(d.luz); x.flipY = false; x.minFilter = T.LinearFilter; x.generateMipmaps = false; x.needsUpdate = true; mot.u.uLuz.value = x; const [a, b] = d.meta.limites; mot.u.uLuzR.value.set(a, b, d.luz.width * 2.5, d.luz.height * 2.5); const k = 4, c = document.createElement('canvas'), w = c.width = d.luz.width / k | 0, h = c.height = d.luz.height / k | 0, y = c.getContext('2d', { willReadFrequently: true }); y.drawImage(d.luz, 0, 0, w, h); const q = y.getImageData(0, 0, w, h).data, v = new Uint8Array(w * h); for (let i = 0; i < v.length; i++) v[i] = q[i * 4]; mot.cieloC = { d: v, w, h, x: a, z: b, k: k * 2.5 }; }

// ── Viajes ──
/** `juega` 1 es un viaje; 0 deja al colectivo andando solo detrás del menú. */
async function empezar(juega, ramal = viaje.ramal, op = {}) {
  if (empezar.ya) return; empezar.ya = true;
  try {
    const R = RAMALES[ramal], modo = op.modo ?? elegido.modo, hora = op.hora ?? (elegido.hora === 'auto' ? R.noche ? 'noche' : 'dia' : elegido.hora), clima = op.clima ?? elegido.clima, semilla = op.semilla ?? (Math.random() * 2 ** 31 | 0);
    viaje = { ramal, modo, hora, clima, semilla, des: op.des }; if (juega) { S.prender(); S.dormir(false); } if (!MAPAS[R.mapa]?.bin) { $('espera').hidden = false; try { await traerMapa(R.mapa); } catch { tostada(t('noCarga')); return; } finally { $('espera').hidden = true; } }
    ponerMapa(R.mapa); if (R.casa) await ponerCiudad.va; else if (juega) await Promise.race([ponerCiudad.va, new Promise(r => setTimeout(r, 2500))]); suc = armarSucesos(MAPAS[R.mapa], R.rec ?? MAPAS[R.mapa].recorridos[R.i], { semilla, noche: hora === 'noche', fijos: [ciudad?.esquina('Av. La Plata', 'Av. Rivadavia')].filter(Boolean), tram: op.tram }); quemarse(op.tram === 2 || juega && Math.random() < 1e-7); rec = suc.rec; tCanto = tCom = 0; mot.escena.poner(suc, mot.modelos); if (!rec.traza) { rec.traza = new Path2D; for (let i = 0; i < rec.p.length; i += 3) rec.traza.lineTo(rec.p[i], rec.p[i + 1]); }
    vistas(); const q = OF.route; F.set(rec.p, q.p); U[32 + q.i] = rec.p.length / 3; rec.paradas.forEach((p, i) => F.set([p.s, p.x, p.y, p.a], OF.halts.p + i * 4)); U[32 + OF.halts.i] = rec.paradas.length; rec.cruces.forEach((c, i) => { const o = OF.crosses.p + i * 3; F[o] = c[0]; U[o + 1] = c[1]; U[o + 2] = c[2]; }); U[32 + OF.crosses.i] = rec.cruces.length;
    // Onda verde a lo largo del recorrido.
    rec.cruces.forEach(c => { F[OF.nodes.p + c[1] * 5 + 4] = (((3 - c[0] / 7.5 + (c[2] ? 15 : 0)) % 30) + 30) % 30; });
    ponerSucesos(suc, F, U, OF); const M = MODOS[modo]; E.options(G, clima === 'lluvia' ? 1 : clima === 'niebla' ? .15 : 0, M.bronca, M.tiempo, Math.round(M.transito * ({ baja: 1, media: 1.1, alta: 1.45, ultra: 1.6 }[mot.nivel] ?? 1)), M.libre ? 1 : 0, A.quieto ? 1 : 0);
    E.init(G, semilla, juega, hora === 'noche' ? 1 : 0, Math.max(8, rec.paradas[0].s - 42)); vistas(); mot.ramal = ramal; mot.ponerRecorrido(rec, hora, clima); mot.cartel('1010  ' + rec.paradas.at(-1).n.toUpperCase()); if (juega && listo) await mot.compilar(5000);
    ult = {}; vistos = {}; for (const k in viejoT) delete viejoT[k]; S.olvidar(); globos.forEach(g => g.hidden = true); $('aviso').style.opacity = $('evento').style.opacity = 0; clearTimeout(terminar.t); terminar.t = 0; jugando = juega === 1; enPausa = foto = false; acc = 0; soltar(); salto = true; cur.n = -1; Object.assign(mirada, { x: 0, y: 0, zoom: 1, quieta: 9 }); objs = Pr.objetivos(semilla, rec.paradas.length, modo); if (jugando) cam = leer('camara', 0) === 2 ? 1 : leer('camara', 0); entra = jugando && !A.quieto ? DURA : 0; pasa = null; mando = { s: 0, g: 0, f: 0 };
    $('hud').hidden = !jugando; $('inicio').hidden = jugando || op.prep; $('prep').hidden = jugando || !op.prep; $('colado').hidden = $('luz').hidden = true; $('fin').hidden = true; $('dfoto').hidden = true; $('cReloj').hidden = modo === 'paseo'; nCajas = 0;
    if (jugando) { document.activeElement?.blur?.(); avisar(t('arranca'), 2600); pasoT = leer('visto') ? 9 : 0; esperaT = 2.8; if (pasoT === 9) setTimeout(() => jugando && avisar(clima === 'lluvia' ? t('c5') : t('objetivos') + ': ' + objs.map(textoObj).join(' · '), 5200), 2900); velar(true); } else { S.dormir(true); velar(false); pintarMenu(); }
  } finally { empezar.ya = false; }
}
const textoObj = o => t(o.id === 'choques' && o.n === 0 ? 'o_choques0' : 'o_' + o.id, { n: o.n, p: queja(2) });
const TIT = (h, ok) => { if (!ok) return 't0'; const m = h[4] * 3 + h[7] * 2 + h[19] * 4 + (h[1] < 0 && viaje.modo !== 'paseo' ? 3 : 0); return m === 0 ? 't1' : m < 6 ? 't2' : m < 16 ? 't3' : m < 32 ? 't4' : 't5'; };
function listaObj(ul, cumplidos) { ul.replaceChildren(...objs.map((o, i) => { const c = cumplidos?.[i]; return el('li', { className: c ? 'si' : '' }, svg(c == null ? AUN : c ? HECHO : NO, ''), textoObj(o)); })); }
/** Los puntos del boleto suben contando. */
function contar(a) { if (A.quieto) return; const t0 = performance.now(), f = () => { const e = $('fNum'), k = Math.min(1, (performance.now() - t0 - 350) / 1100); if (!e || $('fin').hidden) return; e.textContent = num(a * (k < 0 ? 0 : 1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(f); else e.textContent = num(a); }; requestAnimationFrame(f); }
function terminar(h) {
  jugando = false; velar(false); const ok = h[0] === 2, n = h[6], tit = t(TIT(h, ok)), r = Pr.anotar({ ...viaje, h, paradas: rec.paradas.length, objs, des: viaje.des });
  $('fin').hidden = false; $('fRamal').textContent = `${rec.n} · ${t(viaje.modo)}`; contar(r.puntos); $('fPts').replaceChildren(el('span', { id: 'fNum', textContent: A.quieto ? num(r.puntos) : '0' }), el('small', { textContent: t('puntos') })); $('fEst').replaceChildren(estrellas(r.est)); $('fFrase').textContent = `${n} ${queja(n)}. ${n === 0 && ok ? t('fr0') : ''}`; $('fNota').textContent = r.record ? t('nuevoR') : r.falta ? t('faltan', { n: num(r.falta) }) : ''; $('fNota').hidden = !$('fNota').textContent;
  $('fDatos').replaceChildren(...[['llegaron', h[8]], ['perfectas', `${h[106]} / ${rec.paradas.length}`], ['mejorRacha', h[112]], ['choques', h[4]], ['rojos', h[7]], ['salteadas', h[19]], ['horario', !ok ? t('noLlego') : viaje.modo === 'paseo' ? t('sinReloj') : h[1] >= 0 ? t('enHora') : t('tardeR') + ' ' + mmss(-h[1])]].flatMap(([k, v]) => [el('dt', { textContent: t(k) }), el('dd', { textContent: v })])); listaObj($('fObj'), r.cumplidos); $('fTit').textContent = tit;
  const v = { r: rec.n, n, p: queja(n), pts: num(r.puntos), pas: h[8], cho: h[4], t: tit, d: viaje.des }, txt = t(viaje.des ? 'compartirD' : 'compartirT', v), url = location.protocol === 'https:' && !/claude/.test(location.host) ? location.origin + location.pathname : ''; $('aX').href = 'https://x.com/intent/post?text=' + encodeURIComponent(txt + (url ? '\n' + url : ''));
  const b = $('bComp'); b.textContent = t(navigator.share ? 'compartir' : 'copiar'); b.onclick = async () => { if (navigator.share) { try { await navigator.share({ text: txt, url: url || undefined }); } catch { } return; } try { await navigator.clipboard.writeText(txt); b.textContent = t('copiado'); } catch { b.textContent = t('noCopio'); } setTimeout(() => b.textContent = t('copiar'), 1500); };
  const gano = [...r.nuevos.map(i => t('a_' + i)), ...r.libreas.map(i => t('l_' + i))]; $('fGano').hidden = !gano.length; $('fGano').textContent = t('ganaste', { x: gano.join(', ') }); if (gano.length) S.festejo('logro'); $('hud').hidden = true; lector(`${tit}. ${$('fFrase').textContent} ${num(r.puntos)} ${t('puntos')}`); setTimeout(() => $('otra').focus({ preventScroll: true }), 50);
}
$('otra').onclick = () => empezar(1, viaje.ramal, viaje.des ? { ...viaje } : { modo: viaje.modo, hora: viaje.hora, clima: viaje.clima }); $('menuF').onclick = () => empezar(0, viaje.ramal);

// ── Pausa y foto ──
function pausar() { if (!jugando || enPausa || foto || !$('fin').hidden || terminar.t) return; enPausa = true; soltar(); suelta(); S.dormir(true); listaObj($('pObj')); $('pComp').hidden = !document.fullscreenEnabled; $('dpausa').showModal(); }
$('dpausa').addEventListener('close', () => { if (!enPausa || foto) return; enPausa = false; S.dormir(false); antes = performance.now(); });
$('pSeg').onclick = () => $('dpausa').close(); $('pRei').onclick = () => { $('dpausa').close(); empezar(1, viaje.ramal, viaje.des ? { ...viaje } : { modo: viaje.modo, hora: viaje.hora, clima: viaje.clima }); }; $('pSal').onclick = () => { $('dpausa').close(); empezar(0, viaje.ramal); }; $('pAju').onclick = () => abrirAjustes(); $('pFoto').onclick = () => entrarFoto();
$('pComp').onclick = async () => { try { document.fullscreenElement ? await document.exitFullscreen() : await document.documentElement.requestFullscreen(); } catch { } };
function entrarFoto() { if (!jugando || foto) return; foto = true; entra = 0; pasa = null; enPausa = true; soltar(); S.dormir(true); if ($('dpausa').open) $('dpausa').close(); $('hud').hidden = true; $('dfoto').hidden = false; Object.assign(mirada, { x: .7, y: .05, zoom: 1, quieta: 0 }); $('fSacar').focus(); }
function salirFoto() { foto = false; enPausa = false; $('hud').hidden = false; $('dfoto').hidden = true; Object.assign(mirada, { x: 0, y: 0, zoom: 1 }); document.activeElement?.blur?.(); pausar(); }
$('fVolver').onclick = salirFoto; $('fSacar').onclick = () => { const e = mot.escala; mot.escala = Math.max(1, A.resolucion); mot.talle(innerWidth, innerHeight, Math.max(devicePixelRatio, 1.5)); pintar(0); cv.toBlob(b => { mot.escala = e; talle(); if (!b) return; const a = el('a', { href: URL.createObjectURL(b), download: `bondi-${Date.now()}.png` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); tostada(t('guardada'), 2000); if (Pr.logro('foto')) tostada(t('nuevoL', { x: t('a_foto') })); }, 'image/png'); };
addEventListener('keydown', e => { if (foto && e.key === 'Escape') { e.preventDefault(); salirFoto(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pausar(); if (!jugando) S.dormir(true); } else { antes = performance.now(); if (jugando) velar(true); } });
// Que no se apague la pantalla mientras se maneja.
let vela = null; async function velar(v) { try { if (v && !vela && navigator.wakeLock) { vela = await navigator.wakeLock.request('screen'); vela.addEventListener('release', () => vela = null); } else if (!v) { vela?.release(); vela = null; } } catch { vela = null; } }

// ── Mandos ──
const cambiarCam = () => { const de = cam; cam = { 0: 1, 1: 3, 3: 0 }[cam] ?? 1; guardar('camara', cam); entra = 0; pasa = !A.quieto && ult.ojo ? { de: ult.ojo, t: 0, adentro: de === 0 } : null; cur.n = -1; Object.assign(mirada, { x: 0, y: 0 }); avisar(t('cam' + cam), 1500); };
const sonido = () => { S.silenciar(!S.estaMudo()); avisar(t(S.estaMudo() ? 'silencio' : 'conSonido'), 1400); };
const radio = () => { const i = S.EMISORAS.indexOf(A.emisora); poner('emisora', S.EMISORAS[(i + 1) % S.EMISORAS.length]); avisar(A.emisora === 'apagada' ? t('radioNo') : t(A.emisora), 1500); };
const bocina = () => { if (!tocando) S.bocina(true); tocando = true; }, suelta = () => { if (tocando) S.bocina(false); tocando = false; };
enchufar({ bocina, suelta, camara: cambiarCam, radio, sonido, pausa: pausar, foto: entrarFoto, si: () => decidir(1), no: () => decidir(0) }, () => jugando && !enPausa && !document.querySelector('dialog[open]'));
for (const [i, f] of [['bCam', cambiarCam], ['bRad', radio], ['bPau', pausar]]) $(i).onclick = e => { e.currentTarget.blur(); f(); }; for (const i of ['bBoc', 'bocinaT']) { const b = $(i); b.onpointerdown = e => { e.preventDefault(); bocina(); b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch { } }; for (const q of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(q, () => { b.classList.remove('on'); suelta(); }); } $('bBoc').onclick = e => { if (e.detail === 0) { bocina(); setTimeout(suelta, 450); } e.currentTarget.blur(); };

// ── Rendimiento ──
/** Qué placa está dibujando. Si es un programa y no una placa, el juego va a andar trabado en cualquier calidad. */
function placa() { try { const g = mot.r.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)); } catch { return ''; } }
const esPrograma = p => /swiftshader|llvmpipe|softpipe|software|basic render/i.test(p);
const R = { l: new Float32Array(240), n: 0, cpu: 0, t: 0 };
function medidor(dt, cpu) {
  R.l[R.n++ % 240] = dt * 1000; R.cpu += (cpu - R.cpu) * .05; if (!A.medidor || (R.t += dt) < .5) return; R.t = 0; const l = [...R.l.subarray(0, Math.min(R.n, 240))].sort((a, b) => a - b), m = l.reduce((a, b) => a + b, 0) / l.length, p = l[Math.min(l.length - 1, l.length * .99 | 0)];
  $('medidor').textContent = `${(1000 / m).toFixed(0)} fps · ${t('peor')} ${(1000 / p).toFixed(0)}\nCPU ${R.cpu.toFixed(1)} ms · ${mot.r.info.render.calls} ${t('dibujos')}\n${cv.width}×${cv.height} · ${t(mot.nivel)}\n${placa().replace(/^ANGLE \((?:[^,]+, )?([^,(]+).*$/, '$1').slice(0, 44)}`;
}

// ── Ritmo ──
// El juego avanza siempre a 60 pasos por segundo. Lo que se dibuja es un punto intermedio entre los dos últimos pasos.
const caja = () => { const b = new ArrayBuffer(OF.props.p * 4 - OF.hud.p * 4); return { n: -1, f: new Float32Array(b), u: new Uint32Array(b) }; }; let prev = caja(), cur = caja(), mez = caja();
const D = Object.fromEntries(['hud', 'inst', 'cars', 'parts', 'lamp'].map(k => [k, OF[k].p - OF.hud.p])), LERP = [22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 35, 36, 37, 38, 90, 91, 92, 140, 141, 142, 143, 144, 145], giro = x => x - Math.round(x / (2 * Math.PI)) * 2 * Math.PI;
function copiar() { const n = E.draw(G, cam === 3 ? 1 : jugando || !$('fin').hidden ? cam : 1); vistas(); [prev, cur] = [cur, prev]; cur.n = n; cur.u.set(U.subarray(OF.hud.p, OF.props.p)); }
function mezclar(k) {
  const a = prev.f, b = cur.f, m = mez.f; mez.u.set(cur.u); mez.n = cur.n; if (prev.n < 0 || Math.hypot(a[31] - b[31], a[32] - b[32]) > 4) return mez;
  for (const i of LERP) m[i] = a[i] + (b[i] - a[i]) * k; m[34] = a[34] + giro(b[34] - a[34]) * k;
  // La gente se busca por su número, porque el orden cambia cuando alguien se va.
  let q0 = 0; for (let i = 0, o = D.inst; i < cur.n; i++, o += 10) { const id = b[o + 6]; while (q0 < prev.n && a[D.inst + q0 * 10 + 6] < id && a[D.inst + q0 * 10 + 6] >> 4 < 190) q0++; let p = D.inst + q0 * 10; if (a[p + 6] !== id) { if (i === 0 && a[D.inst + 6] === id) p = D.inst; else continue; } if (a[p + 4] !== b[o + 4] || Math.abs(a[p] - b[o]) + Math.abs(a[p + 1] - b[o + 1]) > 1.2) continue; for (const q of [0, 1, 2, 5, 8, 9]) m[o + q] = a[p + q] + (b[o + q] - a[p + q]) * k; m[o + 3] = a[p + 3] + giro(b[o + 3] - a[p + 3]) * k; if (i === 0 && id >> 4 === 190) q0 = 1; }
  for (let i = 0, o = D.cars; i < 150; i++, o += 32) { if (!cur.u[o] || !prev.u[o] || Math.abs(a[o + 2] - b[o + 2]) + Math.abs(a[o + 3] - b[o + 3]) > 3) continue; m[o + 2] = a[o + 2] + (b[o + 2] - a[o + 2]) * k; m[o + 3] = a[o + 3] + (b[o + 3] - a[o + 3]) * k; m[o + 4] = a[o + 4] + giro(b[o + 4] - a[o + 4]) * k; for (const q of [8, 13, 31]) m[o + q] = a[o + q] + (b[o + q] - a[o + q]) * k; } return mez;
}
// Resolución dinámica: baja rápido si no llega y sube de a poco cuando sobra.
let auto = 1, med = 16, mal = 0, bien = 0, cerrojo = 0, avisado = false, prueba = null;
function medir(dt) {
  if (dt > .25 || !A.resAuto) return; med += (dt * 1000 - med) * .08; const meta = A.tope === 30 ? 33.4 : 16.8; cerrojo -= dt;
  // Si bajar la resolución no mejoró nada, el problema es otro: se vuelve a la imagen nítida.
  if (prueba && (prueba.t -= dt) <= 0) { if (med > prueba.med * .92) { auto = prueba.antes; cerrojo = 90; talle(); if (!avisado && A.calidad !== 'baja') { avisado = true; tostada(t('sugBaja'), 6000); } } prueba = null; mal = 0; }
  if (med > meta * 1.28) { mal += dt; bien = 0; } else { mal = Math.max(0, mal - dt * 2); bien = med < meta * 1.06 ? bien + dt : 0; }
  if (mal > 1.5 && !prueba && cerrojo <= 0 && auto > .71) { mal = 0; prueba = { antes: auto, med, t: 2.6 }; auto = Math.max(.7, auto * .84); talle(); } if (bien > 6 && auto < 1 && cerrojo <= 0) { bien = 0; auto = Math.min(1, auto * 1.1); talle(); }
}
function talle() { mot.escala = A.resolucion * auto; mot.talle(innerWidth, innerHeight); nCajas = 0; }
addEventListener('resize', () => mot?.comp && talle());

const menuAbierto = () => { const d = [...document.querySelectorAll('dialog[open]')].at(-1); return d ?? (foto ? $('dfoto') : !$('fin').hidden ? $('fin') : !$('prep').hidden ? $('prep') : !$('inicio').hidden ? $('inicio') : null); };
let falta = 0;
function cuadro(ahora) {
  requestAnimationFrame(cuadro); if (!listo || parado || document.hidden) return; if (A.tope && ahora - antes < 1000 / A.tope - 2) return; const dt = Math.min((ahora - antes) / 1000, .1); antes = ahora; if (dt <= 0) return; joystick(menuAbierto());
  if (enPausa) { if (foto) pintar(dt); return; } medir(dt); const c0 = performance.now(); acc += dt * (jugando ? A.velocidad : 1); let n = 0; while (acc >= PASO && n++ < 6) { acc -= PASO; avanzar(); copiar(); } if (n > 6) acc = 0; if (cur.n >= 0) pintar(dt); medidor(dt, performance.now() - c0);
}
let mando = { s: 0, g: 0, f: 0 };
function avanzar(piloto) {
  if (jugando) mando = leerMandos(PASO, Math.abs(hud()[5]) > 2); const m = jugando ? mando : { s: 0, g: 0, f: 0 }; E.step(G, m.s, m.g, m.f, (tocando ? 1 : 0) | (piloto ? 2 : 0) | (A.volanteAsist ? 4 : 0) | (A.acelAuto ? 8 : 0) | (A.frenoAsist ? 16 : 0)); const h = hud(); falta += PASO;
  if (h[0] === 4 && !empezar.ya && !jugando && $('fin').hidden) empezar(0, viaje.ramal, { prep: !$('prep').hidden, hora: viaje.hora, clima: viaje.clima }); else if (jugando && h[0] > 1 && h[0] < 4 && $('fin').hidden && !terminar.t) terminar.t = setTimeout(() => { terminar.t = 0; if (jugando) terminar(hud().slice()); }, h[0] === 3 ? 900 : 1500);
}
// Entrada de cada viaje y cambios de cámara: la vista viaja en vez de saltar.
let entra = 0, pasa = null; const DURA = 3.2, lerp = (a, b, k) => a + (b - a) * k, blando = k => k * k * (3 - 2 * k);
function viajar(h, vista, dt) {
  const G = h[34], co = Math.cos(G), si = Math.sin(G); if (entra > 0) {
    if (mando.g || mando.f || Math.abs(mando.s) > .2 || Math.abs(mirada.x) > .05) entra = Math.min(entra, .35); entra = Math.max(0, entra - dt); const k = blando(1 - entra / DURA), y = lerp(.62, Math.PI, k), ad = Math.cos(y) * lerp(13, 11.6, k), la = -Math.sin(y) * 4.3, p = [h[31] + co * ad - si * la, h[32] + si * ad + co * la, lerp(1.9, 4.3, k)], q = [h[31] - p[0], h[32] - p[1], 1.9 - p[2]], l = Math.hypot(...q), fin = blando(Math.max(0, 1 - entra / .9));
    for (let i = 0; i < 3; i++) { h[22 + i] = lerp(p[i], h[22 + i], fin); h[25 + i] = lerp(q[i] / l, h[25 + i], fin); } return fin > .97 ? vista : 1; }
  // Se guarda la vista respecto del colectivo, así la transición lo acompaña.
  const dx = h[22] - h[31], dy = h[23] - h[32], ya = [dx * co + dy * si, -dx * si + dy * co, h[24], h[25] * co + h[26] * si, -h[25] * si + h[26] * co, h[27]]; let r = vista; if (pasa) { pasa.t = Math.min(1, pasa.t + dt / .5); const k = blando(pasa.t), v = pasa.de.map((a, i) => lerp(a, ya[i], k)); h[22] = h[31] + v[0] * co - v[1] * si; h[23] = h[32] + v[0] * si + v[1] * co; h[24] = v[2]; h[25] = v[3] * co - v[4] * si; h[26] = v[3] * si + v[4] * co; h[27] = v[5]; if (k < .85 && (vista === 0 || pasa.adentro)) r = 1; ult.ojo = v; if (pasa.t >= 1) pasa = null; } else ult.ojo = ya; return r;
}
/** Cámaras que arma la página: mirar alrededor, la de la trompa y la de las fotos. */
function ojo(h, vista) {
  const a = h[34], c = Math.cos, s = Math.sin; if (foto) { const y = a + Math.PI + mirada.x, e = Math.max(-.05, .18 + mirada.y), d = 13 * mirada.zoom; h[22] = h[31] + c(y) * c(e) * d; h[23] = h[32] + s(y) * c(e) * d; h[24] = Math.max(.35, 1.7 + s(e) * d); const q = [h[31] - h[22], h[32] - h[23], 1.7 - h[24]], l = Math.hypot(...q); h[25] = q[0] / l; h[26] = q[1] / l; h[27] = q[2] / l; return 1; }
  if (cam === 3 && jugando) { const y = a + mirada.x; h[22] = h[31] + c(a) * 5.95; h[23] = h[32] + s(a) * 5.95; h[24] = 1.55 + h[35] + h[36] * 4; h[25] = c(y); h[26] = s(y); h[27] = -.05 - mirada.y * .5; return 1; } if (!jugando || Math.abs(mirada.x) + Math.abs(mirada.y) + Math.abs(mirada.zoom - 1) < .002) return vista;
  if (vista === 0) { const y = mirada.x, x = h[25], z = h[26]; h[25] = x * c(y) - z * s(y); h[26] = x * s(y) + z * c(y); h[27] -= mirada.y * .8; }
  else if (vista === 1) { const r = Math.atan2(h[26], h[25]), y = r + mirada.x, k = mirada.zoom, ox = h[31], oy = h[32], d = Math.hypot(h[22] - ox, h[23] - oy) * k; h[22] = ox - c(y) * d * c(mirada.y * .7); h[23] = oy - s(y) * d * c(mirada.y * .7); h[24] = Math.max(.5, 2 + (h[24] - 2) * k + s(mirada.y * .7) * d); h[25] = c(y); h[26] = s(y); h[27] = (2.6 - h[24]) / d * .8; } else { const k = mirada.zoom; h[24] *= k; } return vista;
}
function pintar(dt = 0) {
  if (cur.n < 0) copiar(); const M = mezclar(enPausa ? 1 : Math.min(1, acc / PASO)), f = M.f, h = f.subarray(0, 256), c = jugando || !$('fin').hidden ? cam : 1, as = innerWidth / innerHeight, v = viajar(h, ojo(h, c === 3 ? 1 : c), jugando && !enPausa ? dt : 0), vel = A.quieto ? 0 : Math.min(Math.abs(h[5]) / 17, 1) * 3;
  if (v === 0 && !foto) h[24] += A.asiento / 100; mot.manos = A.manos; const fov = foto ? +$('fLente').value : c === 0 ? Math.min(88, Math.max(A.lenteCab, A.lenteCab * 1.5 / Math.max(as, .75))) : c === 3 ? 62 + vel : c === 1 ? Math.min(72, 52 / Math.min(1, Math.max(as, .72)) + vel) : 52, p = jugando && h[0] === 1 && !foto ? rec.paradas[h[9]] : null; if (foto) for (let k = 0; k < 12; k++) f[153 + k * 4] = 0;
  const k = mot.cuadro({ hud: h, inst: f.subarray(D.inst, D.inst + M.n * 10), n: M.n, cars: { f: f.subarray(D.cars, D.parts), u: M.u.subarray(D.cars, D.parts), n: 150, w: 32 }, parts: { f: f.subarray(D.parts, D.lamp), u: M.u.subarray(D.parts, D.lamp), n: 160, w: 10 }, lamp: M.u.subarray(D.lamp), fov, parada: p && { x: p.x, y: p.y, a: p.a }, salto, mem: { f: F, u: U, props: OF.props.p } }, v, enPausa ? 0 : dt); salto = false;
  if (foto) return; vp = k.projectionMatrix.clone().multiply(k.matrixWorldInverse).elements; if (jugando) { tablero(h); consejos(h, dt); calleViva(h, dt); F[OF.ask.p + 4] = mirada.x; F[OF.ask.p + 5] = CHARLA[A.charla] ?? 1; } dibujarGlobos(h, innerWidth, innerHeight); novedades(h); S.sonar(h, jugando ? Math.max(mando.g, A.acelAuto && h[5] > .5 ? .5 : 0) : 0, { jugando, cam, lluvia: viaje.clima === 'lluvia', mojado: viaje.clima === 'lluvia', reloj: mot.reloj, escena: ruidos }, dt);
}

// ── Menú ──
const ic = d => svg(d); document.querySelectorAll('dialog .x').forEach(b => { b.append(ic(NO)); b.onclick = () => b.closest('dialog').close(); }); document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d && d.id !== 'dpausa') d.close(); }));
const MODO_D = () => t('d' + elegido.modo[0].toUpperCase() + elegido.modo.slice(1)), horaDe = i => elegido.hora === 'auto' ? RAMALES[i].noche ? 'noche' : 'dia' : elegido.hora;
function segmento(k, op, cual = elegido[k]) { const f = el('fieldset', { className: 'grupo' }, el('legend', { textContent: t(k) })), s = el('div', { className: 'seg' }); for (const [v, x] of op) { const i = el('input', { type: 'radio', name: 'op_' + k, value: v, checked: cual === v }); i.onchange = () => { elegido[k] = v; guardar('elegido', elegido); $('dModo').textContent = MODO_D(); if (k !== 'modo') { viaje.hora = horaDe(prepara.i); viaje.clima = elegido.clima; mot.luces(viaje.hora, viaje.clima); } }; s.append(el('label', {}, i, el('span', { textContent: t(x) }))); } f.append(s); return f; }
function pintarMenu() {
  if (!RAMALES.length) return; $('ramales').replaceChildren(...RAMALES.filter(r => !r.casa).map((r, i) => { const p = Pr.P.ramales[i]; return el('button', { onclick: () => prepara(i) }, el('b', { textContent: r.n }), el('span', { textContent: t('r' + i) || r.d }), el('em', {}, estrellas(p?.estrellas ?? 0), el('small', { textContent: p?.puntos ? `${t('record')}: ${num(p.puntos)}` : t('sinRecord') }))); }));
  const d = Pr.desafio(), m = Pr.P.desafios[d.fecha]; $('bDes').textContent = t('desafio') + (m ? ` · ${num(m)}` : ''); $('bDes').title = `${RAMALES[d.ramal].n} · ${t(d.modo)} · ${t(d.hora)} · ${t(d.clima)}`; $('ayuda').textContent = document.body.classList.contains('touch') ? t('ayudaT') : t('ayudaK'); if (!$('prep').hidden) pintarPrep();
}
/** La pantalla de un recorrido: su mapa y cómo se quiere jugar. */
async function prepara(i) { prepara.i = i; $('inicio').hidden = true; $('prep').hidden = false; pintarPrep(); $('pVa').disabled = true; if (viaje.ramal !== i || viaje.hora !== horaDe(i) || viaje.clima !== elegido.clima) await empezar(0, i, { prep: true, hora: horaDe(i) }); $('pVa').disabled = false; pintarPrep(); $('pVa').focus({ preventScroll: true }); }
function pintarPrep() {
  const i = prepara.i, r = RAMALES[i], p = Pr.P.ramales[i], d = MAPAS[r.mapa], R = r.rec ?? d?.recorridos[r.i]; $('pNom').textContent = r.n; $('pDes').textContent = r.casa ? r.d : t('r' + i) || r.d; $('pEst').replaceChildren(estrellas(p?.estrellas ?? 0), el('span', { textContent: p?.puntos ? `${t('record')}: ${num(p.puntos)}` : t('sinRecord') }), ...(R ? [el('span', { textContent: `${(R.p.at(-1) / 1000).toLocaleString(A.idioma === 'en' ? 'en-US' : 'es-AR', { maximumFractionDigits: 1 })} km · ${R.paradas.length} ${t('paradasN')}` })] : []));
  $('opciones').replaceChildren(segmento('modo', [['recorrido', 'recorrido'], ['pico', 'pico'], ['paseo', 'paseo']]), segmento('hora', [['dia', 'dia'], ['tarde', 'tarde'], ['noche', 'noche']], horaDe(i)), segmento('clima', [['despejado', 'despejado'], ['lluvia', 'lluvia'], ['niebla', 'niebla']])); $('dModo').textContent = MODO_D(); if (R) dibujarRuta($('ruta'), d, R);
}
/** Dibuja el mapa de un recorrido con sus calles, sus paradas y los nombres. */
function dibujarRuta(c, d, R) {
  const dp = Math.min(2, devicePixelRatio || 1), W = c.clientWidth || 480, H = c.clientHeight || 360; c.width = W * dp; c.height = H * dp; const x = c.getContext('2d'); d.trazos ??= trazos(new Uint32Array(d.bin), d); let a = 1e9, b = 1e9, e = -1e9, f = -1e9; for (let i = 0; i < R.p.length; i += 3) { a = Math.min(a, R.p[i]); e = Math.max(e, R.p[i]); b = Math.min(b, R.p[i + 1]); f = Math.max(f, R.p[i + 1]); }
  // Si el recorrido es más alto que ancho y el cuadro es apaisado, se acuesta para aprovechar el lugar.
  const gira = (f - b) > (e - a) !== H > W, an = gira ? f - b : e - a, al = gira ? e - a : f - b, k = Math.min((W - 90) / an, (H - 70) / al), P = (X, Y) => gira ? [W / 2 + (Y - (b + f) / 2) * k, H / 2 - (X - (a + e) / 2) * k] : [W / 2 + (X - (a + e) / 2) * k, H / 2 + (Y - (b + f) / 2) * k];
  x.scale(dp, dp); x.fillStyle = COLORES.fondo; x.fillRect(0, 0, W, H); x.save(); gira ? x.transform(0, -k, k, 0, W / 2 - (b + f) / 2 * k, H / 2 + (a + e) / 2 * k) : x.transform(k, 0, 0, k, W / 2 - (a + e) / 2 * k, H / 2 - (b + f) / 2 * k); if (ciudad) for (const av of [0, 1]) for (const c of ciudad.enCaja(a - 300, b - 300, e + 300, f + 300)) { x.strokeStyle = av ? COLORES.avenida : COLORES.calle; x.lineCap = 'round'; x.lineWidth = Math.max(av ? 12 : 7, (av ? 2 : .8) / k); x.stroke(ciudad.plano(c)[av]); } pintarBarrio(x, d, 1.5 / k); x.restore();
  const g = GUIAS[A.guia] ?? GUIAS.celeste; for (const [w, s] of [[13, '#fff'], [10, '#1d1726'], [6, '#e3182d']]) { x.strokeStyle = s; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); for (let i = 0; i < R.p.length; i += 3) x.lineTo(...P(R.p[i], R.p[i + 1])); x.stroke(); }
  const ocu = []; R.paradas.forEach((q, i) => { const [X, Y] = P(q.x, q.y); ocu.push([X - 7, Y - 7, 14, 14]); }); R.paradas.forEach((q, i) => { const [X, Y] = P(q.x, q.y), ex = i === 0 || i === R.paradas.length - 1; x.fillStyle = ex ? '#cf2233' : '#1b3f93'; x.strokeStyle = '#fff'; x.lineWidth = 2.5; x.beginPath(); x.arc(X, Y, ex ? 8 : 6, 0, 7); x.fill(); x.stroke(); });
  [...R.paradas.keys()].sort((m, n) => (n === 0 || n === R.paradas.length - 1) - (m === 0 || m === R.paradas.length - 1)).forEach(i => { const q = R.paradas[i], [X, Y] = P(q.x, q.y), ex = i === 0 || i === R.paradas.length - 1; x.font = `${ex ? 800 : 700} ${ex ? 14 : 12}px Archivo,sans-serif`; const w = x.measureText(q.n).width + 10, h = 19; for (const [dx, dy] of [[12, -h / 2], [-w - 12, -h / 2], [-w / 2, -h - 11], [-w / 2, 11], [-10, -h - 11], [-10, 11], [10 - w, -h - 11], [10 - w, 11]]) { const r = [X + dx, Y + dy, w, h]; if (r[0] < 4 || r[1] < 4 || r[0] + w > W - 4 || r[1] + h > H - 4 || ocu.some(o => r[0] < o[0] + o[2] && o[0] < r[0] + w && r[1] < o[1] + o[3] && o[1] < r[1] + h)) continue; ocu.push(r); x.fillStyle = '#fffdf6e8'; x.beginPath(); x.roundRect(...r, 5); x.fill(); x.fillStyle = '#1d1726'; x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillText(q.n, r[0] + 5, r[1] + h / 2 + 1); break; } });
}
// ── Viaje a casa ──
// La dirección se busca en el callejero que ya está en el aparato. No se guarda ni sale de acá.
const CABECERAS = () => RAMALES.slice(0, 4).flatMap((r, i) => { const R = MAPAS[r.mapa]?.recorridos[r.i]; return R ? [{ mapa: r.mapa, x: R.p[0], y: R.p[1] }] : []; });
async function buscarCasa(e) {
  e?.preventDefault(); const c = $('casaC').value.trim(), al = parseInt($('casaN').value) || 0, di = x => { $('casaM').textContent = x; }; if (!c) { $('casaC').focus(); return; } if (buscarCasa.ya) return; buscarCasa.ya = true; di(t('casaBusca')); $('casaV').disabled = true;
  try {
    await Promise.all(['centro', 'almagro'].map(traerMapa)); let C = await traerCiudad('centro'); if (!C) { di(t('casaSin')); return; }
    const l = C.buscar(c); if (!l.length) { di(t('casaNo')); return; } const igual = l[0], D0 = C.direccion(igual.i, al); if (!D0) { di(t('casaNo')); return; } const k = (D0.q.p.length >> 2) * 2, X = D0.q.p[k], Y = D0.q.p[k + 1], cab = CABECERAS().sort((a, b) => Math.hypot(a.x - X, a.y - Y) - Math.hypot(b.x - X, b.y - Y))[0];
    if (puesto !== cab.mapa) ponerMapa(cab.mapa); C = await ponerCiudad.va; if (!C) { di(t('casaSin')); return; } const D = C.direccion(C.nombres.indexOf(igual.n), al) ?? D0; vistas(); const N = OF.nodes.p, n = MAPAS[cab.mapa].tam.nodes[0], cerca = [...Array(n).keys()].filter(i => U[OF.out0.p + i + 1] > U[OF.out0.p + i]).sort((a, b) => Math.hypot(F[N + a * 5] - cab.x, F[N + a * 5 + 1] - cab.y) - Math.hypot(F[N + b * 5] - cab.x, F[N + b * 5 + 1] - cab.y));
    let R = null; for (const i of cerca.slice(0, 12)) if (R = C.recorrido(U, F, MAPAS[cab.mapa], i, D.q, al ? `${igual.n.replace(/^(Av|Pasaje)\.? /, '')} ${al}` : igual.n)) break; if (!R) { di(t('casaCamino')); return; }
    RAMALES = RAMALES.filter(r => !r.casa); RAMALES.push({ mapa: cab.mapa, i: -1, n: t('casa'), d: R.n, noche: false, casa: true, rec: R }); di(''); viaje.ramal = -1; await prepara(RAMALES.length - 1);
  } catch (x) { console.warn(x); di(t('casaSin')); } finally { buscarCasa.ya = false; $('casaV').disabled = false; }
}
$('casa').onsubmit = buscarCasa; $('casaC').oninput = async () => { const C = await traerCiudad('centro'); const v = $('casaC').value; if (!C || v.length < 2) return; $('casaL').replaceChildren(...C.buscar(v, 8).map(q => el('option', { value: q.n }))); };
$('pVa').onclick = () => empezar(1, prepara.i, { hora: horaDe(prepara.i) }); $('pVol').onclick = () => { $('prep').hidden = true; $('inicio').hidden = false; pintarMenu(); ($('ramales').children[prepara.i] ?? $('casaC')).focus({ preventScroll: true }); }; addEventListener('resize', () => { if (!$('prep').hidden) pintarPrep(); }); addEventListener('keydown', e => { if (e.key === 'Escape' && !$('prep').hidden && !document.querySelector('dialog[open]')) $('pVol').click(); });
$('bDes').onclick = () => { const d = Pr.desafio(); empezar(1, d.ramal, { ...d, des: d.fecha }); };
$('verCred').onclick = async () => { const p = $('dcred').querySelector('pre'); if (!p.textContent) try { const r = await fetch('creditos.txt'); if (!r.ok) throw 0; p.textContent = await r.text(); } catch { p.textContent = t('noCarga'); } $('dcred').showModal(); };
const hex = c => '#' + c.toString(16).padStart(6, '0'), franja = l => `<svg viewBox="0 0 200 54" preserveAspectRatio="none" aria-hidden="true"><rect width="200" height="54" fill="${hex(l.techo ?? 0xfff6e0)}"/><g><rect y="22" width="200" height="16" fill="${hex(l.a ?? 0x1b3f93)}"/><rect y="38" width="200" height="16" fill="${hex(l.b ?? 0xcf2233)}"/><path d="M0 30q12-9 25 0t25 0 25 0 25 0 25 0 25 0 25 0 25 0" fill="none" stroke="#f4c431" stroke-width="2.4"/></g></svg>`;
function pintarTaller() { const n = Pr.estrellas(); $('tTxt').textContent = t('tallerT', { n }); $('tGri').replaceChildren(...Pr.LIBREAS.map(l => { const si = n >= l.pide, uso = Pr.P.librea === l.id; return el('div', { className: 'ficha ' + (uso ? 'si' : si ? '' : 'no') }, el('div', { className: 'franja', innerHTML: franja(l) }), el('b', { textContent: t('l_' + l.id) }), el('button', { className: 'bot ' + (uso ? 'gris' : ''), disabled: !si || uso, textContent: uso ? t('enUso') : si ? t('usar') : t(l.pide === 1 ? 'faltaE1' : 'faltaE', { n: l.pide }), onclick: () => { Pr.elegirLibrea(l.id); mot.librea(l); pintarTaller(); } })); })); }
$('bTal').onclick = () => { pintarTaller(); $('dtaller').showModal(); };
$('bLog').onclick = () => { $('lTxt').textContent = t('logrosT', { n: Pr.P.logros.length, m: Pr.LOGROS.length }); $('lGri').replaceChildren(...Pr.LOGROS.map(i => { const si = Pr.P.logros.includes(i); return el('div', { className: 'ficha ' + (si ? 'si' : 'no') }, el('b', { textContent: t('a_' + i) }), el('p', { textContent: t('a_' + i + '_d') })); })); $('dlogros').showModal(); };
let instala = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); instala = e; $('bIns').hidden = false; }); $('bIns').onclick = async () => { await instala?.prompt(); instala = null; $('bIns').hidden = true; };

// ── Ajustes ──
const pct = v => Math.round(v * 100) + ' %', sn = [['auto', 'auto'], ['si', 'si'], ['no', 'no']], RECARGA = new Set(['calidad', 'sombras']); let solapa = 'tGraf', oye = null, sucio = false;
const HOJA = {
  tGraf: [['calidad', [['baja', 'baja'], ['media', 'media'], ['alta', 'alta'], ['ultra', 'ultra']]], ['sombras', [['auto', 'auto'], ['bajas', 'bajas'], ['medias', 'medias'], ['altas', 'altas']]], ['reflejos', [['auto', 'auto'], ['no', 'no'], ['medios', 'medios'], ['altos', 'altos']]], ['oclusion', sn], ['resplandor', sn], ['distancia', [['auto', 'auto'], ['corta', 'corta'], ['media', 'media'], ['larga', 'larga']]], ['resolucion', .5, 1.5, .05, pct], ['resAuto'], ['tope', [[0, 'sinTope'], [60, '60'], [30, '30']]], ['brillo', .6, 1.6, .05, pct], ['nitidez', 0, 1, .05, pct], ['grano', 0, 1, .05, pct], ['lenteCab', 50, 80, 1, v => v + '°'], ['asiento', -10, 10, 1, v => (v > 0 ? '+' : '') + v + ' cm'], ['manos'], ['medidor']],
  tSon: [['vGeneral', 0, 1, .05, pct], ['vMotor', 0, 1, .05, pct], ['vEfectos', 0, 1, .05, pct], ['vRadio', 0, 1, .05, pct], ['vVoces', 0, 1, .05, pct], ['emisora', S.EMISORAS.map(e => [e, e])], ['hablar']],
  tCon: [['sensibilidad', .4, 1.8, .05, pct], ['tactil', [['volante', 'volante'], ['botones', 'botones'], ['inclinar', 'inclinar']]], ['zurdo'], ['vibrar'], ...Object.keys(FABRICA.teclas).map(k => ['tecla', k]), ['nota', 'joystick']],
  tAcc: [['letra', [[1, 'normal'], [1.2, 'grande'], [1.4, 'enorme']]], ['contraste'], ['guia', [['celeste', 'celeste'], ['ambar', 'ambar'], ['magenta', 'magenta']]], ['quieto'], ['volanteAsist'], ['acelAuto'], ['frenoAsist'], ['velocidad', .5, 1, .05, pct], ['globos']],
  tJue: [['charla', [['poca', 'poca'], ['normal', 'normalC'], ['mucha', 'mucha']]], ['idioma', [['es', 'Castellano'], ['en', 'English']]], ['lenguaje', [['porteno', 'porteno'], ['familiar', 'familiar']]], ['borrar']],
};
function fila([k, a, b, c, fmt]) {
  if (k === 'nota') return el('p', { className: 'nota', textContent: t(a) }); const id = 'aj_' + k + (k === 'tecla' ? a : ''), f = el('div', { className: 'fila' });
  if (k === 'tecla') { const b = el('button', { className: 'tecla', id, textContent: A.teclas[a].map(nombreTecla).join('  ·  ') }); b.onclick = () => { oye?.(); b.textContent = t('apreta'); b.classList.add('oye'); const h = e => { e.preventDefault(); e.stopPropagation(); fin(); const q = structuredClone(A.teclas); for (const z in q) q[z] = q[z].filter(x => x !== e.code); const otra = q[a].filter(x => x !== e.code); q[a] = [e.code, ...otra.slice(0, 1)]; for (const z in q) if (!q[z].length) q[z] = FABRICA.teclas[z].filter(x => x !== e.code && !Object.values(q).flat().includes(x)); poner('teclas', q); hoja(); $(id)?.focus(); }, fin = () => { removeEventListener('keydown', h, true); oye = null; b.classList.remove('oye'); }; oye = () => { fin(); b.textContent = A.teclas[a].map(nombreTecla).join('  ·  '); }; addEventListener('keydown', h, true); }; b.onblur = () => oye?.(); f.append(el('label', { htmlFor: id, textContent: t('k_' + a) }), b); return f; }
  if (k === 'borrar') { const b = el('button', { className: 'bot gris', textContent: t('borrar') }); b.onclick = () => { if (!b.seguro) { b.seguro = 1; b.textContent = t('seguroB'); return; } Pr.borrar(); mot?.librea(Pr.libreaDe('clasica')); pintarMenu(); b.textContent = t('borrado'); b.disabled = true; }; return el('p', { className: 'nota' }, b); }
  f.append(el('label', { htmlFor: id, textContent: t(k) })); const v = A[k];
  if (Array.isArray(a)) { const s = el('select', { id }); for (const [q, x] of a) s.append(el('option', { value: q, textContent: t(x), selected: String(q) === String(v) })); s.onchange = async () => { const q = a.find(x => String(x[0]) === s.value)[0]; if (k === 'tactil' && q === 'inclinar' && await pedirInclinacion() !== 'granted') { s.value = A.tactil; return; } poner(k, q); }; f.append(s); }
  else if (typeof a === 'number') { const o = el('output', { textContent: fmt(v) }), r = el('input', { type: 'range', id, min: a, max: b, step: c, value: v }); r.oninput = () => { poner(k, +r.value); o.textContent = fmt(+r.value); }; f.append(el('div', { className: 'rango' }, r, o)); }
  else { const c = el('input', { type: 'checkbox', id, className: 'llave', checked: !!v }); c.setAttribute('role', 'switch'); c.onchange = () => poner(k, c.checked); f.append(c); } return f;
}
function pieAjustes() { $('pieT').replaceChildren(sucio ? el('button', { className: 'bot rojo', textContent: t('recargar'), onclick: () => location.reload() }) : t('guardaSolo')); if (sucio) $('pieT').append(' ', t('recarga')); }
function hoja() { $('solapas').replaceChildren(...Object.keys(HOJA).map(s => { const b = el('button', { textContent: t(s), id: 'so_' + s, onclick: () => { solapa = s; hoja(); $('so_' + s).focus(); $('aCuerpo').scrollTop = 0; } }); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', s === solapa); b.tabIndex = s === solapa ? 0 : -1; return b; })); $('aCuerpo').setAttribute('aria-labelledby', 'so_' + solapa); const y = $('aCuerpo').scrollTop; $('aCuerpo').replaceChildren(...HOJA[solapa].map(fila)); $('aCuerpo').scrollTop = y; pieAjustes(); }
$('solapas').addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const k = Object.keys(HOJA); solapa = k[(k.indexOf(solapa) + d + k.length) % k.length]; hoja(); $('so_' + solapa).focus(); });
function abrirAjustes() { hoja(); $('dajustes').showModal(); } $('bAju').onclick = abrirAjustes; $('aFab').onclick = () => { deFabrica(); hoja(); };
/** Aplica a la página y al motor lo que se puede cambiar sin recargar. */
function aplicar(k = '*') {
  const de = (...l) => k === '*' || l.includes(k), r = document.documentElement, b = document.body;
  if (de('letra')) r.style.setProperty('--k', A.letra); b.classList.toggle('letron', A.letra > 1); b.classList.toggle('contraste', A.contraste); b.classList.toggle('quieto', A.quieto); b.classList.toggle('zurdo', A.zurdo); $('medidor').hidden = !A.medidor; b.classList.toggle('t-botones', A.tactil === 'botones'); b.classList.toggle('t-inclinar', A.tactil === 'inclinar');
  if (de('idioma', 'lenguaje')) { traducir(); $('lema').textContent = t(A.lenguaje === 'familiar' ? 'lemaF' : 'lema'); if (!listo) $('cargaT').textContent = t('cargando'); for (const q in viejoT) delete viejoT[q]; pintarMenu(); if (k !== '*' && $('dajustes').open) hoja(); } if (RECARGA.has(k)) { sucio = true; pieAjustes(); } nCajas = 0; if (!mot?.comp) return;
  if (de('guia')) { const g = GUIAS[A.guia] ?? GUIAS.celeste; mot.guia = g; mot.flechas.material.color.set(g.fl); } if (de('brillo', 'nitidez', 'grano')) mot.ajustarFinal({ brillo: A.brillo, nitidez: A.nitidez, grano: A.grano });
  if (k === 'resolucion' || k === 'resAuto') { auto = 1; talle(); } if (['reflejos', 'oclusion', 'resplandor', 'distancia', '*'].includes(k)) { const q = { ...CALIDADES[mot.nivel], ...extras() }, cambia = q.gtao !== mot.q.gtao || q.bloom !== mot.q.bloom; for (const z of ['gtao', 'bloom', 'reflejos', 'ver']) mot.q[z] = q[z]; if (cambia) { mot.componer(); mot.luces(viaje.hora, viaje.clima); } talle(); }
  if (k === 'quieto' && E) { const M = MODOS[viaje.modo]; E.options(G, viaje.clima === 'lluvia' ? 1 : viaje.clima === 'niebla' ? .15 : 0, M.bronca, M.tiempo, M.transito, M.libre ? 1 : 0, A.quieto ? 1 : 0); }
}
alCambiar(aplicar);

// ── Arranque ──
/** Prepara todos los sombreadores y sube las texturas antes de mostrar el menú, para que no haya tirones la primera vez que aparece algo. */
async function calentar() {
  await mot.compilar(12000);
  const c = cam; for (const v of [0, 1]) { cam = v; cur.n = -1; salto = true; copiar(); const M = mezclar(1); mot.cuadros = 0; mot.cuadro({ hud: M.f.subarray(0, 256), inst: M.f.subarray(D.inst, D.inst + M.n * 10), n: M.n, cars: { f: M.f.subarray(D.cars, D.parts), u: M.u.subarray(D.cars, D.parts), n: 150, w: 32 }, parts: { f: M.f.subarray(D.parts, D.lamp), u: M.u.subarray(D.parts, D.lamp), n: 160, w: 10 }, lamp: M.u.subarray(D.lamp), fov: 60, parada: null, salto: true, mem: { f: F, u: U, props: OF.props.p } }, v, 0); await new Promise(r => setTimeout(r)); } cam = c; cur.n = -1; salto = true;
}
function fallo(x) { $('carga').hidden = false; $('menu').hidden = true; $('inicio').hidden = false; $('hud').hidden = $('prep').hidden = true; $('cargaT').textContent = x; $('riel').hidden = true; $('reintentar').hidden = false; } $('reintentar').onclick = () => location.reload();
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); parado = true; S.dormir(true); document.querySelectorAll('dialog[open]').forEach(d => d.close()); fallo(t('perdio')); });
async function abrir() {
  aplicar(); if (MOVIL) { guardar('abriendo', 1); addEventListener('pagehide', () => guardar('abriendo', 0)); } try {
    const pr = new URLSearchParams(location.search).get('calidad'), q = CALIDADES[pr] ? pr : CALIDADES[A.calidad] ? A.calidad : 'media'; if (CALIDADES[pr]) A.calidad = pr; if (!document.createElement('canvas').getContext('webgl2')) throw new Error('WebGL');
    const T = await import('./three.js'); mot = new Motor(cv, q, extras()); mot.T = T; const bytes = await bajar('bondi.wasm');
    E = (await WebAssembly.instantiate(bytes, {})).instance.exports; E.__wasm_call_ctors?.(); mem = E.memory; const Z = E.size(); G = E.blood_alloc(Z, 16) >>> 0; new Uint8Array(mem.buffer, G, Z).fill(0);
    const total = 104; let hechos = 0; const av = () => { hechos++; $('barra').style.transform = `scaleX(${Math.min(.97, hechos / total)})`; }; await Promise.race([Promise.all([document.fonts.load('400 40px Chango', 'BONDI'), document.fonts.load('800 40px Archivo', 'Av.')]), new Promise(r => setTimeout(r, 2500))]).catch(() => { });
    const [, , lista] = await Promise.all([mot.cargar(av), traerMapa('centro').then(av), fetch('datos/recorridos.json').then(r => r.json())]); abrir.pasos = hechos; RAMALES = lista; mot.componer(); talle(); mot.librea(Pr.libreaDe(Pr.P.librea));
    await empezar(0, 0); aplicar(); await calentar(); mot.soltar(); setTimeout(() => guardar('abriendo', 0), 12000); $('menu').hidden = false; $('carga').hidden = true; listo = true; antes = performance.now(); requestAnimationFrame(cuadro);
    if (esPrograma(placa()) && !navigator.webdriver) tostada(t('sinPlaca'), 14000);
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || new URLSearchParams(location.search).has('sw'))) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(r => r.active?.postMessage({ tipo: 'guardar', urls: [...new Set([...performance.getEntriesByType('resource').map(x => x.name).filter(u => u.startsWith(location.origin) && /\/(datos|fuentes)\//.test(u)), ...['json', 'bin.gz'].map(x => new URL(`datos/almagro.${x}`, location.href).href), new URL('datos/almagro_luz.webp', location.href).href])] })).catch(() => { });
  } catch (e) { console.error(e); fallo(t(/WebGL/.test(e.message) ? 'noGl' : 'noCarga')); }
}
// Para probar desde la consola y desde `pruebas/`.
window.BONDI = { ciudad: () => ciudad, buscarCasa, ramales: () => RAMALES, avanzar: p => { avanzar(p); copiar(); }, pintar, empezar, hud, mot: () => mot, parar: v => parado = v, camara: v => { cam = v; entra = 0; pasa = null; salto = true; cur.n = -1; copiar(); }, terminar: () => terminar(hud().slice()), listo: () => listo, rec: () => rec, sucesos: () => suc, prepara, viaje: () => viaje, ajuste: poner, ajustes: A, pausar, foto: entrarFoto, mirada, pasos: () => abrir.pasos, auto: () => auto, conPad };
abrir();
