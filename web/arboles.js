// Árboles y pasto: dos especies más armadas con las piezas que ya se bajan, una silueta distinta por ejemplar,
// cambio de detalle fundido, flores de jacarandá en el piso y matas de pasto cerca de la cámara.
import * as T from './three.js';
const az = k => { const v = Math.sin(k * 127.1) * 43758.5453; return v - Math.floor(v); };

/** Copia un modelo con otros materiales. `mueve` cambia cada vértice, en metros. */
function copia(n, de, a, tintes, mueve) {
  const g = n.clone(true); g.name = n.name.replace(de, a); g.updateMatrixWorld(true); n.parent.add(g); const v = new T.Vector3();
  g.traverse(o => { if (!o.isMesh) return; const gm = o.geometry = o.geometry.clone(), P = gm.attributes.position, q = new Float32Array(P.count * 3), W = new T.Matrix4().copy(n.parent.matrixWorld).invert().multiply(o.matrixWorld), I = W.clone().invert(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(W); mueve(v, /corteza/.test(o.material.name)); v.applyMatrix4(I); v.toArray(q, i * 3); } gm.setAttribute('position', new T.BufferAttribute(q, 3)); gm.computeBoundingBox(); gm.computeBoundingSphere();
    const m = o.material = o.material.clone(); m.name = m.name.replace(de, a); const t = tintes[/_(\w+)$/.exec(m.name)?.[1]]; if (t) m.color.setRGB(...t); }); return g;
}
/** Palo borracho, con su tronco de botella, y ficus, petiso y cerrado. Salen del jacarandá y de la tipa. */
export function masEspecies(raiz) {
  const N = {}; raiz.updateMatrixWorld(true); raiz.traverse(o => { N[o.name] ??= o; }); if (N.palo_0) return;
  for (const k of [0, 1, 2]) {
    if (N['jacaranda_' + k]) copia(N['jacaranda_' + k], 'jacaranda', 'palo', { corteza: [.62, .74, .52], hojas: [1.9, 1.02, 1.0], lejos: [1.3, .84, .98] }, (v, tronco) => { if (tronco) { const r = Math.hypot(v.x, v.z), b = 1 + 1.9 * Math.exp(-(((v.y - 1.25) / 1.05) ** 2)); if (r < 1.1) { v.x *= b; v.z *= b; } } else { v.y = 4 + (v.y - 4) * .86; } });
    if (N['tipa_' + k]) copia(N['tipa_' + k], 'tipa', 'ficus', { corteza: [.8, .78, .74], hojas: [.42, .62, .40], lejos: [.42, .6, .4] }, (v, tronco) => { const a = v.y > 4 ? 4 + (v.y - 4) * .8 : v.y; v.y = a * .68; v.x *= .74; v.z *= .74; if (tronco && v.y < 2) { v.x *= 1.25; v.z *= 1.25; } });
  }
  // Cada nivel de detalle con su copia del material: así cada uno sabe en qué distancia aparece y desaparece.
  raiz.traverse(o => { if (o.isMesh) { let q = o, k = null; for (; q && k == null; q = q.parent) k = /^[a-z]+_(\d)$/.exec(q.name)?.[1]; if (k != null) { o.material = [].concat(o.material).map(m => { const c = m.clone(); c.name = m.name; c.userData = { ...m.userData, nivel: +k }; return c; }); if (o.material.length === 1) o.material = o.material[0]; } } });
}

/** Silueta propia: cada ejemplar se inclina, se ensancha de un lado y cambia de copa según dónde está plantado. */
export const SILUETA = `
  #ifdef USE_INSTANCING
  { float se=fract(sin(instanceMatrix[3].x*12.9898+instanceMatrix[3].z*78.233)*43758.5), s2=fract(se*57.31), s3=fract(se*131.77); float h_=max(transformed.y-1.2,0.), an=atan(transformed.z,transformed.x+.0001), ri=smoothstep(2.4,6.5,transformed.y);
    transformed.xz*=1.+ri*(.17*sin(an*2.+s2*6.28)+.10*sin(an*3.+s3*6.28)+(s3-.45)*.34); transformed.y+=ri*((s2-.5)*1.7+.45*sin(an+se*9.)); transformed.xz+=vec2(cos(se*6.28),sin(se*6.28))*h_*h_*.011*(s2-.15); }
  #endif`;
/** Cambio de detalle: un nivel se deshace en puntitos mientras aparece el otro, con el mismo dibujo, así nunca se ve el salto. */
export function fundido(s, nivel, radios, u) {
  s.uniforms.uRan = { value: new T.Vector2(nivel ? radios[nivel - 1] : -99, radios[nivel]) }; s.uniforms.uFunde = u;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vLe;').replace('#include <project_vertex>', '#include <project_vertex>\n#ifdef USE_INSTANCING\nvLe=length(instanceMatrix[3].xz-cameraPosition.xz);\n#else\nvLe=0.;\n#endif');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLe; uniform vec2 uRan; uniform float uFunde;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(uFunde>.5){ float di=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); if(smoothstep(uRan.y-5.,uRan.y-1.5,vLe)>di||smoothstep(uRan.x-5.,uRan.x-1.5,vLe)<=di-.001) discard; }');
}

/** Pétalos al pie de los jacarandás: un cuadrado por árbol, todo en una malla. */
export function petalos(mot, l) {
  if (!l.length) return; const p = [], u = [], ix = [], R = 4.6; for (const q of l) { const n = p.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(q.x + a * R, .158, q.z + b * R); u.push(a * R, b * R); } ix.push(n, n + 2, n + 1, n, n + 3, n + 2); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(new T.BufferAttribute(new Uint32Array(ix), 1));
  const o = new T.Mesh(g, mot.mPetalo ??= mot.vestir(new T.MeshStandardMaterial({ color: 0xffffff, roughness: .8, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -20 }), { claves: 'petalos', extra: s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPe;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPe=uv;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec2 vPe; vec2 hp(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.xx+p.yx)*p.xy); }\nvoid main() { float le=length(vWP-cameraPosition), r_=length(vPe); if(le>70.||r_>4.6) discard;`).replace('#include <map_fragment>', `{ float de=exp(-r_*r_*.10)*.75*smoothstep(4.6,3.2,r_), si=0.; vec3 k=vec3(0.); if(le<26.) for(int z=0;z<3;z++){ vec2 g=vWP.xz/(.062+.02*float(z))+float(z)*7.3, i=floor(g), h=hp(i+float(z)*17.); if(h.x<de){ vec2 q=fract(g)-.5-(hp(i+5.)-.5)*.5; float a=h.y*6.28; q=vec2(cos(a)*q.x+sin(a)*q.y,-sin(a)*q.x+cos(a)*q.y); float d=length(q*vec2(1.,1.9)); if(d<.40){ si=1.; k=mix(vec3(.20,.13,.44),vec3(.42,.30,.66),hp(i+9.).x)*(.8+.5*(1.-d/.4)); } } } float lj=smoothstep(14.,26.,le); vec2 h=hp(floor(vWP.xz*6.)); if(lj>0.&&h.x<de*lj*.8*smoothstep(70.,40.,le)){ si=1.; k=vec3(.30,.21,.52); } if(si<.5) discard; diffuseColor.rgb*=k; }`);
  } })); o.receiveShadow = true; mot.mapa.add(o); mot.pisos.push(o);
}

const MATAS = { alta: 2600, ultra: 4200 };
/** Pasto con volumen alrededor de la cámara, solo donde el mapa tiene pasto. */
export class Pasto {
  constructor(mot) {
    this.mot = mot; const n = MATAS[mot.nivel]; if (!n) return; this.R = mot.nivel === 'ultra' ? 19 : 15; const p = [], c = [], nn = []; for (let i = 0; i < 7; i++) { const a = i * 2.4, r = .03 + az(i) * .13, x = Math.cos(a) * r, z = Math.sin(a) * r, h = .09 + az(i + 5) * .10, w = .011, t = a * 1.7, dx = Math.cos(t) * w, dz = Math.sin(t) * w, lx = Math.cos(a) * h * .45, lz = Math.sin(a) * h * .45; p.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x + lx, h, z + lz); c.push(.10, .15, .045, .10, .15, .045, .34, .42, .13); for (let k = 0; k < 3; k++) nn.push(lx, 1, lz); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    const m = mot.vestir(new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: T.DoubleSide }), { claves: 'mata', extra: s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT,uLluvia;').replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n{ float f=instanceMatrix[3].x*1.3+instanceMatrix[3].z*.9, l_=length(instanceMatrix[3].xz-cameraPosition.xz); transformed.y*=smoothstep(' + this.R.toFixed(1) + ',' + (this.R * .55).toFixed(1) + ',l_); transformed.x+=sin(uT*1.7+f)*transformed.y*(.16+.2*uLluvia); transformed.z+=cos(uT*1.3+f*1.3)*transformed.y*.12; }\n#endif'); } });
    const o = this.o = new T.InstancedMesh(g, m, n); o.count = 0; o.frustumCulled = false; o.receiveShadow = true; o.matrixAutoUpdate = false; mot.esc.add(o); this.max = n;
  }
  ponerMapa(d) { if (!this.o) return; this.en = null; this.si = new Map(); this.g = new Map(); this.o.count = 0; this.P = d.pasto; const { v, i } = d.pasto ?? { v: [], i: [] }, k = 8; for (let t = 0; t < i.length; t += 3) { const a = i[t] * 2, b = i[t + 1] * 2, c = i[t + 2] * 2, x0 = Math.min(v[a], v[b], v[c]), x1 = Math.max(v[a], v[b], v[c]), z0 = Math.min(v[a + 1], v[b + 1], v[c + 1]), z1 = Math.max(v[a + 1], v[b + 1], v[c + 1]); if ((x1 - x0) * (z1 - z0) > 4e5) continue; for (let x = Math.floor(x0 / k); x <= Math.floor(x1 / k); x++) for (let z = Math.floor(z0 / k); z <= Math.floor(z1 / k); z++) { const q = x * 100003 + z; let l = this.g.get(q); if (!l) this.g.set(q, l = []); l.push(a, b, c); } } }
  hay(x, z) { const l = this.g.get(Math.floor(x / 8) * 100003 + Math.floor(z / 8)); if (!l) return false; const v = this.P.v; for (let t = 0; t < l.length; t += 3) { const a = l[t], b = l[t + 1], c = l[t + 2], s1 = (v[b] - v[a]) * (z - v[a + 1]) - (v[b + 1] - v[a + 1]) * (x - v[a]), s2 = (v[c] - v[b]) * (z - v[b + 1]) - (v[c + 1] - v[b + 1]) * (x - v[b]), s3 = (v[a] - v[c]) * (z - v[c + 1]) - (v[a + 1] - v[c + 1]) * (x - v[c]); if ((s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0)) return true; } return false; }
  cuadro(px, pz, py) {
    if (!this.o || !this.g) return; if (py > 14) { this.o.visible = false; this.en = null; return; } if (this.en && Math.hypot(px - this.en[0], pz - this.en[1]) < 2.5) return; this.en = [px, pz]; const R = this.R, e = .36, M = this.o.instanceMatrix.array; let n = 0; if (this.si.size > 60000) this.si.clear();
    for (let i = Math.floor((px - R) / e); i <= (px + R) / e && n < this.max; i++) for (let j = Math.floor((pz - R) / e); j <= (pz + R) / e && n < this.max; j++) { const k = i * 1000003 + j, x = (i + az(k % 9973)) * e, z = (j + az(k % 7919 + 3)) * e; if ((x - px) ** 2 + (z - pz) ** 2 > R * R) continue; let s = this.si.get(k); if (s === undefined) this.si.set(k, s = this.hay(x, z) && az(k % 8311) > .18); if (!s) continue; const a = az(k % 6007) * 6.28, t = .75 + az(k % 5003) * .9, c = Math.cos(a) * t, q = Math.sin(a) * t, o = n++ * 16; M[o] = c; M[o + 1] = 0; M[o + 2] = -q; M[o + 3] = 0; M[o + 4] = 0; M[o + 5] = t; M[o + 6] = 0; M[o + 7] = 0; M[o + 8] = q; M[o + 9] = 0; M[o + 10] = c; M[o + 11] = 0; M[o + 12] = x; M[o + 13] = .15; M[o + 14] = z; M[o + 15] = 1; }
    this.o.count = n; this.o.visible = n > 0; const A = this.o.instanceMatrix; A.clearUpdateRanges(); A.addUpdateRange(0, n * 16); A.needsUpdate = true;
  }
}
