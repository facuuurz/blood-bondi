// Volumen de los frentes que están cerca: marcos, puertas, umbrales, zócalos, cajas de persiana y lo que cada comercio saca a la vereda.
// De lejos queda la versión plana. Son tres mallas repetidas (caja, tarro y bola), así que cuesta tres órdenes de dibujo.
import * as T from './three.js';
import { FRENTE } from './locales.js';

/** Lo que Blood manda de cada local en un solo número. */
export const local = v => ({ rubro: v % 100, toldo: (v / 100 | 0) % 10, nombre: (v / 1000 | 0) % 10, color: (v / 10000 | 0) % 20, abre: v / 200000 | 0 });
export const cerrado = (v, noche) => { const a = v / 200000 | 0; return a === 0 || (a === 1 && noche > .5); };
// Los mismos colores que `paint` en edificios.blood.
const PARED = [0xffffff, 0xf7ecd6, 0xf2e0bf, 0xe2f0df, 0xd8e4ef, 0xf4dce2, 0xeac49c, 0xc0cfa9, 0xa8b9cd, 0xc8a29a, 0xaca8a8, 0x88827c, 0xf0dca9, 0xb4c0c6, 0xdcb48f, 0xe8e8e8];
export const PERSIANA = [0x9aa0a2, 0x6f777a, 0x2f5140, 0xc9c6bc, 0x35506b, 0x7a2a26];
const MAX = { media: 900, alta: 2600, ultra: 3600 }, RADIO = { media: 30, alta: 46, ultra: 58 };

export class Frentes {
  constructor(mot) {
    this.mot = mot; const n = MAX[mot.nivel]; if (!n) return; this.R = RADIO[mot.nivel];
    const G = [new T.BoxGeometry(1, 1, 1), new T.CylinderGeometry(.5, .36, 1, 12), new T.IcosahedronGeometry(.5, 1)].map(g => g.translate(0, 0, .5)), m = this.mat = mot.vestir(new T.MeshStandardMaterial({ roughness: .55, metalness: .05 }), { claves: 'frentes' });
    this.o = G.map((g, i) => { const o = new T.InstancedMesh(g, m, i ? n >> 1 : n); o.setColorAt(0, new T.Color(1, 1, 1)); o.count = 0; o.frustumCulled = false; o.castShadow = false; o.receiveShadow = true; o.matrixAutoUpdate = false; o.instanceMatrix.setUsage(T.DynamicDrawUsage); mot.esc.add(o); return { o, M: o.instanceMatrix.array, C: o.instanceColor.array, n: 0, max: i ? n >> 1 : n }; }); this.en = null; this.c = new T.Color(); this.p = new T.Color();
  }
  /** `l` son grupos de locales: x, y, dirección a la calle, ancho y lo que Blood dice de cada uno. */
  cuadro(px, pz, noche, l) {
    if (!this.o) return; const nv = noche > .5; if (this.en && Math.hypot(px - this.en[0], pz - this.en[1]) < 6 && this.cu === this.mot.luzCambio && this.nv === nv) return;
    this.en = [px, pz]; this.cu = this.mot.luzCambio; this.nv = nv; const L = []; for (const f of l()) for (let i = 0; i < f.length; i += 6) { const d = Math.hypot(f[i] - px, f[i + 1] - pz); if (d < this.R) L.push([d, f, i]); } L.sort((a, b) => a[0] - b[0]);
    const c = this.c, pa = this.p, [cajas] = this.o; for (const q of this.o) q.n = 0;
    for (const [d, f, i] of L) {
      if (cajas.n > cajas.max - 60) break; const X = f[i], Z = f[i + 1], nx = f[i + 2], nz = f[i + 3], w = f[i + 4], q = local(f[i + 5]), F = FRENTE[q.rubro]; if (!F) continue;
      // `s` corre de 0 a 6 sobre el ancho del local; a lo lejos el saliente se aplana para que no se note cuándo aparece.
      const tx = nz, tz = -nx, k = w / 6, sal = Math.min(1, (this.R - d) / 9), azar = Math.abs(Math.sin(X * 12.9898 + Z * 78.233) * 43758.5) % 1, cerro = cerrado(f[i + 5], noche);
      // Caja de s0 a s1, de y0 a y1, que sale de la pared entre a y b.
      const caja = (s0, s1, y0, y1, b, col, a = 0, giro = 0, forma = 0) => { const Q = this.o[forma], { M, C, n } = Q; if (n >= Q.max) return; const an = (s1 - s0) * k, al = y1 - y0, me = (s0 + s1) / 2 * k - w / 2, e = n * 16, a1 = a * (b > .25 ? 1 : sal), pr = Math.max((b - a) * (b > .25 ? 1 : sal), .002), cg = Math.cos(giro), sg = Math.sin(giro), rx = tx * cg + nx * sg, rz = tz * cg + nz * sg, ux = nx * cg - tx * sg, uz = nz * cg - tz * sg;
        M[e] = rx * an; M[e + 1] = 0; M[e + 2] = rz * an; M[e + 3] = 0; M[e + 4] = 0; M[e + 5] = al; M[e + 6] = 0; M[e + 7] = 0; M[e + 8] = ux * pr; M[e + 9] = 0; M[e + 10] = uz * pr; M[e + 11] = 0; M[e + 12] = X + tx * me + nx * a1; M[e + 13] = (y0 + y1) / 2; M[e + 14] = Z + tz * me + nz * a1; M[e + 15] = 1; col.toArray(C, n * 3); Q.n++; };
      pa.setHex(PARED[q.color]); const de = h => c.setHex(h).multiply(pa), solo = h => c.setHex(h), [pared, marco, zoc, px_] = F;
      // Pilares, dintel con la caja de la persiana y cornisa.
      caja(0, .25, .1, 3.0, .11, de(pared)); caja(5.75, 6, .1, 3.0, .11, de(pared)); caja(0, .26, .1, .62, .14, de(zoc)); caja(5.74, 6, .1, .62, .14, de(zoc)); caja(.2, 5.8, 2.86, 3.08, .19, solo(0x80868a)); caja(0, 6, 4.02, 4.14, .2, solo(0xcfc8b8));
      if (cerro) {
        // Persiana baja: guías a los costados, zócalo de la persiana y candados.
        const cp = PERSIANA[Math.floor(azar * 97) % PERSIANA.length]; for (const s of [.25, 5.69]) caja(s, s + .06, .1, 2.86, .09, solo(0x6a7074)); caja(.3, 5.7, .15, .25, .07, solo(cp)); for (const s of [1.5, 4.5]) caja(s - .05, s + .05, .2, .31, .1, solo(0xb9a24a));
        if (azar > .6) caja(2.2, 3.4, 1.5, 1.95, .05, solo(azar > .8 ? 0xe9e6dc : 0xf2c31f)); continue;
      }
      const z0 = px_ == null ? .1 : .42, tr = px_ == null ? [] : [[.25, px_], [px_ + .95, 5.75]];
      for (const [a, b] of tr) { const m = Math.max(1, Math.round((b - a) / 1.45)); caja(a, b, .1, z0, .09, de(zoc)); caja(a, b, z0, z0 + .05, .15, de(zoc)); for (let j = 0; j <= m; j++) { const s = a + (b - a) * j / m; caja(s - .027, s + .027, z0, 2.86, .055, de(marco)); } caja(a, b, 2.32, 2.37, .045, de(marco)); caja(a, b, 2.80, 2.86, .05, de(marco)); }
      if (px_ != null) { for (const s of [px_ + .02, px_ + .93]) caja(s - .035, s + .035, .1, 2.34, .08, de(marco)); caja(px_, px_ + .95, 2.26, 2.34, .08, de(marco)); caja(px_ + .76, px_ + .80, .9, 1.35, .13, solo(0xd9b45a), .09); caja(px_ - .12, px_ + 1.07, .05, .19, .34, solo(0x8d8a84)); caja(px_ + .1, px_ + .85, .18, .195, .3, solo(0x2a2624), .04); }
      this.afuera(q, azar, caja, solo);
    }
    for (const { o, n } of this.o) { o.count = n; o.visible = n > 0; o.instanceMatrix.clearUpdateRanges(); o.instanceColor.clearUpdateRanges(); o.instanceMatrix.addUpdateRange(0, n * 16); o.instanceColor.addUpdateRange(0, n * 3); o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true; }
  }
  /** Lo que cada rubro saca a la vereda, pegado a la pared para no estorbar el paso. */
  afuera(q, a, caja, solo) {
    const V = [0xb5302f, 0xf0cf36, 0x4f9a2e, 0xf08a1d, 0x6b2a6b, 0xb4c93a, 0xd94f86, 0x2a6fc0], r = i => Math.abs(Math.sin((a + i) * 91.7) * 4375.5) % 1, piza = (s, t) => { caja(s, s + .62, .15, 1.05, .74, solo(0x5a3216), .70, t); caja(s + .05, s + .57, .24, 1.0, .755, solo(0x1b2420), .72, t); for (let j = 0; j < 4; j++) caja(s + .12, s + .2 + r(j) * .3, .84 - j * .16, .87 - j * .16, .765, solo(0xe9e2d2), .74, t); };
    const bola = (x, y, z, d, h) => caja(x - d / 2, x + d / 2, y - d / 2, y + d / 2, z + d / 2, solo(h), z - d / 2, 0, 2), tarro = (x, y0, y1, z, d, h) => caja(x - d / 2, x + d / 2, y0, y1, z + d / 2, solo(h), z - d / 2, 0, 1);
    if (q.rubro === 3) for (let j = 0; j < 7; j++) { const s = .35 + j * .76, fila = (y, z, f) => { caja(s, s + .7, y - .2, y, z, solo(0xa87c46), .14); const h = V[Math.floor(r(f) * 6)]; for (let u = 0; u < 5; u++) for (let v = 0; v < 2; v++) bola(s + .1 + u * .125, y + .02 + r(f + u * 2 + v) * .03, z - .08 - v * .13, .115 + r(u + v * 5) * .02, r(u * 3 + v + f) > .9 ? V[u] : h); }; fila(.5, .62, j); if (j % 2) fila(.84, .44, j + 9); }
    else if (q.rubro === 17) for (let j = 0; j < 8; j++) { const s = .6 + j * .68, h = .34 + r(j) * .12, z = .34 + (j % 2) * .1, col = V[Math.floor(r(j * 2) * 8)]; tarro(s, .15, .15 + h, z, .30, [0x9aa0a4, 0x2a2c30, 0xd9d2c2, 0x7a4a34][j % 4]); for (let u = 0; u < 5; u++) bola(s + Math.cos(u * 1.26) * .12, .2 + h, z + Math.sin(u * 1.26) * .12, .17, u % 2 ? 0x2f6a2a : 0x3f7f35); for (let u = 0; u < 11; u++) { const an = u * 2.4, ra = .055 * Math.sqrt(u); bola(s + Math.cos(an) * ra, .38 + h - ra * .5 + r(u + j) * .05, z + Math.sin(an) * ra, .075 + r(u) * .03, r(u * 7 + j) > .82 ? 0xf4efe0 : col); } }
    else if (q.rubro === 0) { caja(.5, 1.5, .15, .98, .72, solo(0xf3f4f4), .14); caja(.5, 1.5, .5, .8, .73, solo(0x2a6fc0), .72); caja(.52, 1.48, .98, 1.02, .7, solo(0xb9c4cc), .16); if (a > .5) for (let j = 0; j < 5; j++) caja(1.75, 2.45, .3 + j * .3, .54 + j * .3, .36, solo(V[j + 1]), .2); }
    else if (q.rubro === 7 || q.rubro === 8 || q.rubro === 18) piza(a > .5 ? .4 : 4.9, (a - .5) * .5);
    else if (q.rubro === 4) { caja(3.9, 5.5, .15, .82, .68, solo(0x7d522c), .16); for (let j = 0; j < 12; j++) { const s = 3.95 + (j % 6) * .255; caja(s, s + .2, .82, .86 + r(j) * .09, .4 + (j > 5 ? .24 : 0), solo([0x7a2020, 0x1f3f6b, 0x2e5a3a, 0xd9cfae, 0xb5812d, 0xe9e2d2][Math.floor(r(j + 3) * 6)]), .2 + (j > 5 ? .24 : 0)); } }
    else if (q.rubro === 11 && a > .4) for (let j = 0; j < 4; j++) caja(.5 + (j % 2) * .46, .92 + (j % 2) * .46, .15 + (j >> 1) * .3, .44 + (j >> 1) * .3, .5, solo(V[j + 3]), .16);
    else if (q.rubro === 10) { for (let j = 0; j < 6; j++) caja(.06, .2, 1.5 + j * .12, 1.56 + j * .12, .27, solo(j % 2 ? 0xffffff : j % 4 ? 0x2a4f9a : 0xc9232b), .13); caja(.04, .22, 1.44, 1.5, .29, solo(0x8d9398), .11); caja(.04, .22, 2.22, 2.28, .29, solo(0x8d9398), .11); }
  }
}
