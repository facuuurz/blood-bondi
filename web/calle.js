// Cosas de la calle que no están en el mapa: rieles viejos de tranvía, manchas de las paradas y, cerca de la cámara,
// los canteros de los árboles con sus raíces, las bolsas junto al contenedor y lo que va quedando en la vereda.
import * as T from './three.js';
const az = k => { const v = Math.sin(k * 127.1) * 43758.5453; return v - Math.floor(v); };

/** Rieles que quedaron del tranvía: dos tiras de acero con su franja de adoquín. Casi todos, en el sur. */
export function rieles(mot, d) {
  if (!d.ejes) return; const sur = d.meta.limites[3] > 2000, b = [[], [], []], r = [[], [], []];
  const cinta = (Q, e, o, w, y) => { const [p, n, ix] = Q, P = e.p, N = P.length / 2; for (let i = 0; i < N; i++) { const a = Math.max(0, i - 1), c = Math.min(N - 1, i + 1); let ux = P[c * 2] - P[a * 2], uz = P[c * 2 + 1] - P[a * 2 + 1]; const l = Math.hypot(ux, uz) || 1; ux /= l; uz /= l; for (const s of [o - w, o + w]) { p.push(P[i * 2] - uz * s, y, P[i * 2 + 1] + ux * s); n.push(0, 1, 0); } if (i) { const k = p.length / 3; ix.push(k - 4, k - 3, k - 2, k - 2, k - 3, k - 1); } } };
  d.ejes.forEach((e, i) => { const z = e.p[(e.p.length >> 2) * 2 + 1]; if (e.l < 45 || e.w < 7 || e.w > (sur && z > 1300 ? 28 : 16) || az(i + 3) > (sur && z > 1300 ? .4 : .05)) return; const o = (az(i + 9) - .5) * (e.w - 5) * .5; cinta(b, e, o, 1.25, .007); for (const s of [-.72, .72]) cinta(r, e, o + s, .035, .0095); });
  const malla = (Q, mt) => { if (!Q[0].length) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(Q[0], 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Q[1], 3)); g.setIndex(Q[2]); const o = new T.Mesh(g, mt); o.receiveShadow = true; mot.mapa.add(o); mot.pisos.push(o); };
  malla(b, mot.ms.franja ??= mot.matSuelo('empedrado', { rel: '1.5', mat: { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -12, side: T.DoubleSide } }));
  malla(r, mot.ms.riel ??= mot.vestir(new T.MeshStandardMaterial({ color: 0x8d8a86, metalness: .9, roughness: .32, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -24 }), { claves: 'riel' }));
}

/** Aceite y frenadas donde para el colectivo y antes de cada semáforo. `pone` viene de Motor.calcos. */
export function manchas(d, K, pone) {
  const ac = K.filter(k => /aceite/.test(k.nombre)), fr = K.filter(k => /frenada/.test(k.nombre)); let n = 1;
  for (const r of d.recorridos) { const p = r.p, en = s => { let a = 0, b = p.length / 3 - 1; while (b - a > 1) { const m = a + b >> 1; if (p[m * 3 + 2] < s) a = m; else b = m; } return [p[a * 3], p[a * 3 + 1], Math.atan2(p[b * 3 + 1] - p[a * 3 + 1], p[b * 3] - p[a * 3])]; }, va = (k, s, o, e) => { if (!k || s < 2) return; const [x, z, a] = en(s), c = Math.cos(a), t = Math.sin(a); pone(k, x - t * o, z + c * o, a + (/frenada/.test(k.nombre) ? Math.PI * (az(n) > .5) : az(n++) * 6.28), e); };
    for (const q of r.paradas) { for (let i = 0; i < 7; i++) va(ac[i % ac.length], q.s - 7 + az(n++) * 11, (az(n++) - .5) * 1.5, .7 + az(n++) * .8); va(fr[0], q.s - 9 - az(n++) * 4, .85, 1); va(fr[0], q.s - 9, -.85, .9); }
    for (const c of r.cruces) { for (let i = 0; i < 3; i++) va(ac[i % ac.length], c[0] - 9 - az(n++) * 9, (az(n++) - .5) * 1.6, .6 + az(n++) * .6); if (az(n++) > .5) va(fr[0], c[0] - 13, .85, 1); } }
}
