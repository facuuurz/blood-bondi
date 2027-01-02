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

/** Grilla de cordones: dice a cuántos metros está el cordón saliendo desde un punto en una dirección. */
class Cordones {
  constructor(l) { this.g = new Map(); this.L = 12; for (const c of l) for (let i = 0; i + 3 < c.length; i += 2) { const s = [c[i], c[i + 1], c[i + 2], c[i + 3]], k = this.L; for (let x = Math.floor(Math.min(s[0], s[2]) / k); x <= Math.floor(Math.max(s[0], s[2]) / k); x++) for (let z = Math.floor(Math.min(s[1], s[3]) / k); z <= Math.floor(Math.max(s[1], s[3]) / k); z++) { const q = x * 100003 + z; let a = this.g.get(q); if (!a) this.g.set(q, a = []); a.push(s); } } }
  cerca(x, z) { const o = new Set(), k = this.L, X = Math.floor(x / k), Z = Math.floor(z / k); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const s of this.g.get((X + i) * 100003 + Z + j) ?? []) o.add(s); return o; }
  /** Distancia en la dirección (dx, dz) y el tramo que toca; null si no hay cordón a menos de `max`. */
  rayo(x, z, dx, dz, max) { let b = max, t = null; for (const s of this.cerca(x, z)) { const ex = s[2] - s[0], ez = s[3] - s[1], det = dx * ez - dz * ex; if (Math.abs(det) < 1e-6) continue; const a = ((s[0] - x) * ez - (s[1] - z) * ex) / det, u = ((s[0] - x) * dz - (s[1] - z) * dx) / det; if (a > .05 && a < b && u >= 0 && u <= 1) { b = a; t = s; } } return t && { d: b, s: t }; }
  lejos(x, z) { let b = 99; for (const s of this.cerca(x, z)) { const dx = s[2] - s[0], dz = s[3] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1))); b = Math.min(b, Math.hypot(s[0] + dx * t - x, s[1] + dz * t - z)); } return b; }
}

/** Baldosa de cada frente, desde la pared hasta el cordón, y rampas donde empieza cada senda. Todo en una malla. */
export function veredas(mot, d) {
  const C = new Cordones(d.cordones), p = [], dat = [], an = [], ix = []; d.canteros = null;
  const cara = (v, t, sem, a) => { const n = p.length / 3; for (const q of v) { p.push(q[0], q[1], q[2]); dat.push(q[3], q[4], t, sem); an.push(a); } ix.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  for (const f of d.frentes ?? []) { const [ax, az_, bx, bz] = f, l = Math.hypot(bx - ax, bz - az_), sem = f[6] % 9973; if (l < 2.5) continue; const t = [0, 0, 1, 2, 3, 1, 4, 2, 0, 3][Math.floor(az(sem) * 10)]; if (!t) continue; const ux = (bx - ax) / l, uz = (bz - az_) / l, nx = -uz, nz = ux, A = C.rayo(ax + ux * .05, az_ + uz * .05, nx, nz, 7.5), B = C.rayo(bx - ux * .05, bz - uz * .05, nx, nz, 7.5); if (!A || !B || A.d < 1 || B.d < 1 || Math.abs(A.d - B.d) > 1.5) continue; const a = A.d - .17, b = B.d - .17, y = .1432; cara([[ax, y, az_, 0, 0], [bx, y, bz, l, 0], [bx + nx * b, y, bz + nz * b, l, b], [ax + nx * a, y, az_ + nz * a, 0, a]], t, sem, (a + b) / 2); }
  // Rampas: desde la primera y la última franja de cada senda se busca el cordón.
  const ya = []; for (const q of d.marcas) { if (q.t !== 2) continue; const v = q.p, x = (v[0] + v[4]) / 2, z = (v[1] + v[5]) / 2, l1 = Math.hypot(v[2] - v[0], v[3] - v[1]), l2 = Math.hypot(v[4] - v[2], v[5] - v[3]), i = l1 < l2 ? 0 : 2, L = Math.min(l1, l2) || 1, dx = (v[i + 2] - v[i]) / L, dz = (v[i + 3] - v[i + 1]) / L; for (const s of [1, -1]) { const r = C.rayo(x, z, dx * s, dz * s, 3.2); if (!r) continue; const S = r.s, l = Math.hypot(S[2] - S[0], S[3] - S[1]) || 1; let tx = (S[2] - S[0]) / l, tz = (S[3] - S[1]) / l, nx = -tz, nz = tx; if (nx * dx * s + nz * dz * s < 0) { nx = -nx; nz = -nz; } if (nx * dx * s + nz * dz * s < .8) continue; const X = x + dx * s * r.d, Z = z + dz * s * r.d; if (ya.some(k => Math.abs(k[0] - X) < 2.5 && Math.abs(k[1] - Z) < 2.5)) continue; ya.push([X, Z]); const w = .75, P = (u, o, y) => [X + tx * u + nx * o, y, Z + tz * u + nz * o, u + w, o]; cara([P(-w, .17, .1445), P(w, .17, .1445), P(w, 1.35, .1445), P(-w, 1.35, .1445)], 5, 1, 1); cara([P(-w, -.42, .012), P(w, -.42, .012), P(w, .18, .156), P(-w, .18, .156)], 6, 1, 1); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(p.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('dat', new T.Float32BufferAttribute(dat, 4)); g.setAttribute('anV', new T.Float32BufferAttribute(an, 1)); g.setIndex(new T.BufferAttribute(new Uint32Array(ix), 1));
  const o = new T.Mesh(g, mot.ms.baldosas ??= mot.matSuelo('baldosas', { rel: '1.3', mat: { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -10, side: T.DoubleSide } })); o.receiveShadow = true; mot.mapa.add(o); mot.pisos.push(o); d.rampas = ya.length; return C;
}

const MAX = { media: 900, alta: 1800, ultra: 2600 }, RADIO = { media: 26, alta: 42, ultra: 55 };
/** Lo de la vereda que solo se ve de cerca: tierra y raíces al pie de los árboles, bolsas de basura. */
export class Vereda {
  constructor(mot) { this.mot = mot; const n = MAX[mot.nivel]; if (!n) return; this.R = RADIO[mot.nivel]; const m = mot.vestir(new T.MeshStandardMaterial({ roughness: .8 }), { claves: 'frentes' }); this.o = [[new T.BoxGeometry(1, 1, 1), n], [new T.IcosahedronGeometry(.5, 1), n >> 2]].map(([g, n]) => { const o = new T.InstancedMesh(g, m, n); o.setColorAt(0, new T.Color(1, 1, 1)); o.count = 0; o.frustumCulled = false; o.receiveShadow = true; o.matrixAutoUpdate = false; mot.esc.add(o); return { o, n: 0, max: n }; }); this.M = new T.Matrix4(); this.Q = new T.Quaternion(); this.E = new T.Euler(0, 0, 0, 'YXZ'); this.P = new T.Vector3(); this.S = new T.Vector3(); this.c = new T.Color(); }
  ponerMapa(d, C) { if (!this.o) return; this.en = null; this.pies = []; const a = d.arboles; for (let i = 0; i < a.length; i += 4) { const q = C.lejos(a[i], a[i + 1]); if (q > .35 && q < 2.4) this.pies.push(a[i], a[i + 1], i); } this.tachos = (d.muebles ?? []).filter(m => m[0] === 'contenedor'); this.C = C; }
  cuadro(px, pz) {
    if (!this.o || !this.pies || (this.en && Math.hypot(px - this.en[0], pz - this.en[1]) < 8)) return; this.en = [px, pz]; for (const q of this.o) q.n = 0; const R = this.R;
    const pon = (f, x, y, z, sx, sy, sz, h, gy = 0, gx = 0, gz = 0) => { const q = this.o[f]; if (q.n >= q.max) return; this.M.compose(this.P.set(x, y, z), this.Q.setFromEuler(this.E.set(gx, gy, gz)), this.S.set(sx, sy, sz)).toArray(q.o.instanceMatrix.array, q.n * 16); this.c.setHex(h).toArray(q.o.instanceColor.array, q.n++ * 3); };
    for (let i = 0; i < this.pies.length; i += 3) { const x = this.pies[i], z = this.pies[i + 1], k = this.pies[i + 2]; if (Math.abs(x - px) > R || Math.abs(z - pz) > R) continue; let g = 0; for (const s of this.C.cerca(x, z)) { g = -Math.atan2(s[3] - s[1], s[2] - s[0]); break; } const c = Math.cos(g), t = -Math.sin(g), L = .46 + az(k) * .12, en = (u, v) => [x + c * u - t * v, z + t * u + c * v];
      pon(0, x, .142, z, L * 2, .02, L * 2, [0x4a3625, 0x54402c, 0x3d2e20][k % 3], g); if (az(k + 1) < .6) for (const [u, v, a, b] of [[0, L, L * 2 + .08, .07], [0, -L, L * 2 + .08, .07], [L, 0, .07, L * 2], [-L, 0, .07, L * 2]]) { const [X, Z] = en(u, v); pon(0, X, .152, Z, a, .05, b, 0x9a958a, g); }
      // Raíces que levantan el piso: baldosas torcidas alrededor.
      if (az(k + 2) < .38) for (let j = 0; j < 5; j++) { const a = az(k + j * 3) * 6.28, r = L + .16 + az(k + j) * .3, [X, Z] = en(Math.cos(a) * r, Math.sin(a) * r); pon(0, X, .165 + az(j + k) * .03, Z, .2, .03, .2, [0xb9ab90, 0xa89b84, 0x8f887b][j % 3], g + az(j) * .5, (az(k + j * 7) - .5) * .5, (az(k + j * 5) - .5) * .5); }
      for (let j = 0; j < 3; j++) if (az(k + j * 11) < .5) { const [X, Z] = en((az(k + j) - .5) * L * 1.5, (az(k + j * 2) - .5) * L * 1.5); pon(1, X, .17, Z, .12, .09, .12, 0x4f6f33); }
    }
    for (const [, x, z, a] of this.tachos) { if (Math.abs(x - px) > R || Math.abs(z - pz) > R) continue; const k = Math.round(x * 7 + z * 3), n = Math.floor(az(k) * 6); for (let j = 0; j < n; j++) { const u = (az(k + j * 3) > .5 ? 1 : -1) * (1.15 + az(k + j) * .5), v = (az(k + j * 5) - .5) * .7, X = x + Math.cos(a) * u - Math.sin(a) * v, Z = z + Math.sin(a) * u + Math.cos(a) * v, e = .38 + az(k + j * 7) * .2, h = [0x17181a, 0x1c1d20, 0x1f4a2a, 0xd9d9d4][Math.floor(az(k + j * 9) * 4)]; const D = Math.hypot(X - x, Z - z); if (this.C.rayo(x, z, (X - x) / D, (Z - z) / D, D + e)) continue; pon(1, X, .14 + e * .38, Z, e, e * .85, e, h, az(j) * 3); pon(1, X, .14 + e * .8, Z, e * .22, e * .3, e * .22, h); } if (az(k + 4) < .3) pon(0, x - Math.sin(a) * .9, .3, z + Math.cos(a) * .9, .5, .32, .38, 0xa9824f, az(k) * 3); }
    for (const { o, n } of this.o) { o.count = n; o.visible = n > 0; for (const [a, w] of [[o.instanceMatrix, 16], [o.instanceColor, 3]]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * w); a.needsUpdate = true; } }
  }
}
