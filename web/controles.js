// Teclado, pantalla táctil, inclinación y joystick. `leerMandos` junta todo en un volante, un acelerador y un freno.
import { A } from './ajustes.js';
const $ = i => document.getElementById(i), lim = (x, a = -1, b = 1) => Math.max(a, Math.min(b, x));
// El freno común no sacude al pasaje; el fuerte es para emergencias.
const SUAVE = .68;
const apretadas = new Set(), toque = { s: 0, g: 0, f: 0, l: 0, r: 0 }; let incl = 0, pad = {}, acc = {}, hayPad = false;
export const mirada = { x: 0, y: 0, zoom: 1, quieta: 0 };
export const nombreTecla = c => ({ ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: 'Espacio', Escape: 'Esc', ShiftLeft: 'Shift', ShiftRight: 'Shift der.', ControlLeft: 'Ctrl', ControlRight: 'Ctrl der.', Enter: 'Enter' })[c] ?? c.replace(/^(Key|Digit)/, '').replace('Numpad', 'Num ');
const es = (k, c) => A.teclas[k]?.includes(c), hay = k => A.teclas[k].some(c => apretadas.has(c));
export const soltar = () => { apretadas.clear(); Object.assign(toque, { s: 0, g: 0, f: 0, l: 0, r: 0 }); document.querySelectorAll('.pedal.on').forEach(b => b.classList.remove('on')); };
export const conPad = () => hayPad;

/** `acciones`: funciones para bocina, camara, radio, sonido, foto, pausa y suelta. `activo` dice si se está manejando. */
export function enchufar(acciones, activo) {
  acc = acciones;
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || !activo()) return; const c = e.code; if (['g', 'f', 'l', 'r', 'fuerte'].some(k => es(k, c))) { apretadas.add(c); e.preventDefault(); return; }
    for (const k of ['bocina', 'camara', 'radio', 'sonido', 'foto', 'pausa', 'si', 'no']) if (es(k, c)) { e.preventDefault(); if (!e.repeat) acc[k]?.(); return; }
  });
  addEventListener('keyup', e => { apretadas.delete(e.code); if (es('bocina', e.code)) acc.suelta?.(); });
  addEventListener('blur', soltar); for (const e of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(e, x => x.preventDefault(), { passive: false }); addEventListener('contextmenu', e => { if (!e.target.closest?.('a,pre')) e.preventDefault(); });
  const tactil = () => document.body.classList.add('touch'); if (matchMedia('(pointer:coarse)').matches) tactil(); addEventListener('pointerdown', e => { if (e.pointerType === 'touch') tactil(); }, true);
  // Volante: se arrastra de costado desde donde se apoya el dedo.
  const v = $('volante'); let id = null, x0 = 0; v.addEventListener('pointerdown', e => { id = e.pointerId; x0 = e.clientX; try { v.setPointerCapture(id); } catch { } e.preventDefault(); }); v.addEventListener('pointermove', e => { if (e.pointerId === id) toque.s = lim((e.clientX - x0) / 62 * A.sensibilidad); }); for (const q of ['pointerup', 'pointercancel']) v.addEventListener(q, e => { if (e.pointerId === id) { id = null; toque.s = 0; } });
  for (const [i, k] of [['gas', 'g'], ['freno', 'f'], ['izq', 'l'], ['der', 'r']]) { const b = $(i); b.addEventListener('pointerdown', e => { toque[k] = k === 'f' && e.offsetY > b.clientHeight * .36 ? SUAVE : 1; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch { } e.preventDefault(); }); for (const q of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(q, () => { toque[k] = 0; b.classList.remove('on'); }); }
  addEventListener('deviceorientation', e => { if (A.tactil !== 'inclinar' || e.gamma == null) return; const a = screen.orientation?.angle ?? window.orientation ?? 0, g = a === 90 ? e.beta : a === 270 || a === -90 ? -e.beta : e.gamma; incl = Math.abs(g) < 3 ? 0 : lim((g - Math.sign(g) * 3) / 24 * A.sensibilidad); });
  // Mirar alrededor: arrastrar sobre la escena; con dos dedos o la rueda, acercar.
  const c = $('c'), P = new Map(); let d0 = 0; c.addEventListener('pointerdown', e => { P.set(e.pointerId, [e.clientX, e.clientY]); d0 = 0; try { c.setPointerCapture(e.pointerId); } catch { } });
  c.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d0) mirada.zoom = lim(mirada.zoom * d0 / d, .45, 2.6); d0 = d; return; } mirada.x += dx * .0055; mirada.y = lim(mirada.y + dy * .0035, -.5, 1.1); mirada.quieta = 0; });
  for (const q of ['pointerup', 'pointercancel']) c.addEventListener(q, e => { P.delete(e.pointerId); d0 = 0; }); c.addEventListener('wheel', e => { e.preventDefault(); mirada.zoom = lim(mirada.zoom * (1 + Math.sign(e.deltaY) * .08), .45, 2.6); }, { passive: false });
  addEventListener('gamepadconnected', () => hayPad = true); addEventListener('gamepaddisconnected', () => hayPad = !!leerPad());
}
/** En iPhone hay que pedir permiso para usar la inclinación, y solo se puede desde un toque. */
export const pedirInclinacion = async () => { try { return await window.DeviceOrientationEvent?.requestPermission?.() ?? 'granted'; } catch { return 'denied'; } };
const leerPad = () => { try { return [...navigator.getGamepads?.() ?? []].find(p => p?.connected); } catch { return null; } };

/** Joystick: botones recién apretados. En los menús mueve el foco; manejando, hace las acciones. */
export function joystick(menu) {
  const p = leerPad(); if (!p) return; hayPad = true; const b = i => !!p.buttons[i]?.pressed, ya = i => { const a = b(i), r = a && !pad[i]; pad[i] = a; return r; }, ejeY = p.axes[1] ?? 0, mueve = Math.abs(ejeY) > .6 ? Math.sign(ejeY) : 0, pal = mueve && mueve !== pad.e ? mueve : 0; pad.e = mueve;
  const [a, B, x, y, lb, rb, , , , start, , , ar, ab, iz, de] = [...Array(16).keys()].map(ya);
  if (menu) {
    const f = [...menu.querySelectorAll('button,select,input,a[href]')].filter(e => !e.disabled && e.offsetParent), i = f.indexOf(document.activeElement), va = d => f[(i + d + f.length) % f.length]?.focus(), o = document.activeElement;
    if (ar || pal < 0) va(i < 0 ? 0 : -1); if (ab || pal > 0) va(1); if (iz || de) { const s = de ? 1 : -1; if (o?.type === 'range') { s > 0 ? o.stepUp() : o.stepDown(); o.dispatchEvent(new Event('input', { bubbles: true })); } else if (o?.tagName === 'SELECT') { o.selectedIndex = lim(o.selectedIndex + s, 0, o.options.length - 1); o.dispatchEvent(new Event('change', { bubbles: true })); } else va(s); }
    if (a) (i < 0 ? f[0]?.focus() : o.click()); if (B) { const d = menu.closest('dialog'); if (d) d.close(); else if (menu.id === 'prep') document.getElementById('pVol').click(); } if (start && menu.id === 'dpausa') menu.close(); return;
  }
  if (a) acc.bocina?.(); if (!b(0) && pad.boc) acc.suelta?.(); pad.boc = b(0); if (y) acc.camara?.(); if (start) acc.pausa?.(); if (rb || lb) acc.radio?.(); if (x) acc.foto?.(); if (ar) acc.si?.(); if (ab) acc.no?.();
}
export function temblar(f, ms) { if (!A.vibrar) return; navigator.vibrate?.(ms * .4); const p = leerPad(); p?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: f, weakMagnitude: f * .6 }).catch?.(() => { }); }

export function leerMandos(dt, andando) {
  const p = leerPad(), z = v => { const a = Math.abs(v ?? 0); return a < .12 ? 0 : Math.sign(v) * ((a - .12) / .88) ** 1.4; }; let s = (hay('r') || toque.r ? 1 : 0) - (hay('l') || toque.l ? 1 : 0); s = s * Math.min(1, A.sensibilidad) + (A.tactil === 'volante' ? toque.s : 0) + (A.tactil === 'inclinar' && document.body.classList.contains('touch') ? incl : 0);
  let g = hay('g') || toque.g ? 1 : 0, f = hay('fuerte') ? 1 : hay('f') ? SUAVE : toque.f;
  if (p) { s += z(p.axes[0]) * A.sensibilidad; g = Math.max(g, p.buttons[7]?.value ?? 0); f = Math.max(f, p.buttons[6]?.value ?? 0); const mx = z(p.axes[2]), my = z(p.axes[3]); if (mx || my) { mirada.x -= mx * dt * 2.6; mirada.y = lim(mirada.y + my * dt * 1.6, -.5, 1.1); mirada.quieta = 0; } }
  // La mirada vuelve sola al frente cuando el colectivo anda.
  mirada.quieta += dt; if (mirada.quieta > 1.4 && andando) { const k = Math.exp(-dt * 3); mirada.x *= k; mirada.y *= k; }
  return { s: lim(s), g, f };
}
