// Une piezas para que el procesador mande menos órdenes de dibujo. Es lo que más pesa en el juego:
// cada malla cuesta lo mismo tenga diez triángulos o diez mil, y se repite en cada cascada de sombra.
import * as T from './three.js';

/** Mallas de un modelo con su posición respecto de la raíz. */
export function piezas(raiz, base, extra) { raiz.updateMatrixWorld(true); const inv = new T.Matrix4().copy(base ?? raiz.matrixWorld).invert(), l = []; raiz.traverse(o => { if (o.isMesh) l.push({ g: o.geometry, mt: o.material, m: inv.clone().multiply(o.matrixWorld), nombre: o.name, ...extra }); }); return l; }

export function unir(l, conColor) {
  let nv = 0, ni = 0; for (const p of l) { nv += p.g.attributes.position.count; ni += p.g.index?.count ?? p.g.attributes.position.count; }
  const P = new Float32Array(nv * 3), N = conColor && new Float32Array(nv * 3), U = conColor && new Float32Array(nv * 2), C = conColor && new Float32Array(nv * 3), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), v = new T.Vector3(), nm = new T.Matrix3(); let a = 0, b = 0;
  for (const p of l) {
    const { position: q, normal: n, uv, color: c } = p.g.attributes, k = p.mt.color, da = p.m.determinant() < 0; nm.getNormalMatrix(p.m);
    for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i).applyMatrix4(p.m).toArray(P, (a + i) * 3); if (!conColor) continue; if (n) v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray(N, (a + i) * 3); if (uv) { U[(a + i) * 2] = uv.getX(i); U[(a + i) * 2 + 1] = uv.getY(i); } const t = c && p.mt.vertexColors; C[(a + i) * 3] = k.r * (t ? c.getX(i) : 1); C[(a + i) * 3 + 1] = k.g * (t ? c.getY(i) : 1); C[(a + i) * 3 + 2] = k.b * (t ? c.getZ(i) : 1); }
    const ix = p.g.index, m = ix?.count ?? q.count; for (let i = 0; i < m; i += 3) { const x = [0, 1, 2].map(j => a + (ix ? ix.getX(i + j) : i + j)); if (da) x.reverse(); I.set(x, b + i); } a += q.count; b += m;
  }
  // A los vértices de las ruedas se les anota el centro del eje, para poder girarlas en la placa. El cuarto número: 1 atrás, 2 adelante.
  let eje = null; if (conColor && l.some(p => p.rueda)) { eje = new Float32Array(nv * 4); let z = 0; for (const p of l) { const n = p.g.attributes.position.count; if (p.rueda) { const c = [1, 2].map(() => [1e9, -1e9, 1e9, -1e9]); for (let i = z; i < z + n; i++) { const q = c[P[i * 3] > 0 ? 1 : 0]; q[0] = Math.min(q[0], P[i * 3]); q[1] = Math.max(q[1], P[i * 3]); q[2] = Math.min(q[2], P[i * 3 + 1]); q[3] = Math.max(q[3], P[i * 3 + 1]); } for (let i = z; i < z + n; i++) { const k = P[i * 3] > 0 ? 1 : 0, q = c[k], d = P[i * 3 + 2]; eje.set([(q[0] + q[1]) / 2, (q[2] + q[3]) / 2, Math.abs(d) < .3 ? 0 : Math.sign(d) * p.ancho, k + 1], i * 4); } } z += n; } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); if (conColor) { g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setAttribute('color', new T.BufferAttribute(C, 3)); if (eje) g.setAttribute('eje', new T.BufferAttribute(eje, 4)); } g.setIndex(new T.BufferAttribute(I, 1)); g.computeBoundingSphere(); return g;
}
const brilla = m => m.emissive && m.emissive.r + m.emissive.g + m.emissive.b > .01;

/** Junta las piezas que usan la misma textura. El color de cada una queda en los vértices. `solo` son materiales que no se tocan. */
export function fusionar(l, solo = /^$/) {
  const G = new Map(); for (const p of l) { const m = p.mt, k = solo.test(m.name) || brilla(m) ? 's:' + m.uuid : [m.map?.source.uuid ?? '', m.normalMap?.source.uuid ?? '', m.transparent, m.alphaTest > 0, m.side].join(); if (!G.has(k)) G.set(k, []); G.get(k).push(p); }
  return [...G.values()].map(q => { const mayor = q.reduce((a, p) => p.g.attributes.position.count > a.g.attributes.position.count ? p : a), m0 = mayor.mt; if (q.length === 1 && !q[0].rueda && q[0].m.equals(new T.Matrix4())) return { g: q[0].g, mt: m0, nombre: m0.name }; const sola = q.every(p => p.mt === m0);
    if (sola) { const k = m0.color.clone(); m0.color.setRGB(1, 1, 1); const g = unir(q, true); m0.color.copy(k); return { g, mt: m0, nombre: m0.name, conservar: true }; }
    const mt = m0.clone(); mt.name = m0.name; mt.color.setRGB(1, 1, 1); mt.vertexColors = true; mt.userData = {}; return { g: unir(q, true), mt, nombre: [...new Set(q.map(p => p.mt.name))].join('+') }; });
}
const MT_SOMBRA = new T.MeshBasicMaterial({ side: T.DoubleSide });
/** Un solo cuerpo, sin materiales, para proyectar la sombra de todas las piezas. Los vidrios no cuentan. */
export function cuerpoDeSombra(l) { const q = l.filter(p => !p.mt.transparent && !/^vidrio/.test(p.mt.name)); return q.length ? unir(q, false) : null; }

/** Lleva la cuenta de los cuerpos que solo existen mientras se dibujan las sombras. */
export class Sombras {
  constructor(r) { this.l = new Set(); const sm = r.shadowMap, de = sm.render; sm.render = (...a) => { if (!sm.autoUpdate && !sm.needsUpdate) return; const [luces, ...x] = a, pide = sm.needsUpdate;
      // Cada cascada va por separado, con los cuerpos que le tocan: recorrerlos en todas costaba más que dibujarlos.
      for (const l of luces) { if (!l.shadow || (!l.shadow.autoUpdate && !l.shadow.needsUpdate)) continue; for (const m of this.l) { const c = m.userData.luz; m.visible = m.userData.si !== false && (c ? c === l && m.userData.lista.n > 0 : m.count !== 0); } sm.needsUpdate = pide; de.call(sm, [l], ...x); } for (const m of this.l) m.visible = false; }; }
  malla(g) { const m = new T.Mesh(g, MT_SOMBRA); return this.alta(m); }
  muchas(g, matriz, max) { const m = new T.InstancedMesh(g, MT_SOMBRA, 1); m.instanceMatrix = matriz; m.count = 0; m.frustumCulled = false; m.max = max; return this.alta(m); }
  alta(m) { m.castShadow = true; m.visible = false; this.l.add(m); return m; }
  baja(de) { for (const m of this.l) { for (let p = m; p; p = p.parent) if (p === de) { this.l.delete(m); break; } } }
}
/** Sube a la placa solo las copias que se usan. */
export const subir = (at, n) => { at.clearUpdateRanges(); if (n) { at.addUpdateRange(0, n * at.itemSize); at.needsUpdate = true; } };
