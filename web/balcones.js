// Volumen de los pisos altos cerca de la cámara: balcones con baranda, cornisas, aires, toldos, macetas, ropa tendida y rejas.
// Cada pieza cae justo arriba de la que está dibujada en la textura (las medidas salen de herramientas/fachadas.py).
// Lo de cada frente se calcula una sola vez y después se copia: mover la cámara no cuesta casi nada.
import * as T from './three.js';

// Los mismos colores que `wash` en edificios.blood.
const TONO = [0xffffff, 0xf8ecd8, 0xf0d9bf, 0xeaeae6, 0xeae2cf, 0xe2c6a9, 0xf6f2e8, 0xd2d0cc, 0xdcd8c4, 0xeec6cb, 0xc8dce6, 0xc9dfc8, 0xbcb6b0, 0xeed2a6, 0xdcb49d, 0xd6d0dc];
const ROPA = [0xf2f2ee, 0xb5302f, 0x33548c, 0xe3b23c, 0x6aa3ae, 0xd98aa0, 0x2b5d57, 0x26282d], TOLDO = [0x2f6b57, 0xc96a2b, 0x3c5f86, 0x8a2f2a, 0xd8cfb8], HOJA = [0x3f6b34, 0x54843f, 0x2f5529, 0x6a8f45];
const MAX = { alta: 7000, ultra: 11000 }, RADIO = { alta: 44, ultra: 62 }, ALTO = { alta: 24, ultra: 34 };

export class Balcones {
  constructor(mot) {
    this.mot = mot; const n = MAX[mot.nivel]; if (!n) return; this.R = RADIO[mot.nivel]; this.H = ALTO[mot.nivel]; this.nom = mot.fach.map(f => f.nombre); this.van = mot.fach.map(f => [f.ancho_m / (f.vanos || 4), f.alto_m / (f.pisos || 3), f.vanos || 4]);
    const m = mot.vestir(new T.MeshStandardMaterial({ roughness: .7 }), { claves: 'frentes' }), reja = f => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'); x.strokeStyle = x.fillStyle = '#fff'; x.lineWidth = 3; x.fillRect(0, 0, 128, 7); x.fillRect(0, 118, 128, 6); for (let i = 0; i < 9; i++) x.fillRect(i * 14.2 + 5, 0, 3.4, 124); if (f) { x.fillRect(0, 22, 128, 3); x.fillRect(0, 100, 128, 3); for (const X of [32, 96]) { for (const d of [-13, 13]) { x.beginPath(); x.arc(X + d, 62, 11, 0, 7); x.stroke(); } x.beginPath(); x.arc(X, 62, 7, 0, 7); x.stroke(); } } const t = new T.CanvasTexture(c); t.anisotropy = 4; return mot.vestir(new T.MeshStandardMaterial({ map: t, alphaTest: .4, roughness: .5, side: T.DoubleSide }), { claves: 'rejas' }); };
    const G = [[new T.BoxGeometry(1, 1, 1), m, n], [new T.CylinderGeometry(.5, .36, 1, 8), m, n >> 3], [new T.IcosahedronGeometry(.5, 0), m, n >> 1], [new T.PlaneGeometry(1, 1), reja(true), n >> 2], [new T.PlaneGeometry(1, 1), reja(false), n >> 2]];
    this.o = G.map(([g, mt, n], i) => { const o = new T.InstancedMesh(g, mt, n); o.setColorAt(0, new T.Color(1, 1, 1)); o.count = 0; o.frustumCulled = false; o.castShadow = i === 0; o.receiveShadow = true; o.matrixAutoUpdate = false; mot.esc.add(o); return { o, max: n, n: 0 }; });
    this.hecho = new Map(); this.en = null; this.c = new T.Color(); this.p = new T.Color();
  }
  cuadro(px, pz, grupos) {
    if (!this.o || (this.en && Math.hypot(px - this.en[0], pz - this.en[1]) < 7 && this.cu === this.mot.luzCambio)) return; this.en = [px, pz]; this.cu = this.mot.luzCambio; const L = [];
    for (const f of grupos()) for (let i = 0; i < f.length; i += 12) { const ax = f[i], az = f[i + 1], dx = f[i + 2] - ax, dz = f[i + 3] - az, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz))), d = Math.hypot(ax + dx * t - px, az + dz * t - pz); if (d < this.R) L.push([d, f, i]); }
    L.sort((a, b) => a[0] - b[0]); for (const q of this.o) q.n = 0; const H = new Map(); let nuevos = 0;
    for (const [, f, i] of L) {
      const k = f[i] + ',' + f[i + 1]; let h = this.hecho.get(k); if (!h) { if (nuevos++ > 7) { this.en = null; continue; } h = this.armar(f, i); } H.set(k, h);
      for (let j = 0; j < this.o.length; j++) { const Q = this.o[j], [M, C] = h[j], n = C.length / 3; if (!n || Q.n + n > Q.max) continue; Q.o.instanceMatrix.array.set(M, Q.n * 16); Q.o.instanceColor.array.set(C, Q.n * 3); Q.n += n; }
    }
    this.hecho = H; for (const { o, n } of this.o) { o.count = n; o.visible = n > 0; for (const [a, w] of [[o.instanceMatrix, 16], [o.instanceColor, 3]]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * w); a.needsUpdate = true; } }
  }
  /** Piezas de un frente. Las medidas `x` van en metros de la textura desde el borde del vano; `y`, desde el piso. */
  armar(f, i) {
    const [ax, az, bx, bz, y0, alto, pisos, n, corr, tex, sem, et] = f.subarray(i, i + 12), nom = this.nom[tex], [m, p, vt] = this.van[tex], l = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / l, tz = (bz - az) / l, nx = -tz, nz = tx, ey = (alto - y0) / pisos, sy = ey / p, sx = l / n / m, est = et % 100, R = this.o.map(() => [[], []]), c = this.c, tv = TONO[et / 100 | 0] ?? 0xffffff, tono = this.p.setHex(est === 2 || est === 3 || est === 7 ? (tv >> 1 & 0x7f7f7f) + 0x7f7f7f : tv).clone();
    const az_ = k => Math.abs(Math.sin((sem + k * 37.3) * 12.9898) * 43758.5453) % 1, col = (Q, h, tinte) => { c.setHex(h); if (tinte) c.multiply(tono); Q.push(c.r, c.g, c.b); };
    // Caja entre s0 y s1 a lo largo del frente, de alto h0 a h1, que sale de la pared entre a y b.
    const caja = (s0, s1, h0, h1, a, b, h, tinte = false, forma = 0) => { const [M, C] = R[forma], w = s1 - s0, me = (s0 + s1) / 2, d = b - a, o = (a + b) / 2; M.push(tx * w, 0, tz * w, 0, 0, h1 - h0, 0, 0, nx * d, 0, nz * d, 0, ax + tx * me + nx * o, (h0 + h1) / 2, az + tz * me + nz * o, 1); col(C, h, tinte); };
    const reja = (s0, s1, h0, h1, o, h, tipo) => { const [M, C] = R[tipo], k = Math.max(1, Math.round((s1 - s0) / (h1 - h0))), w = (s1 - s0) / k; for (let j = 0; j < k; j++) { const me = s0 + w * (j + .5); M.push(tx * w, 0, tz * w, 0, 0, h1 - h0, 0, 0, nx, 0, nz, 0, ax + tx * me + nx * o, (h0 + h1) / 2, az + tz * me + nz * o, 1); col(C, h); } };
    const canto = (s, h0, h1, o, h, tipo) => { const [M, C] = R[tipo]; M.push(nx * o, 0, nz * o, 0, 0, h1 - h0, 0, 0, tx, 0, tz, 0, ax + tx * s + nx * o / 2, (h0 + h1) / 2, az + tz * s + nz * o / 2, 1); col(C, h); };
    const toldo = (s0, s1, h, sale, baja, hx) => { const [M, C] = R[0], w = s1 - s0, me = (s0 + s1) / 2, L = Math.hypot(sale, baja), ca = sale / L, sa = baja / L; M.push(tx * w, 0, tz * w, 0, nx * sa * .03, ca * .03, nz * sa * .03, 0, nx * sale, -baja, nz * sale, 0, ax + tx * me + nx * (sale / 2 + .1), h - baja / 2, az + tz * me + nz * (sale / 2 + .1), 1); col(C, hx); caja(s0, s1, h - baja - .16, h - baja, sale + .08, sale + .1, hx); };
    const maceta = (s, h, o, r, al) => { caja(s - .11, s + .11, h, h + .2, o - .11, o + .11, 0xa7593a, false, 1); for (let k = 0; k < 3; k++) { const q = .16 + az_(r + k) * .12, a = (az_(r + k * 3) - .5) * .24, b = .2 + al * (.25 + k * .3); caja(s + a - q, s + a + q, h + b - q * .8, h + b + q * .8, o - q, o + q, HOJA[Math.floor(az_(r + k * 7) * 4)], false, 2); } };
    const ropa = (s0, s1, h, o, r) => { caja(s0, s1, h, h + .012, o, o + .012, 0xd8d8d4); for (let s = s0 + .1, k = 0; s < s1 - .45; k++) { const w = .28 + az_(r + k) * .3; caja(s, s + w, h - .45 - az_(r + k * 5) * .4, h, o - .01, o + .012, ROPA[Math.floor(az_(r + k * 11) * 8)]); s += w + .06; } };
    const aire = (s, h) => { caja(s, s + .78, h, h + .55, .04, .36, 0xdcdcd6); caja(s + .07, s + .5, h + .06, h + .49, .36, .365, 0x4a4e50); for (const d of [.14, .32]) caja(s + .09, s + .48, h + d, h + d + .03, .365, .375, 0xc9c9c4); caja(s + .1, s + .14, h - .14, h, .02, .3, 0x6b6b68); caja(s + .62, s + .66, h - .14, h, .02, .3, 0x6b6b68); };
    const P = Math.min(pisos, Math.max(1, Math.floor((this.H - y0) / ey))), CLARO = 0xe8dfca, NEGRO = 0x17191c, vuelo = est === 2 && l > 6 && alto - y0 > 5;
    for (let k = 0; k < P; k++) {
      const Y = y0 + k * ey, y = v => Y + v * sy, fila = k % 3;
      if (nom.startsWith('francesa')) { caja(0, l, y(p - .30), y(p - .06), 0, .34, CLARO, true); caja(0, l, y(p - .42), y(p - .30), 0, .18, CLARO, true); }
      if (nom === 'italianizante') caja(0, l, y(p - .26), y(p - .06), 0, .26, 0xf2e7cd, true);
      if (nom === 'ladrillo_galpon') caja(0, l, y(2.72), y(2.95), 0, .13, 0xd9cfbd, true);
      if (nom === 'racionalista') caja(0, l, y(2.72), y(2.80), 0, .1, 0xefece2, true);
      const corrido = nom === 'francesa_b' && fila === 1; if (corrido) { caja(0, l, y(.14), y(.30), 0, .62, CLARO, true); reja(0, l, y(.30), y(1.22), .58, NEGRO, 3); canto(.02, y(.30), y(1.22), .58, NEGRO, 3); canto(l - .02, y(.30), y(1.22), .58, NEGRO, 3); }
      for (let j = 0; j < n; j++) {
        const v = (j + corr) % vt, X = s => (j * m + s) * sx, a = az_(j * 7 + k * 31 + 1), b = az_(j * 13 + k * 17 + 2), me = m / 2, balcon = (s0, s1, h, sale, tipo, hc = NEGRO, al = .92) => { caja(X(s0 - .04), X(s1 + .04), y(h - .14), y(h), 0, sale + .05, CLARO, true); if (tipo > 2) { reja(X(s0), X(s1), y(h), y(h + al), sale, hc, tipo); canto(X(s0), y(h), y(h + al), sale, hc, tipo); canto(X(s1), y(h), y(h + al), sale, hc, tipo); } for (const q of [.22, .78]) caja(X(s0 + (s1 - s0) * q - .07), X(s0 + (s1 - s0) * q + .07), y(h - .42), y(h - .14), 0, sale * .6, CLARO, true); if (a < .13) maceta(X(s0 + .25), y(h), sale * .6, j + k * 9, .7); if (a > .07 && a < .2) maceta(X(s1 - .25), y(h), sale * .6, j + k * 5, .5); if (b > .93) ropa(X(s0), X(s1), y(h + .95), sale + .06, j + k); };
        if (nom.startsWith('francesa')) { if (!corrido) balcon(me - .82, me + .82, .30, .5, 3); else if (a < .3) maceta(X(me + .3), y(.3), .4, j + k * 9, .8); caja(X(me - .88), X(me + .88), y(2.79), y(2.90), 0, .2, CLARO, true); if (b < .07) aire(X(me + .7), y(1.5)); }
        else if (nom === 'italianizante' || nom === 'chapa_la_boca') { const h0 = nom[0] === 'i' ? .3 : .5, hv = nom[0] === 'i' ? 2.35 : 2; if ((fila + v) % 2 === 0) balcon(me - .76, me + .76, h0 - .04, .48, nom[0] === 'i' ? 3 : 4); else if (k === 0 && a < .5) reja(X(me - .5), X(me + .5), y(h0), y(h0 + 1), .09, NEGRO, 4); caja(X(me - .7), X(me + .7), y(h0 + hv + .14), y(h0 + hv + .24), 0, .2, 0xf4ecd8, true); }
        else if (nom === 'racionalista_deco') { if (v === 1 || v === 2) balcon(me - .9, me + .9, .17, .52, 4); else caja(X(me - .86), X(me + .86), y(.66), y(.78), 0, .14, 0xe6d8b6, true); if (b < .08) aire(X(me - .4), y(.05)); }
        else if (nom === 'racionalista') { if (v === 1 || v === 2) { const s0 = v === 1 ? -.1 : 0, s1 = v === 1 ? m : m + .1; caja(X(s0), X(s1), y(0), y(.14), 0, .95, 0xf0ede4, true); caja(X(s0), X(s1), y(.14), y(.66), .87, .95, 0xece8dc, true); for (const h of [.78, .92, 1.06]) caja(X(s0), X(s1), y(h), y(h + .035), .89, .92, 0x8f9390); const q = v === 1 ? s0 : s1; caja(X(q) - .04, X(q) + .04, y(.14), y(1.1), 0, .95, 0xece8dc, true); if (a < .35) maceta(X(me), y(.14), .6, j + k * 9, 1.1); if (b > .9) ropa(X(s0 + .3), X(s1 - .3), y(1.5), .8, j + k); if (b < .14) toldo(X(s0 + .2), X(s1 - .2), y(2.6), 1.0, .5, TOLDO[sem % 5 | 0]); } else { caja(X(.5), X(m - .5), y(.78), y(.9), 0, .14, 0xf0ede4, true); if (b < .16) aire(X(.9), y(.16)); } }
        else if (nom === 'ladrillo_galpon') { caja(X(me - 1.1), X(me + 1.1), y(.48), y(.6), 0, .2, 0xded5c4, true); if (b < .07) aire(X(me - .4), y(.7)); }
        else if (nom === 'oficinas') caja(X(-.11), X(.11), Y, Y + ey, 0, .32, 0xdcd8cd, true);
        else if (nom === 'torre_vidriada') caja(X(-.04), X(.04), Y, Y + ey, 0, .1, 0xc3cacd);
        else if (m > 5) {
          // Departamentos: con losa volada, todo va sobre el balcón de verdad; si no, el balcón sale acá.
          const o = vuelo ? 1.1 : .62, h = vuelo ? .1 / sy : .2, s0 = .16, s1 = m - .16, abierto = !vuelo || sem % 3 === 0; if (!vuelo) caja(X(.12), X(m - .12), y(.02), y(.2), 0, .66, 0xf4f2ec, true);
          if (abierto) { if (nom === 'balcon_corrido') { caja(X(s0), X(m * .52), y(h), y(1.08), o - .06, o, 0xefece3, true); reja(X(m * .52), X(s1), y(h), y(1.1), o - .03, NEGRO, 4); } else if (nom === 'ladrillo_a_la_vista') reja(X(s0), X(s1), y(h), y(1.1), o - .03, 0xece8de, 4); else if (nom === 'moderno_vidrio') { caja(X(s0), X(s1), y(h + .05), y(1.1), o - .03, o - .01, 0x9fb6ba); caja(X(s0), X(s1), y(1.1), y(1.15), o - .05, o, 0xaab0b2); } else caja(X(s0), X(s1), y(h), y(.95), o - .1, o, 0xbcbab2, true); }
          for (const s of [s0, s1]) if (vuelo || s === s0) caja(X(s) - .05, X(s) + .05, y(h), y(nom === 'moderno_vidrio' ? 1.1 : 2.1), 0, o, 0xe9e6dd, true);
          if (nom === 'hormigon_y_verde') for (let q = 0; q < 6; q++) { if (az_(q + j * 5 + k * 3) < .7) maceta(X(.7 + q * .9), y(.95), o - .05, q + j, .5); } else { if (a < .55) maceta(X(.7 + a * 3), y(h), o - .3, j + k * 9, .9 + b * .5); if (a > .3 && a < .6) maceta(X(m - .8), y(h), o - .3, j + k * 4, .6); }
          if (b > .78) ropa(X(1.2 + a), X(m - 1.2), y(1.75), o - .25, j + k); if (b < .2) toldo(X(.5), X(m * .55), y(2.75), o + .12, .7, TOLDO[sem % 5 | 0]); if (b > .2 && b < .45) aire(X(m * .56), y(1.9)); if (b > .6 && b < .66) { caja(X(m - 1.3), X(m - .7), y(1.1), y(1.7), o - .02, o + .05, 0xc4c6c6, false, 1); }
        }
      }
    }
    return R.map(([M, C]) => [new Float32Array(M), new Float32Array(C)]);
  }
}
