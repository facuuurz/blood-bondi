// Récords, estrellas, objetivos, logros, libreas y desafío del día. Todo queda en el dispositivo.
import { leer, guardar } from './ajustes.js';
export const P = Object.assign({ ramales: {}, logros: [], librea: 'clasica', pasajeros: 0, noches: [], desafios: {} }, leer('progreso', {}));
const fijar = () => guardar('progreso', P);
export const LIBREAS = [{ id: 'clasica', pide: 0 }, { id: 'parque', a: 0x17602f, b: 0xe3b21f, techo: 0xeaf3dc, pide: 1 }, { id: 'once', a: 0x4a2789, b: 0xe06f1c, techo: 0xefe6fb, pide: 3 }, { id: 'rio', a: 0x0c7f8a, b: 0x12366b, techo: 0xdff3f3, pide: 5 }, { id: 'mostaza', a: 0x741c1c, b: 0xd9981a, techo: 0xffebb8, pide: 8 }, { id: 'rosa', a: 0x93285a, b: 0xe4889f, techo: 0xffe0e2, pide: 11 }];
export const LOGROS = ['primera', 'santo', 'guante', 'racha', 'lluvia', 'noche', 'cuatro', 'pico', 'desafio', 'finito', 'foto', 'cien', 'trambondi'];
export const estrellas = () => Object.values(P.ramales).reduce((a, r) => a + (r.estrellas ?? 0), 0);
export const libreaDe = id => LIBREAS.find(l => l.id === id) ?? LIBREAS[0];
export const elegirLibrea = id => { const l = libreaDe(id); if (estrellas() < l.pide) return false; P.librea = id; fijar(); return true; };
export const borrar = () => { Object.assign(P, { ramales: {}, logros: [], librea: 'clasica', pasajeros: 0, noches: [], desafios: {} }); fijar(); };
/** Puntos que piden la segunda y la tercera estrella. */
export const metas = paradas => [800 * paradas, 1500 * paradas];

const azar = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const semilla = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
/** El viaje del día: el mismo para todos los que juegan en esa fecha. */
export function desafio(d = new Date()) {
  const f = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, s = semilla('bondi' + f), r = azar(s), de = l => l[r() * l.length | 0];
  return { fecha: f, semilla: s & 0x7fffffff, ramal: r() * 4 | 0, hora: de(['dia', 'tarde', 'noche']), clima: de(['despejado', 'lluvia', 'lluvia', 'niebla']), modo: de(['recorrido', 'pico']) };
}
/** Tres objetivos para el viaje. `h` es el tablero que llena Blood. */
export function objetivos(s, paradas, modo) {
  const r = azar(s), n = paradas, l = [
    { id: 'choques', n: modo === 'pico' ? 4 : 2, ok: (h, n) => h[4] <= n }, { id: 'rojos', ok: h => h[7] === 0 }, { id: 'perfectas', n: Math.ceil(n * .5), ok: (h, n) => h[106] >= n }, { id: 'racha', n: 15, ok: (h, n) => h[112] >= n },
    { id: 'finitas', n: 2, ok: (h, n) => h[107] >= n }, { id: 'bronca', n: modo === 'pico' ? 30 : 15, ok: (h, n) => h[6] < n }, { id: 'saltear', ok: h => h[19] === 0 }, { id: 'verdes', n: 8, ok: (h, n) => h[108] >= n }, ...(modo === 'paseo' ? [] : [{ id: 'hora', ok: h => h[1] >= 0 }])];
  const e = []; while (e.length < 3) e.push(l.splice(r() * l.length | 0, 1)[0]); return e;
}
/** Anota el resultado de un viaje y devuelve qué hubo de nuevo. */
export function anotar({ ramal, modo, hora, clima, h, paradas, objs, des }) {
  const llego = h[0] === 2, cumplidos = objs.map(o => llego && o.ok(h, o.n)), puntos = Math.round(h[100] + cumplidos.filter(Boolean).length * 500), m = metas(paradas);
  const est = !llego ? 0 : modo === 'paseo' ? 1 : 1 + m.filter(x => puntos >= x).length, falta = llego && modo !== 'paseo' ? m.find(x => puntos < x) : null, antesE = estrellas();
  const R = P.ramales[ramal] ??= { puntos: 0, estrellas: 0 }, record = llego && puntos > R.puntos && R.puntos > 0; if (llego) { R.puntos = Math.max(R.puntos, puntos); R.estrellas = Math.max(R.estrellas, est); R.hecho = true; }
  P.pasajeros += h[8]; if (llego && hora === 'noche' && !P.noches.includes(ramal)) P.noches.push(ramal); if (llego && des) P.desafios[des] = Math.max(P.desafios[des] ?? 0, puntos);
  const nuevos = []; const dar = (id, si) => { if (si && logro(id)) nuevos.push(id); };
  dar('primera', llego); dar('santo', llego && h[6] === 0); dar('guante', llego && h[106] >= paradas); dar('racha', h[112] >= 30); dar('lluvia', llego && clima === 'lluvia' && h[4] === 0); dar('noche', P.noches.length >= 2);
  dar('cuatro', Object.values(P.ramales).filter(r => r.hecho).length >= 4); dar('pico', modo === 'pico' && est === 3); dar('desafio', llego && des); dar('finito', h[107] >= 5); dar('cien', P.pasajeros >= 500);
  const despues = estrellas(), libreas = LIBREAS.filter(l => l.pide > antesE && l.pide <= despues).map(l => l.id); fijar(); return { llego, puntos, est, falta: falta ? falta - puntos : 0, record, cumplidos, nuevos, libreas };
}
export function logro(id) { if (P.logros.includes(id)) return false; P.logros.push(id); fijar(); return true; }
