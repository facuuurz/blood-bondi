// Luz de las vidrieras: de noche cada local pinta la vereda y el asfalto con su color. Es un mapa chico que acompaña a la cámara.
import * as T from './three.js';
import { cerrado } from './frentes.js';
// Color de la luz de cada rubro, en el orden de locales.js.
const COL = [[255, 226, 190], [255, 190, 110], [196, 255, 226], [255, 236, 196], [255, 184, 104], [255, 232, 196], [255, 222, 180], [255, 176, 104], [255, 168, 88], [255, 196, 222], [255, 228, 200], [232, 244, 255], [140, 214, 255], [255, 216, 240], [255, 236, 232], [255, 214, 160], [232, 246, 255], [255, 232, 206], [255, 176, 104], [255, 250, 240]], LADO = 240;
export class Vidrieras {
  constructor(mot) { this.mot = mot; const n = this.n = mot.nivel === 'baja' ? 256 : 512, c = this.c = document.createElement('canvas'); c.width = c.height = n; this.t = new T.CanvasTexture(c); this.t.flipY = false; this.t.generateMipmaps = false; this.t.minFilter = T.LinearFilter; mot.u.uLuz3.value = this.t; this.en = null;
    this.s = COL.map(([r, g, b]) => { const q = document.createElement('canvas'); q.width = q.height = 64; const x = q.getContext('2d'), d = x.createImageData(64, 64); for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) { const u = Math.abs(i - 31.5) / 31.5, v = j / 63, k = Math.pow(Math.max(0, 1 - Math.pow(u, 3)), 1.2) * Math.pow(1 - v, 1.6) * .8, o = (j * 64 + i) * 4; d.data.set([r * k, g * k, b * k, 255], o); } x.putImageData(d, 0, 0); return q; }); }
  /** `l` son grupos de frentes: x, y, dirección a la calle, ancho y rubro. */
  cuadro(px, pz, l) {
    if (!(this.mot.noche > .3) && !(this.mot.u.uNoche.value > .1)) return; if (this.en && Math.hypot(px - this.en[0], pz - this.en[1]) < 40 && this.cu === this.mot.luzCambio) return; this.en = [px, pz]; this.cu = this.mot.luzCambio; const x = this.c.getContext('2d', { willReadFrequently: true }), k = this.n / LADO, x0 = px - LADO / 2, z0 = pz - LADO / 2; x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#000'; x.fillRect(0, 0, this.n, this.n); x.globalCompositeOperation = 'lighter';
    for (const f of l) for (let i = 0; i < f.length; i += 6) { if (cerrado(f[i + 5], 1)) continue; const X = f[i], Z = f[i + 1]; if (Math.abs(X - px) > LADO / 2 + 8 || Math.abs(Z - pz) > LADO / 2 + 8) continue; const nx = f[i + 2], nz = f[i + 3], w = f[i + 4] * 1.5, tx = nz, tz = -nx; x.setTransform(tx * w / 64 * k, tz * w / 64 * k, nx * 13 / 64 * k, nz * 13 / 64 * k, (X - x0 - tx * w / 2 - nx * .2) * k, (Z - z0 - tz * w / 2 - nz * .2) * k); x.drawImage(this.s[f[i + 5] % 100 % COL.length], 0, 0); }
    this.t.needsUpdate = true; this.mot.u.uLuz3R.value.set(x0, z0, LADO, LADO);
  }
}
