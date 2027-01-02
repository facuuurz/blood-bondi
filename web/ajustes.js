// Ajustes del jugador. Viven en el navegador y nunca salen de ahí.
const LS = 'bondi.';
export const guardar = (k, v) => { try { localStorage.setItem(LS + k, typeof v === 'string' ? v : JSON.stringify(v)); } catch { } };
export const leer = (k, si = null) => { try { const v = localStorage.getItem(LS + k); if (v == null) return si; try { return JSON.parse(v); } catch { return v; } } catch { return si; } };

const poco = matchMedia('(prefers-reduced-motion:reduce)').matches, dedo = matchMedia('(pointer:coarse)').matches, mem = navigator.deviceMemory ?? 8;
export const FABRICA = {
  idioma: /^es/i.test(navigator.language) ? 'es' : 'en',
  calidad: dedo || mem <= 4 ? 'baja' : 'media', resolucion: 1, resAuto: true, tope: 0, sombras: 'auto', reflejos: 'auto', oclusion: 'auto', resplandor: 'auto', distancia: 'auto', nitidez: .35, grano: poco ? 0 : .5, brillo: 1,
  vGeneral: .8, vMotor: .8, vEfectos: .9, vRadio: .55, vVoces: .9, emisora: 'cumbia', hablar: true,
  sensibilidad: 1, tactil: 'volante', zurdo: false, vibrar: true,
  teclas: { g: ['ArrowUp', 'KeyW'], f: ['ArrowDown', 'KeyS'], l: ['ArrowLeft', 'KeyA'], r: ['ArrowRight', 'KeyD'], fuerte: ['Space'], bocina: ['KeyH', 'KeyB'], si: ['KeyE'], no: ['KeyQ'], camara: ['KeyC'], radio: ['KeyR'], sonido: ['KeyM'], foto: ['KeyF'], pausa: ['Escape', 'KeyP'] },
  lenguaje: 'porteno', letra: 1, contraste: false, guia: 'celeste', quieto: poco, volanteAsist: false, acelAuto: false, frenoAsist: false, velocidad: 1, globos: true, charla: 'normal', medidor: false, lenteCab: 60, asiento: 0, manos: true,
};
const g = leer('ajustes', {}) ?? {}, viejo = leer('calidad');
export const A = { ...FABRICA, ...(viejo ? { calidad: viejo } : {}), ...g, teclas: { ...FABRICA.teclas, ...(g.teclas ?? {}) } };
const oyen = new Set();
export const alCambiar = f => oyen.add(f);
export function poner(k, v) { A[k] = v; guardar('ajustes', A); oyen.forEach(f => f(k, v)); }
export function deFabrica() { const i = A.idioma; Object.assign(A, structuredClone(FABRICA), { idioma: i }); try { localStorage.removeItem(LS + 'calidad'); } catch { } guardar('ajustes', A); oyen.forEach(f => f('*')); }

/** Lo que cambia respecto de la calidad elegida, en el formato de CALIDADES de motor.js. */
/** En los teléfonos, texturas más chicas y carga de a una. Si la vez anterior no llegó a abrir, todavía más liviano. */
export const MOVIL = dedo; const justo = dedo && leer('abriendo', 0) > 0;
export function extras() {
  const e = dedo ? { deAUno: true, maxT: justo ? 512 : 768, ...(justo ? { tex: 256, sombra: 512, lejos: 70, ver: 260, espejo: 4 } : {}) } : {}; if (A.sombras !== 'auto') Object.assign(e, { bajas: { sombra: 1024, casc: 2, lejos: 90 }, medias: { sombra: 2048, casc: 3, lejos: 190 }, altas: { sombra: 4096, casc: 3, lejos: 300 } }[A.sombras]);
  if (A.reflejos !== 'auto') e.reflejos = { no: 0, medios: 2.5, altos: 1.25 }[A.reflejos]; if (A.oclusion !== 'auto') e.gtao = A.oclusion === 'si'; if (A.resplandor !== 'auto') e.bloom = A.resplandor === 'si';
  if (A.distancia !== 'auto') e.ver = { corta: 380, media: 750, larga: 1500 }[A.distancia]; return e;
}
