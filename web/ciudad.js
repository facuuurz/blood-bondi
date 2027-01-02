// La ciudad que sigue afuera de los recorridos: todas las calles de Buenos Aires, armadas de a cuadras alrededor del colectivo.
// Los datos salen de herramientas/ciudad.py. Acá se leen, se pasan a Blood (calles, cordones y paredes) y se dibujan por partes.
import * as T from './three.js';
import { OF } from './memoria.js';
import { bajar } from './bajar.js';

const VER = 4, CH = 240, CG = 48;
const V = { u: 0 };
const mez32 = (a, b) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15 | 0, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; return h >>> 0; };
const azar = s => { let n = s >>> 0; return () => { n = n + 0x6d2b79f5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const llano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[.,]/g, ' ').replace(/\b(av|avenida|avda|calle|pje|pasaje|gral|general|tte|teniente|cnel|coronel|dr|doctor|ing|pte|presidente|int|intendente|alte|almirante|de|del|la|las|los|el|y)\b/g, ' ').replace(/\s+/g, ' ').trim();

/** Reparte tramos en una grilla: devuelve desde dónde empieza cada celda y la lista. */
function grilla(n, caja, x0, y0, lado, w, h) {
  const cab = new Uint32Array(w * h + 1), B = new Float64Array(4), cada = f => { for (let i = 0; i < n; i++) { caja(i, B); const a = Math.max(0, (B[0] - x0) / lado | 0), b = Math.max(0, (B[1] - y0) / lado | 0), c = Math.min(w - 1, (B[2] - x0) / lado | 0), d = Math.min(h - 1, (B[3] - y0) / lado | 0); for (let y = b; y <= d; y++) for (let x = a; x <= c; x++) f(y * w + x, i); } };
  cada(c => cab[c + 1]++); for (let i = 0; i < w * h; i++) cab[i + 1] += cab[i]; const l = new Uint32Array(cab[w * h]), p = cab.slice(); cada((c, i) => { l[p[c]++] = i; }); return { cab, l };
}

export class Ciudad {
  static async traer(n) { const c = new Ciudad(); c.leer(new Uint8Array(await bajar(`datos/ciudad_${n}.bin`))); return c; }

  leer(b) {
    const nj = new DataView(b.buffer, b.byteOffset).getUint32(0, true); this.nombres = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + nj))); let p = 4 + nj;
    const u = () => { let v = 0, s = 1, c; do { c = b[p++]; v += (c & 127) * s; s *= 128; } while (c & 128); return v; }, z = () => { const v = u(); return v & 1 ? -(v + 1) / 2 : v / 2; };
    this.fijos = Array.from({ length: u() }, u); const nn = this.nn = u(); this.nx = new Float32Array(nn); this.ny = new Float32Array(nn); let x = 0, y = 0; for (let i = 0; i < nn; i++) { x += z(); y += z(); this.nx[i] = x / 10; this.ny[i] = y / 10; }
    const ne = this.ne = u(); this.e = []; let a = 0, k = 0, pt = [];
    for (let i = 0; i < ne; i++) { a += z(); const q = { a, b: a + z(), n: k += z(), f: u(), w: u() / 10, lo: u(), hi: 0, l: 0, p: null }; q.hi = q.lo + z(); const m = u(); pt = [this.nx[q.a], this.ny[q.a]]; let X = Math.round(pt[0] * 10), Y = Math.round(pt[1] * 10); for (let j = 0; j < m; j++) { X += z(); Y += z(); pt.push(X / 10, Y / 10); } pt.push(this.nx[q.b], this.ny[q.b]); q.p = pt; for (let j = 2; j < pt.length; j += 2) q.l += Math.hypot(pt[j] - pt[j - 2], pt[j + 1] - pt[j - 1]); this.e.push(q); }
    const nm = u(); this.m = []; x = y = 0; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < nm; i++) { const c = u(), f = u(), v = []; let cx = 0, cy = 0; for (let j = 0; j < c; j++) { x += z(); y += z(); v.push(x / 10, y / 10); cx += x / 10; cy += y / 10; } this.m.push({ i, f, v, cx: cx / c, cy: cy / c }); }
    for (let i = 0; i < nn; i++) { x0 = Math.min(x0, this.nx[i]); y0 = Math.min(y0, this.ny[i]); x1 = Math.max(x1, this.nx[i]); y1 = Math.max(y1, this.ny[i]); } this.caja = [x0 - 90, y0 - 90, x1 + 90, y1 + 90];
    // Cuánto ocupa cada esquina, y qué cuadras salen de cada una.
    this.nr = new Float32Array(nn).fill(3); this.grado = new Uint8Array(nn); for (const q of this.e) for (const n of [q.a, q.b]) { this.nr[n] = Math.max(this.nr[n], q.w / 2 + 3); this.grado[n]++; }
    // Cuadras y manzanas por parte.
    const C = this.partes = new Map(), de = (x, y) => { const k = Math.floor(x / CH) + ',' + Math.floor(y / CH); let c = C.get(k); if (!c) C.set(k, c = { k, cx: (Math.floor(x / CH) + .5) * CH, cz: (Math.floor(y / CH) + .5) * CH, e: [], m: [], st: 0, o: null }); return c; };
    this.e.forEach((q, i) => { q.i = i; const j = (q.p.length >> 2) * 2; de((q.p[j - 2] + q.p[j]) / 2, (q.p[j - 1] + q.p[j + 1]) / 2).e.push(q); }); for (const m of this.m) de(m.cx, m.cy).m.push(m);
    const w = this.gw = Math.ceil((x1 - x0 + 180) / CG), h = this.gh = Math.ceil((y1 - y0 + 180) / CG), tr = this.tr = []; for (const q of this.e) for (let j = 2; j < q.p.length; j += 2) tr.push(q.i, j);
    this.gc = grilla(tr.length / 2, (i, B) => { const q = this.e[tr[i * 2]], j = tr[i * 2 + 1], r = 22; B[0] = Math.min(q.p[j], q.p[j - 2]) - r; B[1] = Math.min(q.p[j + 1], q.p[j - 1]) - r; B[2] = Math.max(q.p[j], q.p[j - 2]) + r; B[3] = Math.max(q.p[j + 1], q.p[j - 1]) + r; }, this.caja[0], this.caja[1], CG, w, h);
  }

  /** Calle más cercana a un punto: la cuadra, a cuántos metros está el eje y por dónde de la cuadra cae. */
  calle(x, y, max = 22) {
    const i = (x - this.caja[0]) / CG | 0, j = (y - this.caja[1]) / CG | 0; if (i < 0 || j < 0 || i >= this.gw || j >= this.gh) return null; const c = j * this.gw + i, { cab, l } = this.gc; let best = null, bd = max;
    for (let k = cab[c]; k < cab[c + 1]; k++) { const q = this.e[this.tr[l[k] * 2]], n = this.tr[l[k] * 2 + 1], ax = q.p[n - 2], ay = q.p[n - 1], dx = q.p[n] - ax, dy = q.p[n + 1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / Math.max(dx * dx + dy * dy, .001))), d = Math.hypot(x - ax - dx * t, y - ay - dy * t); if (d < bd) { bd = d; best = { q, n, t, d }; } }
    return best;
  }

  /** Le pasa a Blood las calles, los cordones y las paredes, a continuación del mapa detallado. */
  enchufar(U, F, d) {
    const N = d.tam, n0 = N.nodes[0], e0 = N.edges[0], p0 = N.epts[0], c0 = N.curb0[0] - 1, t0 = N.cpts[0], nf = this.fijos.length, id = i => i < nf ? this.fijos[i] : n0 + i - nf; this.e0 = e0; this.id = id;
    for (let i = nf; i < this.nn; i++) { const o = OF.nodes.p + id(i) * 5; F[o] = this.nx[i]; F[o + 1] = this.ny[i]; U[o + 2] = 0; F[o + 3] = this.nr[i] + 1; F[o + 4] = 0; }
    let p = p0; for (const q of this.e) { const o = OF.edges.p + (e0 + q.i) * 10, n = q.p.length / 2, ca = q.f >> 1 & 31, m = q.f & 1; U[o] = id(q.a); U[o + 1] = id(q.b); U[o + 2] = p; U[o + 3] = n; F[o + 4] = q.l; F[o + 5] = q.w; U[o + 6] = m && q.w < 9 ? 1 : ca; U[o + 7] = m; U[o + 8] = U[o + 9] = 0; let s = 0; for (let j = 0; j < n; j++) { if (j) s += Math.hypot(q.p[j * 2] - q.p[j * 2 - 2], q.p[j * 2 + 1] - q.p[j * 2 - 1]); const w = OF.epts.p + p++ * 3; F[w] = q.p[j * 2]; F[w + 1] = q.p[j * 2 + 1]; F[w + 2] = s; } }
    const nN = n0 + this.nn - nf, nE = e0 + this.ne, sale = new Uint32Array(nN + 1), E = OF.edges.p, cada = f => { for (let i = 0; i < nE; i++) { const o = E + i * 10; f(U[o], i << 1); if (!U[o + 7]) f(U[o + 1], i << 1 | 1); } };
    cada(n => sale[n + 1]++); for (let i = 0; i < nN; i++) sale[i + 1] += sale[i]; U.set(sale, OF.out0.p); const q = sale.slice(); cada((n, c) => { U[OF.outs.p + q[n]++] = c; });
    // Cordones: por ellos camina la gente y contra ellos chocan las ruedas.
    let c = c0, t = t0, g = 0; const S = OF.cseg.p; for (const m of this.m) { const b = this.borde(m), n = b.length / 2; U[OF.curb0.p + c++] = t; let s = 0; for (let j = 0; j <= n; j++) { const a = (j % n) * 2; if (j) { const z = (j - 1) * 2; s += Math.hypot(b[a] - b[z], b[a + 1] - b[z + 1]); const o = S + g++ * 5; F[o] = b[z]; F[o + 1] = b[z + 1]; F[o + 2] = b[a]; F[o + 3] = b[a + 1]; U[o + 4] = m.f; } const w = OF.cpts.p + t++ * 3; F[w] = b[a]; F[w + 1] = b[a + 1]; F[w + 2] = s; } } U[OF.curb0.p + c] = t;
    const G = grilla(g, (i, B) => { const o = S + i * 5; B[0] = Math.min(F[o], F[o + 2]) - 9; B[1] = Math.min(F[o + 1], F[o + 3]) - 9; B[2] = Math.max(F[o], F[o + 2]) + 9; B[3] = Math.max(F[o + 1], F[o + 3]) + 9; }, this.caja[0], this.caja[1], CG, this.gw, this.gh); if (G.l.length > OF.citems.c || G.cab.length > OF.ccell.c || g > OF.cseg.c || t > OF.cpts.c || p > OF.epts.c || nE > OF.edges.c || nN + 1 > OF.out0.c) throw new Error('la ciudad no entra'); U.set(G.cab, OF.ccell.p); U.set(G.l, OF.citems.p);
    // `count` empieza en la palabra 32 y `dims` en la 0.
    U[32 + OF.nodes.i] = nN; U[32 + OF.edges.i] = nE; U[32 + OF.epts.i] = p; U[32 + 9] = c; U[32 + OF.cpts.i] = t; U[32 + 20] = g; U[32 + 23] = e0; const D = this.caja; F[5] = D[0] + 20; F[6] = D[1] + 20; F[7] = D[2] - 20; F[8] = D[3] - 20; F[10] = D[0]; F[11] = D[1]; F[12] = CG; F[13] = this.gw; F[14] = this.gh;
  }
  static desenchufar(U, F) { U[32 + 20] = 0; U[32 + 23] = 0; }

  /** Línea del cordón de una manzana: la de las casas, corrida hacia afuera. `curva` redondea las esquinas. */
  borde(m, curva, r = VER) {
    const v = m.v, n = v.length / 2, o = []; for (let i = 0; i < n; i++) { const a = (i + n - 1) % n, b = (i + 1) % n, x = v[i * 2], y = v[i * 2 + 1]; let ux = x - v[a * 2], uy = y - v[a * 2 + 1], wx = v[b * 2] - x, wy = v[b * 2 + 1] - y; const lu = Math.hypot(ux, uy) || 1, lw = Math.hypot(wx, wy) || 1; ux /= lu; uy /= lu; wx /= lw; wy /= lw; const cr = ux * wy - uy * wx, ps = ux * wx + uy * wy, mx = -uy - wy, my = ux + wx, k = 1 + ps;
      // El lado de la calle es (-dy, dx).
      if (curva && cr < -.25) { const a0 = Math.atan2(ux, -uy), giro = Math.atan2(cr, ps), pasos = Math.max(2, Math.ceil(-giro / .4)); for (let j = 0; j <= pasos; j++) { const a = a0 + giro * j / pasos; o.push(x + Math.cos(a) * r, y + Math.sin(a) * r); } }
      else if (k > .25) o.push(x + mx / k * r, y + my / k * r); else o.push(x - uy * r, y + ux * r, x - wy * r, y + wx * r); } return o;
  }

  // ── Casas ──
  /** Lotes de una manzana: huella, altura y estilo de cada casa. */
  lotes(m) {
    const v = m.v, n = v.length / 2, R = azar(mez32(m.i, 77)), o = [], L = [], dx = [], dy = [], in_ = (x, y) => { let c = false; for (let i = 0, j = n - 1; i < n; j = i++) if ((v[i * 2 + 1] > y) !== (v[j * 2 + 1] > y) && x < (v[j * 2] - v[i * 2]) * (y - v[i * 2 + 1]) / (v[j * 2 + 1] - v[i * 2 + 1]) + v[i * 2]) c = !c; return c; };
    for (let i = 0; i < n; i++) { const b = (i + 1) % n, x = v[b * 2] - v[i * 2], y = v[b * 2 + 1] - v[i * 2 + 1], l = L[i] = Math.hypot(x, y) || .01; dx[i] = x / l; dy[i] = y / l; }
    const lejos = Math.hypot(m.cx, m.cy), u = Math.exp(-Math.pow(lejos / 5200, 1.5)), info = i => { const x = v[i * 2] + dx[i] * L[i] / 2 - dy[i] * 7, y = v[i * 2 + 1] + dy[i] * L[i] / 2 + dx[i] * 7, c = this.calle(x, y); return c ? c.q.f & 64 ? 2 : 1 : 0; };
    const av = L.map((l, i) => l > 5 ? info(i) : 0);
    // Fondo disponible desde un punto del frente hacia adentro.
    const fondo = (x, y, nx, ny) => { let d = 60; for (let i = 0; i < n; i++) { const ax = v[i * 2] - x, ay = v[i * 2 + 1] - y, ex = dx[i] * L[i], ey = dy[i] * L[i], det = nx * ey - ny * ex; if (Math.abs(det) < 1e-6) continue; const t = (ax * ey - ay * ex) / det, s = (ax * ny - ay * nx) / det; if (t > .5 && s >= 0 && s <= 1 && t < d) d = t; } return d; };
    const casa = (p, a) => { const r = R(), alta = a === 2 ? .30 + .60 * u : .08 + .62 * u; let pisos; if (r < alta) pisos = 4 + R() * (a === 2 ? 5 + 7 * u : 3 + 5 * u) | 0; else pisos = R() < .45 - .3 * u ? 0 : 1 + R() * (1.3 + 2.2 * u) | 0;
      const e = pisos > 7 ? [2, 2, 3, 7, 1, 2][R() * 6 | 0] : pisos > 3 ? [2, 1, 2, 5, 0, 7][R() * 6 | 0] : u > .5 ? [0, 1, 4, 4, 5, 2][R() * 6 | 0] : [4, 4, 5, 4, 1, 5][R() * 6 | 0]; o.push({ p, h: pisos ? 4.2 + pisos * 3 + R() * .5 : 4.1 + R() * .7, e, s: R() * 2 ** 31 | 0, f: a === 2 ? 0 : 128 }); };
    const C = Array(n).fill(0), D = Array(n).fill(0), esq = []; // metros que ya ocupa la esquina al final y al principio de cada lado
    for (let i = 0; i < n; i++) { const a = (i + n - 1) % n, cr = dx[a] * dy[i] - dy[a] * dx[i], ps = dx[a] * dx[i] + dy[a] * dy[i]; if (cr > -.2) continue; const giro = Math.atan2(-cr, ps); // ángulo interior = pi - giro
      if (giro > .9 && giro < 2.1 && L[a] > 15 && L[i] > 15 && av[a] && av[i]) { const s1 = Math.min(L[a] * .45, 8.5 + R() * 4), s2 = Math.min(L[i] * .45, 8.5 + R() * 4), c = 3.2, x = v[i * 2], y = v[i * 2 + 1]; esq[i] = { s1, s2 }; D[a] = s1; C[i] = s2;
        casa([x - dx[a] * s1, y - dy[a] * s1, 1, x - dx[a] * c, y - dy[a] * c, 1, x + dx[i] * c, y + dy[i] * c, 1, x + dx[i] * s2, y + dy[i] * s2, 0, x - dx[a] * s1 + dx[i] * s2, y - dy[a] * s1 + dy[i] * s2, 0], Math.max(av[a], av[i])); }
      else { const k = Math.min(14 * Math.tan(giro / 2) * .5, 14); D[a] = Math.min(k, L[a] * .5); C[i] = Math.min(k, L[i] * .5); } }
    for (let i = 0; i < n; i++) { if (!av[i]) continue; let s = C[i]; const fin = L[i] - D[i], nx = dy[i], ny = -dx[i]; if (fin - s < 4.5) continue; while (fin - s > 4.4) { let w = R() < .16 ? 15 + R() * 7 : 8.2 + R() * 2.4; if (fin - s - w < 6) w = fin - s < 15 ? fin - s : (fin - s) / 2; const ax = v[i * 2] + dx[i] * s, ay = v[i * 2 + 1] + dy[i] * s, bx = ax + dx[i] * w, by = ay + dy[i] * w, d0 = Math.min(fondo((ax + bx) / 2, (ay + by) / 2, nx, ny) * .48, 13 + R() * 9); let d = d0;
        for (let k = 0; k < 4 && d > 3; k++) { if (in_(ax + nx * d + dx[i] * .3, ay + ny * d + dy[i] * .3) && in_(bx + nx * d - dx[i] * .3, by + ny * d - dy[i] * .3)) break; d *= .6; }
        if (d > 3) casa([ax, ay, 1, bx, by, 0, bx + nx * d, by + ny * d, 0, ax + nx * d, ay + ny * d, 0], av[i]); s += w; } }
    return o;
  }

  /** Escribe casas en la cola de los arreglos de Blood y pide los vértices. */
  levantar(l) {
    const { U, F, d } = this.k(), h0 = d.tam.houses[0], c0 = d.tam.corners[0], r0 = d.tam.roofs[0]; let c = c0, r = r0;
    l.forEach((q, i) => { const o = OF.houses.p + (h0 + i) * 8, n = q.p.length / 3; U[o] = c; U[o + 1] = n; F[o + 2] = q.h; U[o + 3] = q.e; U[o + 4] = q.s; U[o + 5] = q.f ?? 0; U[o + 6] = r; for (let j = 0; j < n; j++) { const k = OF.corners.p + (c + j) * 3; F[k] = q.p[j * 3]; F[k + 1] = q.p[j * 3 + 1]; U[k + 2] = q.p[j * 3 + 2]; } const t = q.t ?? Array.from({ length: n - 2 }, (_, j) => [0, j + 1, j + 2]).flat(); for (const j of t) U[OF.roofs.p + r++] = c + j; U[o + 7] = t.length; c += n; });
    return this.pide(h0, h0 + l.length);
  }

  // ── Dibujo ──
  /** `k()` da la memoria de Blood y el mapa; `pide` levanta casas. */
  poner(mot, k, pide) {
    this.mot = mot; this.k = k; this.pide = pide; this.g = new T.Group(); this.g.name = 'ciudad'; this.g.updateMatrixWorld = () => { }; mot.esc.add(this.g); this.cola = []; this.cerca = []; this.mira = [1e9, 1e9]; const q = mot.nivel; this.r1 = { baja: 170, media: 250, alta: 330, ultra: 430 }[q] ?? 250; this.r2 = { baja: 380, media: 640, alta: 950, ultra: 1300 }[q] ?? 640; if (mot.q.deAUno) { this.r1 = Math.min(this.r1, 200); this.r2 = Math.min(this.r2, 480); }
    this.r1x = this.r1; const B = this.caja, m = mot.ms, s = this.base = new T.Mesh(new T.PlaneGeometry(B[2] - B[0] + 4000, B[3] - B[1] + 4000).rotateX(-Math.PI / 2), this.matBase ??= mot.matSuelo('pasto', { mat: { polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 40 } })); s.position.set((B[0] + B[2]) / 2, -.5, (B[1] + B[3]) / 2); s.updateMatrix(); s.matrixWorld.copy(s.matrix); this.g.add(s); mot.pisos.push(s);
    this.lz = document.createElement('canvas'); this.lz.width = this.lz.height = 512; this.tl = new T.CanvasTexture(this.lz); this.tl.flipY = false; this.tl.generateMipmaps = false; this.tl.minFilter = T.LinearFilter; mot.u.uLuz2.value = this.tl; mot.u.uLuz2R.value.set(-1e6, -1e6, 1, 1);
    if (!this.rejas) { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d'); x.clearRect(0, 0, 64, 64); x.fillStyle = '#fff'; for (let i = 0; i < 4; i++) x.fillRect(i * 16 + 6, 2, 3, 62); x.fillRect(0, 8, 64, 3); x.fillRect(0, 54, 64, 4); const t = new T.CanvasTexture(c); t.wrapS = T.RepeatWrapping; t.anisotropy = 4; this.rejas = mot.vestir(new T.MeshStandardMaterial({ color: 0x1d2b22, map: t, alphaTest: .35, roughness: .6, side: T.DoubleSide }), { claves: 'cartel' }); }
    // Lámina rotativa de nombres de calles.
    // A la placa sube solo el renglón nuevo: mandar la lámina entera daba un tirón cada un par de cuadras.
    const c = document.createElement('canvas'); c.width = 1024; c.height = 2048; this.tn = new T.CanvasTexture(c); this.nuevos = []; this.tn.colorSpace = T.SRGBColorSpace; this.tn.anisotropy = 4; this.mn = mot.vestir(new T.MeshStandardMaterial({ map: this.tn, roughness: .5, side: T.DoubleSide }), { claves: 'nombres' }); this.ln = new Map();
  }
  sacar() { for (const c of this.partes.values()) this.borrar(c); this.mot.esc.remove(this.g); this.mot.pisos = this.mot.pisos.filter(o => o !== this.base); this.mot.u.uLuz2R.value.set(-1e6, -1e6, 1, 1); this.tl.dispose(); this.tn.dispose(); this.tl = null; this.mot.sumarCosas([]); }
  borrar(c) { if (!c.o) { c.st = 0; c.v = null; return; } for (const o of c.o) { this.g.remove(o); o.geometry.dispose(); } const S = new Set(c.o); this.mot.pisos = this.mot.pisos.filter(o => !S.has(o)); c.o = null; c.st = 0; c.v = null; c.cosas = null; }

  malla(p, n, mt, c, ix) { if (!p.length) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); if (n.length) g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); if (ix) g.setIndex(p.length > 196600 ? new T.Uint32BufferAttribute(ix, 1) : new T.Uint16BufferAttribute(ix, 1)); g.computeBoundingSphere(); const o = new T.Mesh(g, mt); mt.side = T.DoubleSide; o.receiveShadow = true; o.matrixAutoUpdate = false; c.o.push(o); this.g.add(o); return o; }
  piso(p, n, mt, c, ix) { const o = this.malla(p, n, mt, c, ix); if (o) this.mot.pisos.push(o); return o; }

  /** Asfalto de las cuadras: una cinta por calle y un octógono en cada esquina. */
  asfalto(c) {
    const p = [], ix = [], vis = new Set(), y = -.012; for (const q of c.e) { const n = q.p.length / 2, w = q.w / 2 + .35, b = p.length / 3; for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), d = Math.min(n - 1, i + 1); let ux = q.p[d * 2] - q.p[a * 2], uy = q.p[d * 2 + 1] - q.p[a * 2 + 1]; const l = Math.hypot(ux, uy) || 1; ux /= l; uy /= l; const x = q.p[i * 2], z = q.p[i * 2 + 1]; p.push(x - uy * w, y, z + ux * w, x + uy * w, y, z - ux * w); if (i) { const k = b + i * 2; ix.push(k - 2, k - 1, k, k, k - 1, k + 1); } }
      for (const m of [q.a, q.b]) { if (vis.has(m)) continue; vis.add(m); const r = this.nr[m] * (this.grado[m] > 1 ? 1.45 : .8), b = p.length / 3, X = this.nx[m], Z = this.ny[m]; for (let k = 0; k < 8; k++) p.push(X + Math.cos(k * .7854 + .39) * r, y, Z + Math.sin(k * .7854 + .39) * r); for (let k = 1; k < 7; k++) ix.push(b, b + k, b + k + 1); } }
    const nn = new Array(p.length); for (let i = 0; i < p.length; i += 3) { nn[i] = 0; nn[i + 1] = 1; nn[i + 2] = 0; } return [p, nn, ix];
  }

  /** Versión de lejos: un volumen por manzana. */
  lejos(c) {
    c.o = []; const a = this.asfalto(c); const l = [], vp = [], vi = [];
    for (const m of c.m) { const b = this.borde(m), n = b.length / 2, t = T.ShapeUtils.triangulateShape(Array.from({ length: n }, (_, i) => new T.Vector2(b[i * 2], b[i * 2 + 1])), []).flat(), b0 = vp.length / 3; if (!(m.f & 1)) { for (let i = 0; i < n; i++) vp.push(b[i * 2], .14, b[i * 2 + 1]); vi.push(...t.map(q => q + b0)); } if (m.f & 1) continue; const u = Math.exp(-Math.pow(Math.hypot(m.cx, m.cy) / 5200, 1.5)), v = m.v, k = v.length / 2, tt = T.ShapeUtils.triangulateShape(Array.from({ length: k }, (_, i) => new T.Vector2(v[i * 2], v[i * 2 + 1])), []).flat(), s = mez32(m.i, 5), p = []; for (let i = 0; i < k; i++) p.push(v[i * 2], v[i * 2 + 1], 1); l.push({ p, t: tt, h: 7 + 17 * u + (s % 5) * (1 + 1.5 * u), e: u > .4 ? [1, 2, 4, 2][s & 3] : [4, 5, 4, 1][s & 3], s }); }
    // De lejos todo va en una sola malla: las casas, la vereda y el asfalto usan el mismo material con otra capa.
    const v = l.length ? this.levantar(l) : { n: 0, pos: [], uv: [], nor: [], capa: [], tinte: [] }, caras = (P, ix, k) => { for (let i = 0; i < ix.length; i += 3) for (const j of [0, 1, 2, 2]) { const q = ix[i + j] * 3; X.pos.set([P[q], P[q + 1], P[q + 2]], X.k * 3); X.uv.set([P[q] * .25, P[q + 2] * .25], X.k * 2); X.nor.set([0, 127, 0], X.k * 3); X.capa[X.k] = k; X.tinte.set(k === 61 ? [190, 190, 190, 255] : [235, 232, 222, 255], X.k++ * 4); } }, N = v.n + (a[2].length + vi.length) / 3 * 4, X = { k: v.n, n: N, pos: new Float32Array(N * 3), uv: new Float32Array(N * 2), nor: new Int8Array(N * 3), capa: new Float32Array(N), tinte: new Uint8Array(N * 4) }; X.pos.set(v.pos); X.uv.set(v.uv); X.nor.set(v.nor); X.capa.set(v.capa); X.tinte.set(v.tinte); caras(a[0], a[2], 61); caras(vp, vi, 62); if (N) this.casas(X, c, false); c.st = 1;
  }
  casas(v, c, sombra = true) { if (!v.n) return; const o = this.mot.edificio(v); o.castShadow = sombra; o.matrixAutoUpdate = false; c.o.push(o); this.g.add(o); }

  /** Trabajo de cerca, una manzana por vez. Devuelve true cuando la parte está completa. */
  paso(c) {
    const w = c.w ??= { i: 0, v: [], n: 0 }; if (w.i < c.m.length) { const m = c.m[w.i++]; if (!(m.f & 1)) { const l = this.lotes(m); if (l.length) { const v = this.levantar(l); w.v.push(v); w.n += v.n; if (v.luces) (w.luces ??= []).push(v.luces); if (v.frentes) (w.frentes ??= []).push(v.frentes); } } return false; }
    const o = w.o ??= []; const viejo = c.o; c.o = []; c.luces = w.luces; c.frentes = w.frentes; this.mot.luzCambio = (this.mot.luzCambio ?? 0) + 1; c.w = null; const a = this.asfalto(c); this.piso(a[0], a[1], this.mot.ms.calzada, c, a[2]);
    // Casas, todas juntas.
    if (w.n) { const J = { n: w.n, pos: new Float32Array(w.n * 3), uv: new Float32Array(w.n * 2), nor: new Int8Array(w.n * 3), capa: new Float32Array(w.n), tinte: new Uint8Array(w.n * 4) }; let k = 0; for (const v of w.v) { J.pos.set(v.pos, k * 3); J.uv.set(v.uv, k * 2); J.nor.set(v.nor, k * 3); J.capa.set(v.capa, k); J.tinte.set(v.tinte, k * 4); k += v.n; } this.casas(J, c); }
    const P = { ver: [[], [], []], pas: [[], [], []], cor: [[], []], rej: [[], [], []] }, cosas = c.cosas = { arboles: [], faroles: [], carteles: [] }, R = azar(mez32(c.cx | 0, c.cz | 0)), tapa = (q, b, y) => { const n = b.length / 2, k = q[0].length / 3; for (let i = 0; i < n; i++) { q[0].push(b[i * 2], y, b[i * 2 + 1]); q[1].push(0, 1, 0); } for (const t of T.ShapeUtils.triangulateShape(Array.from({ length: n }, (_, i) => new T.Vector2(b[i * 2], b[i * 2 + 1])), []).flat()) q[2].push(t + k); };
    const pared = (q, ax, az, bx, bz, y0, y1, nx, ny, nz) => { q[0].push(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y0, az, bx, y1, bz, ax, y1, az); for (let i = 0; i < 6; i++) q[1].push(nx, ny, nz); };
    for (const m of c.m) { const b = this.borde(m, true), n = b.length / 2; tapa(P.ver, b, .14); for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = b[i * 2], az = b[i * 2 + 1], bx = b[j * 2], bz = b[j * 2 + 1], l = Math.hypot(bx - ax, bz - az); if (l < .01) continue; const ox = (bz - az) / l, oz = -(bx - ax) / l; pared(P.cor, ax, az, bx, bz, -.03, .15, -ox, 0, -oz); P.cor[0].push(ax, .15, az, bx, .15, bz, bx + ox * .17, .15, bz + oz * .17, ax, .15, az, bx + ox * .17, .15, bz + oz * .17, ax + ox * .17, .15, az + oz * .17); for (let k = 0; k < 6; k++) P.cor[1].push(0, 1, 0); }
      const v = m.v, k = v.length / 2, esp = mez32(m.i, 9) % 10, e = esp < 6 ? 1 : esp < 9 ? 0 : 2;
      if (m.f & 1) { tapa(P.pas, v, .15); let u = 0; for (let i = 0; i < k; i++) { const j = (i + 1) % k, ax = v[i * 2], az = v[i * 2 + 1], bx = v[j * 2], bz = v[j * 2 + 1], l = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / l, nz = (bx - ax) / l; pared(P.rej, ax, az, bx, bz, .14, 2.3, nx, 0, nz); const u1 = u + l / 1.1; P.rej[2].push(u, 0, u1, 0, u1, 1, u, 0, u1, 1, u, 1); u = u1;
          // Arboleda adentro de la plaza, en dos hileras.
          for (const f of [7, 19, 34]) for (let s = 6 + R() * 8; s < l - 4; s += 11 + R() * 12) { const g = f + (R() - .5) * 8; cosas.arboles.push(ax + (bx - ax) / l * s - nx * g, az + (bz - az) / l * s - nz * g, [0, 1, 2, 2][R() * 4 | 0], .75 + R() * .5); } } }
      // Árboles y faroles en la vereda.
      const con = mez32(m.i, 4) % 100 < 78; for (let i = 0; i < k; i++) { const j = (i + 1) % k, ax = v[i * 2], az = v[i * 2 + 1], dx = v[j * 2] - ax, dz = v[j * 2 + 1] - az, l = Math.hypot(dx, dz); if (l < 14) continue; const tx = dx / l, tz = dz / l, nx = -tz, nz = tx, q = this.calle(ax + dx / 2 + nx * 7, az + dz / 2 + nz * 7); if (!q) continue; const avn = q.q.f & 64; if (con) for (let s = 7 + R() * 4; s < l - 6; s += 8 + R() * 7) if (R() < .8) cosas.arboles.push(ax + tx * s + nx * 3, az + tz * s + nz * 3, e, .62 + R() * .5); for (let s = 4 + (i & 1) * 9; s < l - 3; s += avn ? 24 : 32) cosas.faroles.push(ax + tx * s + nx * 3.35, az + tz * s + nz * 3.35, Math.atan2(nz, nx), 1); } }
    this.piso(...P.ver.slice(0, 2), this.mot.ms.vereda, c, P.ver[2]); this.piso(...P.pas.slice(0, 2), this.mot.ms.pasto, c, P.pas[2]); this.piso(...P.cor, this.mot.ms.cordon, c); const rj = this.malla(P.rej[0], P.rej[1], this.rejas, c); rj?.geometry.setAttribute('uv', new T.Float32BufferAttribute(P.rej[2], 2));
    this.pintura(c); this.carteles(c); if (viejo) { const t = c.o; c.o = viejo; const st = c.st, co = c.cosas; this.borrar(c); c.o = t; c.cosas = co; } c.st = 2; return true;
  }

  /** Líneas de carril, sendas en las avenidas y línea de frenado. */
  pintura(c) {
    const p = [], n = [], amar = [[], []], q4 = (D, a) => { for (const k of [0, 1, 2, 0, 2, 3]) { D[0].push(a[k * 2], .006, a[k * 2 + 1]); D[1].push(0, 1, 0); } }, W = [p, n]; for (const q of c.e) { const ca = q.f >> 1 & 31, mano = q.f & 1, ini = this.grado[q.a] > 1 ? this.nr[q.a] + 2 : 0, fin = q.l - (this.grado[q.b] > 1 ? this.nr[q.b] + 2 : 0); if (fin - ini < 10) continue; const en = (s, o) => { let k = 2, r = s; for (; k < q.p.length - 2; k += 2) { const l = Math.hypot(q.p[k] - q.p[k - 2], q.p[k + 1] - q.p[k - 1]); if (r <= l) break; r -= l; } const dx = q.p[k] - q.p[k - 2], dz = q.p[k + 1] - q.p[k - 1], l = Math.hypot(dx, dz) || 1; return [q.p[k - 2] + dx / l * r - dz / l * o, q.p[k - 1] + dz / l * r + dx / l * o]; }, raya = (D, s0, s1, o, w) => { const a = en(s0, o - w), b = en(s1, o - w), e = en(s1, o + w), d = en(s0, o + w); q4(D, [...a, ...b, ...e, ...d]); };
      if (ca > 1 && q.w > 8.6) for (let k = 1; k < ca; k++) { const o = k * q.w / ca - q.w / 2; if (!mano && k * 2 === ca) { for (let s = ini + 4; s < fin - 4; s += 12) { raya(amar, s, Math.min(s + 12, fin - 4), -.13, .05); raya(amar, s, Math.min(s + 12, fin - 4), .13, .05); } } else for (let s = ini + 5; s < fin - 6; s += 8) raya(W, s, s + 3, o, .06); }
      // Sendas solo donde la calle que cruza es avenida.
      for (const [nd, s, l] of [[q.a, ini, 1], [q.b, fin, -1]]) if (this.grado[nd] > 2 && (q.f & 64 || this.nr[nd] > 9) && q.l > 30) { const s0 = l > 0 ? s - 1 : s - 2; for (let o = -q.w / 2 + .6; o < q.w / 2 - .4; o += 1.05) raya(W, s0, s0 + 3, o + .22, .24); } }
    this.piso(p, n, this.mot.ms.blanca, c); this.piso(amar[0], amar[1], this.mot.ms.amarilla, c);
  }

  /** Renglón de la lámina para un nombre; reusa el que hace más tiempo no se pide. */
  renglon(t) { let i = this.ln.get(t); if (i != null) { this.ln.delete(t); this.ln.set(t, i); return i; } if (this.ln.size < 128) i = this.ln.size; else { const [v, k] = this.ln.entries().next().value; this.ln.delete(v); i = k; } this.ln.set(t, i); const c = document.createElement('canvas'); c.width = 512; c.height = 32; const x = c.getContext('2d', { willReadFrequently: true }), X = 0, Y = 0; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#10212b'; x.fillRect(X, Y, 512, 32); x.strokeStyle = '#e8e8e4'; x.lineWidth = 2; x.strokeRect(X + 2, Y + 2, 508, 28); x.fillStyle = '#f4f4f0'; let s = 24; do x.font = `700 ${s--}px Archivo,sans-serif`; while (x.measureText(t).width > 490); x.fillText(t, X + 256, Y + 17); this.nuevos.push([i, c]); return i; }
  /** Sube los renglones que se escribieron, hasta ocho por cuadro. */
  subirNombres(todo) {
    if (!this.nuevos.length) return; const r = this.mot.r, l = this.nuevos.splice(0, todo ? 128 : 8), t = this.tn; l.forEach(([i, c], k) => { const q = new T.CanvasTexture(c); q.colorSpace = T.SRGBColorSpace; t.generateMipmaps = k === l.length - 1; r.copyTextureToTexture(q, t, null, new T.Vector2(i % 2 * 512, 2048 - 32 - (i >> 1) * 32)); q.dispose(); }); t.generateMipmaps = true;
  }
  carteles(c) {
    const p = [], u = [], nn = [], vis = new Set(); for (const q of c.e) for (const [nd, al] of [[q.a, q.lo], [q.b, q.hi]]) { if (vis.has(nd) || this.grado[nd] < 3 || nd < this.fijos.length) continue; vis.add(nd); const X = this.nx[nd], Z = this.ny[nd]; const j = q.p.length, a = nd === q.a ? Math.atan2(q.p[3] - Z, q.p[2] - X) : Math.atan2(q.p[j - 3] - Z, q.p[j - 4] - X), r = this.nr[nd] * 1.15, x = X + Math.cos(a + .8) * r * 1.35, z = Z + Math.sin(a + .8) * r * 1.35; c.cosas.carteles.push(x, z, a); const otra = this.calle(x + Math.cos(a + 1.57) * 12, z + Math.sin(a + 1.57) * 12), L = [[this.nombres[q.n] + (al ? '  ' + Math.floor(al / 100) * 100 : ''), a, 2.75]]; const o2 = this.calle(X + Math.cos(a + 1.57) * 20, Z + Math.sin(a + 1.57) * 20); if (o2 && o2.q.n !== q.n) L.push([this.nombres[o2.q.n] + (o2.q.lo ? '  ' + Math.floor(Math.min(o2.q.lo, o2.q.hi) / 100) * 100 : ''), a + 1.57, 2.97]);
      for (const [t, g, y] of L) { const i = this.renglon(t), U = i % 2 / 2, V = 1 - (i >> 1) / 64, w = .62, h = .078, dx = Math.cos(g), dz = Math.sin(g); for (const s of [1, -1]) { const ox = -dz * .012 * s, oz = dx * .012 * s, a = [x - dx * w * s + ox, y + h, z - dz * w * s + oz], b = [x + dx * w * s + ox, y + h, z + dz * w * s + oz], e = [b[0], y - h, b[2]], f = [a[0], y - h, a[2]]; p.push(...a, ...e, ...b, ...a, ...f, ...e); u.push(U, V, U + .5, V - 1 / 64, U + .5, V, U, V, U, V - 1 / 64, U + .5, V - 1 / 64); for (let k = 0; k < 6; k++) nn.push(-dz * s, 0, dx * s); } } }
    const o = this.malla(p, nn, this.mn, c); o?.geometry.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
  }

  /** Mapa de luz de los alrededores: R cielo visible, G altura (0 = no es de acá), B faroles. */
  alumbrar(px, pz) {
    const k = 512 / 1000, x0 = px - 500, z0 = pz - 500, x = this.lz.getContext('2d', { willReadFrequently: true }); x.globalCompositeOperation = 'source-over'; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, 512, 512); x.setTransform(k, 0, 0, k, -x0 * k, -z0 * k); const L = [...this.partes.values()].filter(c => Math.hypot(c.cx - px, c.cz - pz) < 900); x.lineCap = 'round'; x.strokeStyle = 'rgb(198,30,0)'; for (const c of L) for (const q of c.e) { x.lineWidth = q.w + 9; x.beginPath(); for (let i = 0; i < q.p.length; i += 2) x.lineTo(q.p[i], q.p[i + 1]); x.stroke(); }
    x.fillStyle = 'rgb(150,40,0)'; x.strokeStyle = 'rgb(150,40,0)'; x.lineWidth = 3; x.lineJoin = 'round'; for (const c of L) for (const m of c.m) { x.beginPath(); for (let i = 0; i < m.v.length; i += 2) x.lineTo(m.v[i], m.v[i + 1]); x.closePath(); x.fillStyle = m.f & 1 ? 'rgb(235,20,0)' : 'rgb(150,40,0)'; x.fill(); if (!(m.f & 1)) x.stroke(); }
    x.globalCompositeOperation = 'lighter'; if (!this.foco) { const c = this.foco = document.createElement('canvas'); c.width = c.height = 64; const y = c.getContext('2d'), g = y.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgb(0,0,170)'); g.addColorStop(.35, 'rgb(0,0,90)'); g.addColorStop(1, 'rgb(0,0,0)'); y.fillStyle = g; y.fillRect(0, 0, 64, 64); } for (const c of L) { const f = c.cosas?.faroles; if (f) for (let i = 0; i < f.length; i += 4) { const X = f[i] + Math.cos(f[i + 2]) * 2.6, Z = f[i + 1] + Math.sin(f[i + 2]) * 2.6; x.drawImage(this.foco, X - 17, Z - 17, 34, 34); } }
    this.tl.needsUpdate = true; this.mot.u.uLuz2R.value.set(x0, z0, 1000, 1000); this.luzEn = [px, pz];
  }

  /** Cada cuadro: decide qué partes hacen falta y avanza un poco de trabajo. `todo` arma ya lo cercano. */
  cuadro(px, pz, todo) {
    // Adentro del mapa detallado la ciudad de afuera queda atrás de las casas: alcanza con menos detalle.
    if (todo || Math.hypot(px - this.mira[0], pz - this.mira[1]) > 30) { this.r1 = this.calle(px, pz, 40) ? this.r1x : this.r1x * .52; this.mira = [px, pz]; const i0 = Math.floor((px - this.r2 - CH) / CH), i1 = Math.floor((px + this.r2 + CH) / CH), j0 = Math.floor((pz - this.r2 - CH) / CH), j1 = Math.floor((pz + this.r2 + CH) / CH), L = []; for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const c = this.partes.get(i + ',' + j); if (!c) continue; c.d = Math.hypot(Math.max(Math.abs(c.cx - px) - CH / 2, 0), Math.max(Math.abs(c.cz - pz) - CH / 2, 0)); if (c.d < this.r2) L.push(c); }
      const S = new Set(L); for (const c of this.cerca) if (!S.has(c) && c.st) this.borrar(c); this.cerca = L; for (const c of L) if (c.st === 2 && c.d > this.r1 + 130) { this.borrar(c); this.cambio = true; } this.cola = L.filter(c => c.d < this.r1 ? c.st < 2 : c.st < 1).sort((a, b) => a.d - b.d); }
    let listo = false; const t = performance.now(); while (this.cola.length) { const c = this.cola[0]; if (c.d < this.r1) { if (this.paso(c)) { this.cola.shift(); listo = true; } } else { this.lejos(c); this.cola.shift(); } if (!todo && performance.now() - t > 2.5) break; if (todo && c.d >= this.r1 && performance.now() - t > 2500) break; }
    this.subirNombres(todo);
    if (listo || this.cambio) { this.cambio = false; const l = this.cerca.filter(c => c.cosas).map(c => c.cosas); this.mot.sumarCosas(l); this.oscuro = true; }
    if (this.oscuro && (todo || !this.cola.some(c => c.d < this.r1)) || !this.luzEn || Math.hypot(px - this.luzEn[0], pz - this.luzEn[1]) > 170) { this.oscuro = false; this.alumbrar(px, pz); }
  }

  // ── Direcciones y caminos ──
  /** Calles cuyo nombre se parece a lo escrito, sin mirar tildes ni el orden de las palabras. */
  buscar(t, max = 6) { const q = llano(t).split(' ').filter(Boolean); if (!q.length) return []; this.ll ??= this.nombres.map(llano); return this.ll.map((n, i) => { const w = n.split(' '); let p = 0; for (const a of q) { const k = w.findIndex(b => b.startsWith(a)); if (k < 0) return null; p += w[k] === a ? 3 : 1; if (!k) p++; } return { i, n: this.nombres[i], p: p - w.length * .5 }; }).filter(Boolean).sort((a, b) => b.p - a.p).slice(0, max); }
  /** Camino más corto por las calles, respetando las manos. Recorre las del mapa detallado y las de afuera, que en la memoria están juntas. */
  camino(U, F, desde, q, t) {
    const E = OF.edges.p, nE = U[32 + OF.edges.i], nN = U[32 + OF.nodes.i], O0 = OF.out0.p, O = OF.outs.p, meta = this.e0 + q.i, D = new Float64Array(nN).fill(1e9), de = new Int32Array(nN).fill(-1), H = [], mete = (d, n) => { let i = H.length; H.push([d, n]); while (i && H[i - 1 >> 1][0] > d) { H[i] = H[i - 1 >> 1]; i = i - 1 >> 1; } H[i] = [d, n]; }, saca = () => { const r = H[0], u = H.pop(); if (H.length) { let i = 0; for (; ;) { let c = i * 2 + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= u[0]) break; H[i] = H[c]; i = c; } H[i] = u; } return r; };
    D[desde] = 0; mete(0, desde); const A = E + meta * 10, fin = U[A + 7] ? [U[A]] : [U[A], U[A + 1]]; while (H.length) { const [d, n] = saca(); if (d > D[n]) continue; if (fin.includes(n)) break; for (let k = U[O0 + n]; k < U[O0 + n + 1]; k++) { const c = U[O + k], o = E + (c >> 1) * 10, m = c & 1 ? U[o] : U[o + 1], w = F[o + 5], g = d + F[o + 4] * (w > 11 ? .72 : w < 6.3 ? 1.35 : 1) + 9; if (g < D[m]) { D[m] = g; de[m] = c; mete(g, m); } } }
    let n = fin.sort((a, b) => D[a] - D[b])[0]; if (D[n] > 9e8) return null; const l = [meta << 1 | (n === U[A] ? 0 : 1)]; while (n !== desde) { const c = de[n]; l.push(c); const o = E + (c >> 1) * 10; n = c & 1 ? U[o + 1] : U[o]; } return l.reverse();
  }
  /** Arma un recorrido jugable, con paradas y semáforos, para llegar a la cuadra `q`. */
  recorrido(U, F, d, desde, q, nombre) {
    const l = this.camino(U, F, desde, q); if (!l) return null; const E = OF.edges.p, N = OF.nodes.p, P = [], tramos = [], cruces = [], pon = (x, y) => { const n = P.length; if (n && Math.hypot(P[n - 3] - x, P[n - 2] - y) < .4) return; P.push(x, y, n ? P[n - 1] + Math.hypot(P[n - 3] - x, P[n - 2] - y) : 0); };
    const linea = c => { const o = E + (c >> 1) * 10, n = U[o + 3], p = []; for (let i = 0; i < n; i++) { const k = OF.epts.p + (U[o + 2] + (c & 1 ? n - 1 - i : i)) * 3; p.push([F[k], F[k + 1]]); } const w = F[o + 5], una = U[o + 7], ca = U[o + 6], an = una ? w / Math.max(ca, 1) : w / 2 / Math.max(ca >> 1, 1), lat = una && ca <= 1 ? 0 : w / 2 - an / 2 - (w > 11 ? .3 : 0); return { p: p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [q[0] - (b[1] - a[1]) / L * lat, q[1] + (b[0] - a[0]) / L * lat]; }), w, lat, l: F[o + 4], c, na: U[o + (c & 1)], nb: U[o + 1 - (c & 1)], g: U[o + (c & 1 ? 8 : 9)] }; };
    const L = l.map(linea), en = (p, s) => { for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], m = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s <= m || i === p.length - 1) { const k = m ? Math.min(1, s / m) : 0; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[1] - a[1], b[0] - a[0])]; } s -= m; } }, largo = p => p.reduce((s, q, i) => i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0, 0), tot = L.reduce((s, q) => s + q.l, 0), paso = Math.max(2.2, tot / 3300);
    L.forEach((q, i) => { const la = q.la = largo(q.p), r = n => Math.min(F[N + n * 5 + 3] + 2.5, la * .42), s0 = i ? r(q.na) : 0, s1 = i < L.length - 1 ? la - r(q.nb) : la; if (i && P.length) { const A = en(L[i - 1].p, L[i - 1].fin), B = en(q.p, s0), ux = Math.cos(A[2]), uy = Math.sin(A[2]), wx = Math.cos(B[2]), wy = Math.sin(B[2]), det = ux * wy - uy * wx, t = ((B[0] - A[0]) * wy - (B[1] - A[1]) * wx) / det; if (Math.abs(det) > .12 && t > 0 && t < 45) { const X = A[0] + ux * t, Y = A[1] + uy * t; for (let k = 1; k < 9; k++) { const z = k / 9, v = 1 - z; pon(v * v * A[0] + 2 * v * z * X + z * z * B[0], v * v * A[1] + 2 * v * z * Y + z * z * B[1]); } } }
      q.ini = s0; q.fin = s1; pon(...en(q.p, s0).slice(0, 2)); const S0 = P.at(-1); for (let s = s0; s < s1; s += paso) pon(...en(q.p, s).slice(0, 2)); pon(...en(q.p, s1).slice(0, 2)); q.S0 = S0; q.S1 = P.at(-1); if (i < L.length - 1 && U[N + q.nb * 5 + 2]) cruces.push([q.S1 - 1.5, q.nb, q.g]); });
    // Paradas: la primera enseguida, la última en la puerta y el resto repartido.
    const T = P.at(-1), cu = Math.max(2, Math.min(13, Math.round(T / 850))), par = [], nom = c => (c >> 1) >= this.e0 ? this.nombres[this.e[(c >> 1) - this.e0].n] : null, corto = s => s.replace(/^(Av|Pasaje|Pje)\.? /, ''), pone = (s, n) => { const q = L.find(q => s <= q.S1 && q.S1 - q.S0 > 42 && s >= q.S0 - 200) ?? L.at(-1), S = Math.max(q.S0 + 16, Math.min(q.S1 - 13, s)), k = (S - q.S0) / Math.max(q.S1 - q.S0, 1), [x, y, a] = en(q.p, q.ini + (q.fin - q.ini) * k), o = q.w / 2 - q.lat; if (par.length && S - par.at(-1).s < 120) return; const nx = F[N + q.nb * 5], ny = F[N + q.nb * 5 + 1], b = [[14, 1], [14, -1], [26, 1], [26, -1]].map(([r, g]) => this.calle(nx - Math.sin(a) * r * g, ny + Math.cos(a) * r * g, 9)).map(z => z && this.nombres[z.q.n]).find(z => z && z !== nom(q.c)); par.push({ s: +S.toFixed(1), x: x - Math.sin(a) * o, y: y + Math.cos(a) * o, a, n: n ?? (nom(q.c) ? corto(nom(q.c)) + (b ? ' y ' + corto(b) : '') : this.cartelDe(d, x, y)), l: o, t: 'poste' }); };
    for (let i = 0; i < cu; i++) pone(60 + (T - 90) * i / cu); pone(T - 14, nombre); if (par.at(-1).n !== nombre) { par.at(-1).n = nombre; }
    const lugares = []; for (const q of L) if (q.w > 9.5) for (let s = q.S0 + 30; s < q.S1 - 30; s += 45) lugares.push([s, q.w / 2 - q.lat, q.w / 2 + q.lat]);
    return { n: nombre, d: '', p: P, paradas: par, cruces: cruces.slice(0, 118), lugares };
  }
  /** Esquina más cercana según los carteles del mapa detallado. */
  cartelDe(d, x, y) { const l = d.carteles.map(c => [Math.hypot(c.x - x, c.y - y), c.t]).sort((a, b) => a[0] - b[0]), a = l[0]?.[1], b = l.find(q => q[1] !== a)?.[1], c = s => s?.replace(/^(Av|Avenida)\.? /, ''); return a ? c(a) + (b ? ' y ' + c(b) : '') : '1010'; }
  /** Calles de una parte, para el mapita. */
  plano(c) { if (c.pl) return c.pl; const a = new Path2D, b = new Path2D; for (const q of c.e) { const p = q.f & 64 ? b : a; for (let i = 0; i < q.p.length; i += 2) i ? p.lineTo(q.p[i], q.p[i + 1]) : p.moveTo(q.p[0], q.p[1]); } return c.pl = [a, b]; }
  enCaja(x0, y0, x1, y1) { const l = []; for (let i = Math.floor(x0 / CH); i <= Math.floor(x1 / CH); i++) for (let j = Math.floor(y0 / CH); j <= Math.floor(y1 / CH); j++) { const c = this.partes.get(i + ',' + j); if (c) l.push(c); } return l; }

  /** Esquina de dos calles, con el rumbo de la primera. */
  esquina(a, b) { const A = this.nombres.indexOf(a), B = this.nombres.indexOf(b), en = new Set(); for (const q of this.e) if (q.n === B) { en.add(q.a); en.add(q.b); } for (const q of this.e) if (q.n === A && q.l > 45) for (const n of [q.b, q.a]) if (en.has(n)) { const s = n === q.b ? 1 : -1, j = q.p.length, t = n === q.b ? [q.p[j - 4], q.p[j - 3], q.p[j - 2], q.p[j - 1]] : [q.p[2], q.p[3], q.p[0], q.p[1]], an = Math.atan2(t[3] - t[1], t[2] - t[0]), d = this.nr[n] + 13, o = q.w / 2 - 1.45; return { x: t[2] - Math.cos(an) * d - Math.sin(an) * o, y: t[3] - Math.sin(an) * d + Math.cos(an) * o, a: an, s }; } return null; }

  /** Punto de la ciudad para una calle y una altura. */
  direccion(i, al) { let best = null, bd = 1e9; for (const q of this.e) { if (q.n !== i) continue; const a = Math.min(q.lo, q.hi), b = Math.max(q.lo, q.hi), d = al >= a && al <= b ? 0 : Math.min(Math.abs(al - a), Math.abs(al - b)) + 1; if (d < bd) { bd = d; best = { q, t: b > a ? Math.max(.08, Math.min(.92, (al - q.lo) / (q.hi - q.lo || 1))) : .5 }; } } return best && { ...best, falta: bd }; }
}
