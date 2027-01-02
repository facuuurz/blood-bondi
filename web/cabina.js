// La cabina: baja la consola, acomoda el volante y suma lo que hace que parezca un colectivo nuestro: manos, cuerina, fileteado, ventilador y desgaste.
// Ejes del modelo: X hacia adelante, Y hacia arriba, Z hacia la derecha.
import * as T from './three.js';

const PI = Math.PI, V = (x, y, z) => new T.Vector3(x, y, z);
const junta = l => { const g = l.map(([q, c, m]) => { const a = q.index ? q.toNonIndexed() : q; if (m) a.applyMatrix4(m); for (const k of Object.keys(a.attributes)) if (!/^(position|normal|uv)$/.test(k)) a.deleteAttribute(k); const n = a.attributes.position.count, co = new Float32Array(n * 3), k = new T.Color(c); for (let i = 0; i < n; i++) co.set([k.r, k.g, k.b], i * 3); a.setAttribute('color', new T.BufferAttribute(co, 3)); return a; }); return T.mergeGeometries(g, false); };
const en = (p, r = [0, 0, 0], s = [1, 1, 1]) => new T.Matrix4().compose(V(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), V(...s));
const tela = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };

/** Una mano cerrada sobre el aro, con la palma en el origen. El aro pasa a lo largo de Z y el antebrazo sale hacia -X. */
function mano(lado) {
  const piel = 0xb98262, oscuro = 0xa87253, l = [], cap = (r, h, c, p, rot) => l.push([new T.CapsuleGeometry(r, h, 5, 10), c, en(p, rot)]);
  l.push([new T.SphereGeometry(.05, 18, 14), piel, en([-.05, .012, 0], [0, 0, .25], [1.15, .55, .95])]);
  for (let i = 0; i < 4; i++) { const z = (i - 1.5) * .0215, k = i === 0 || i === 3 ? .92 : 1; cap(.0105 * k, .03, piel, [-.008, .030, z], [0, 0, PI / 2 - .25]); cap(.0100 * k, .024, piel, [.027, .010, z], [0, 0, .12]); cap(.0092 * k, .016, oscuro, [.012, -.020, z], [0, 0, 1.15]); }
  cap(.0125, .034, piel, [-.022, -.016, -lado * .038], [.35 * lado, .5 * lado, 1.15]); l.push([new T.SphereGeometry(.031, 14, 10), piel, en([-.1, .008, 0], [0, 0, 0], [1.25, .82, 1])]);
  return junta(l);
}
/** Antebrazo de largo 1 sobre -X: piel en la muñeca y manga celeste. */
function brazo() { const c = 0x8fb7dc, l = []; l.push([new T.CylinderGeometry(.030, .027, .2, 14), 0xb98262, en([-.1, 0, 0], [0, 0, PI / 2])]); l.push([new T.CylinderGeometry(.052, .041, .84, 16, 4), c, en([-.58, 0, 0], [0, 0, PI / 2])]); l.push([new T.CylinderGeometry(.045, .045, .07, 16), 0xa6c8e6, en([-.19, 0, 0], [0, 0, PI / 2])]); return junta(l); }

export class Cabina {
  constructor(mot) {
    const N = mot.nb, g = this.g = new T.Group(); this.mot = mot; mot.bus.add(g);
    // ── Consola más baja: antes tapaba el medio de la calle ──
    const baja = .15, zona = (x, y, z) => x > 4.72 && x < 5.34 && z > -1.10 && z < .245 && y > 1.13, corre = o => { const at = o.geometry.attributes.position; if (at.userDataBaja) return; at.userDataBaja = true; for (let i = 0; i < at.count; i++) { const x = at.getX(i), y = at.getY(i), z = at.getZ(i); if (zona(x, y, z)) at.setY(i, y - baja * Math.min(1, (y - 1.13) / .16)); } at.needsUpdate = true; o.geometry.computeBoundingSphere(); };
    N.interior?.traverse(o => { if (o.isMesh && /^(detalle|plastico|tablero_luces)$/.test([].concat(o.material)[0].name)) corre(o); }); for (const k of ['aguja_velocidad', 'aguja_bronca']) if (N[k]) N[k].position.y -= baja;
    // Volante de colectivo: más grande y más acostado.
    const vo = N.volante; if (vo) { vo.scale.setScalar(1.16); vo.position.set(4.44, 1.555, -.62); vo.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), .22)); vo.userData.q0 = vo.quaternion.clone(); }

    const mate = mot.vestir(new T.MeshStandardMaterial({ vertexColors: true, roughness: .72 }), { dentro: 1, claves: 'cabina' }), piel = mot.vestir(new T.MeshStandardMaterial({ vertexColors: true, roughness: .62 }), { dentro: 1, claves: 'cabina' });
    const pone = (geo, mt) => { const m = new T.Mesh(geo, mt); m.receiveShadow = true; m.castShadow = false; g.add(m); return m; };
    // ── Cuerina capitoné bordó arriba de la consola, con vivo dorado ──
    const cuero = tela(512, 256, (x, w, h) => { x.fillStyle = '#5d1220'; x.fillRect(0, 0, w, h); for (let j = -1; j < 5; j++) for (let i = -1; i < 9; i++) { const X = i * 64 + (j & 1) * 32, Y = j * 64, q = x.createRadialGradient(X + 32, Y + 32, 2, X + 32, Y + 32, 44); q.addColorStop(0, '#8d2334'); q.addColorStop(.7, '#5f1322'); q.addColorStop(1, '#2d0810'); x.fillStyle = q; x.beginPath(); x.moveTo(X + 32, Y); x.lineTo(X + 64, Y + 32); x.lineTo(X + 32, Y + 64); x.lineTo(X, Y + 32); x.fill(); x.fillStyle = '#e0b04a'; x.beginPath(); x.arc(X + 32, Y, 3.4, 0, 7); x.fill(); } }); cuero.wrapS = cuero.wrapT = T.RepeatWrapping;
    const mC = mot.vestir(new T.MeshStandardMaterial({ map: cuero, roughness: .46 }), { dentro: 1, claves: 'cabina2' });
    { const f = new T.Shape(); f.moveTo(-.105, 0); f.quadraticCurveTo(-.112, .034, -.07, .042); f.lineTo(.08, .050); f.quadraticCurveTo(.115, .046, .11, 0); f.closePath(); const t = new T.ExtrudeGeometry(f, { depth: .865, bevelEnabled: true, bevelSize: .008, bevelThickness: .01, bevelSegments: 3, curveSegments: 8 }); const p = t.attributes.position, u = t.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getZ(i) * 1.5, (p.getX(i) + p.getY(i)) * 3); pone(t.applyMatrix4(en([5.035, 1.702, -1.085])), mC); }
    // ── Fileteado en el frente de la consola de la derecha ──
    const fil = tela(1024, 160, (x, w, h) => { x.fillStyle = '#12306f'; x.fillRect(0, 0, w, h); x.strokeStyle = '#e3b23c'; x.lineWidth = 6; x.strokeRect(8, 8, w - 16, h - 16); x.lineWidth = 2; x.strokeStyle = '#f6e3a8'; x.strokeRect(16, 16, w - 32, h - 32); const rulo = (X, s) => { x.save(); x.translate(X, h / 2); x.scale(s, 1); x.lineCap = 'round'; for (const [c, d, a] of [['#5b3a06', 11, 2], ['#e9b845', 8, 0], ['#fff1bf', 2.5, -2]]) { x.strokeStyle = c; x.lineWidth = d; x.beginPath(); x.moveTo(0, a); x.bezierCurveTo(50, -46 + a, 110, -46 + a, 128, -8 + a); x.bezierCurveTo(138, 22 + a, 98, 30 + a, 94, 6 + a); x.moveTo(40, 8 + a); x.bezierCurveTo(90, 46 + a, 150, 40 + a, 196, 6 + a); x.stroke(); } x.restore(); }, flor = X => { x.save(); x.translate(X, h / 2); for (let i = 0; i < 8; i++) { x.rotate(PI / 4); x.fillStyle = i & 1 ? '#f2a0ae' : '#d8324a'; x.beginPath(); x.ellipse(0, -18, 10, 17, 0, 0, 7); x.fill(); } x.fillStyle = '#f7d774'; x.beginPath(); x.arc(0, 0, 9, 0, 7); x.fill(); x.restore(); }; rulo(250, -1); rulo(774, 1); flor(232); flor(792); x.fillStyle = '#f7e3a4'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = '#0009'; x.shadowOffsetY = 3; x.font = '400 46px Chango,sans-serif'; x.fillText('Despacito y por las piedras', w / 2, h / 2 + 3, 470); });
    const mF = mot.vestir(new T.MeshStandardMaterial({ map: fil, roughness: .38 }), { dentro: 1, claves: 'cabina2' }); const pf = pone(new T.PlaneGeometry(.80, .125).rotateY(-PI / 2), mF); pf.position.set(4.788, 1.19, .52); pf.rotation.z = .30;
    // ── Ventiladorcito, calcos y fotos ──
    { const n = 0x23262a, c = 0xc9ced3, l = [[new T.CylinderGeometry(.035, .045, .025, 16), n, en([0, 0, 0])], [new T.CylinderGeometry(.008, .008, .09, 8), n, en([0, .05, 0])], [new T.CylinderGeometry(.022, .03, .06, 14), n, en([.03, .125, 0], [0, 0, PI / 2])], ...[.088, .066, .04].map(r => [new T.TorusGeometry(r, .0028, 6, 30), c, en([-.022, .125, 0], [0, PI / 2, 0])]), [new T.TorusGeometry(.088, .0035, 6, 30), c, en([.012, .125, 0], [0, PI / 2, 0])], ...[...Array(10)].map((_, i) => [new T.CylinderGeometry(.0018, .0018, .176, 5), c, en([-.022, .125, 0], [i * PI / 10, 0, 0])])]; const v = pone(junta(l), mate); v.position.set(5.06, 1.762, -1.0); v.rotation.y = -.35; const p = pone(junta([...Array(4)].map((_, i) => [new T.BoxGeometry(.004, .07, .036), 0x3f86c8, new T.Matrix4().makeRotationX(i * PI / 2).multiply(en([0, .04, 0], [0, .5, 0]))])), mate); v.add(p); p.position.set(-.006, .125, 0); this.aspas = p; }
    { const t = tela(256, 180, (x, w, h) => { x.fillStyle = '#f4efe2'; x.fillRect(0, 0, w, h); x.fillStyle = '#9cc7e8'; x.fillRect(12, 12, w - 24, h - 52); x.fillStyle = '#5b8c4a'; x.fillRect(12, 96, w - 24, 32); for (const [X, c, s] of [[88, '#3c2b20', 1], [128, '#a5552e', .8], [166, '#3c2b20', .62]]) { x.fillStyle = ['#c23b3b', '#e7c24c', '#3a63b0'][X % 3]; x.beginPath(); x.ellipse(X, 128, 22 * s, 42 * s, 0, PI, 0); x.fill(); x.fillStyle = '#d9a27e'; x.beginPath(); x.arc(X, 78 + (1 - s) * 40, 14 * s, 0, 7); x.fill(); x.fillStyle = c; x.beginPath(); x.arc(X, 73 + (1 - s) * 40, 15 * s, PI, 0); x.fill(); } x.fillStyle = '#33302b'; x.textAlign = 'center'; x.font = '700 21px Archivo,sans-serif'; x.fillText('Volvé, viejo', w / 2, h - 15); }); const m = pone(new T.PlaneGeometry(.115, .08).rotateY(-PI / 2), mot.vestir(new T.MeshStandardMaterial({ map: t, roughness: .5 }), { dentro: 1, claves: 'cabina2' })); m.position.set(5.0, 1.800, -.33); m.rotation.z = .22; m.rotation.y = .1; this.foto = m; }
    // Zapatilla de tela en el parante y trapo rejilla: lo que siempre anda por ahí.
    { const s = new T.PlaneGeometry(.19, .15, 10, 8).rotateX(-PI / 2), p = s.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, .009 * Math.sin(p.getX(i) * 47) * Math.cos(p.getZ(i) * 39) + .012); s.computeVertexNormals(); const t = tela(128, 128, (x, w, h) => { x.fillStyle = '#d9d2bd'; x.fillRect(0, 0, w, h); x.strokeStyle = '#c9483f'; x.lineWidth = 5; for (const q of [14, 24, 104, 114]) { x.beginPath(); x.moveTo(q, 0); x.lineTo(q, h); x.moveTo(0, q); x.lineTo(w, q); x.stroke(); } x.strokeStyle = '#0001'; x.lineWidth = 1; for (let i = 0; i < 128; i += 4) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); } }); const m = pone(s, mot.vestir(new T.MeshStandardMaterial({ map: t, roughness: 1, side: T.DoubleSide }), { dentro: 1, claves: 'cabina2' })); m.position.set(5.06, 1.375, .43); m.rotation.y = .35; }

    // ── Manos ──
    this.brazos = [-1, 1].map(lado => { const a = new T.Group(), m = new T.Mesh(mano(lado), piel), b = new T.Mesh(brazo(), piel); a.add(m, b); m.receiveShadow = b.receiveShadow = true; g.add(a); return { a, m, b, lado, p: V(0, 0, 0), q: new T.Quaternion(), al: 0 }; });
    this.desgaste(); this.g.traverse(o => { o.castShadow = false; });
  }

  /** Polvo en lo que mira para arriba, brillo gastado y rayones en los plásticos y chapas de adentro. */
  desgaste() {
    const M = this.mot, hechos = new Set(); M.nb.interior?.traverse(o => { if (!o.isMesh) return; for (const m of [].concat(o.material)) { if (hechos.has(m) || !/^(plastico|melamina|detalle|piso_goma|asiento)$/.test(m.name)) continue; hechos.add(m); if (m.name === 'melamina') m.color.multiply(new T.Color(1, .94, .80)); const base = m.onBeforeCompile, piso = m.name === 'piso_goma', c0 = m.customProgramCacheKey; m.onBeforeCompile = (s, r) => { base.call(m, s, r); s.uniforms.tR = { value: M.tR }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAd,vAn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAd=position; vAn=normal;');
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vAd,vAn; uniform sampler2D tR;\nvoid main() {').replace('#include <color_fragment>', `#include <color_fragment>
        float uso=0.; { vec3 a=abs(vAn); vec2 p=a.y>.6?vAd.xz:a.x>a.z?vAd.zy:vAd.xy; vec4 r1=texture2D(tR,p*1.7), r2=texture2D(tR,p*9.3+.4), r3=texture2D(tR,vec2(p.x*23.,p.y*2.1));
          float polvo=smoothstep(.35,.9,vAn.y)*smoothstep(.2,.9,r1.r*.5+r2.g*.5), raya=smoothstep(.70,.78,r3.r)*smoothstep(.5,.7,r1.b); uso=r1.g;
          diffuseColor.rgb*=.94+.12*r1.b; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.21,.17),polvo*${piso ? '.20' : m.name === 'asiento' ? '.02' : '.07'}); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.7+.03,raya*.35); }`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*(.72+.55*uso),.05,1.);'); }; m.customProgramCacheKey = () => 'uso' + m.name + c0.call(m); m.needsUpdate = true; } });
  }

  /** `h` es el tablero de Blood. Las manos siguen el aro un poco y después lo dejan correr. */
  cuadro(h, vista, dt, manos) {
    const ve = vista === 0; this.g.visible = vista !== 1 || this.mot.nivel !== 'baja'; if (this.aspas) this.aspas.rotation.x += dt * 21; for (const b of this.brazos) b.a.visible = ve && manos; if (!ve || !manos) return;
    const vo = this.mot.nb.volante, giro = h[37] * 4.2, R = .2385 * 1.16, W = this.w ??= V(0, 0, 0), q = this.q ??= new T.Quaternion(), e = this.e ??= V(0, 0, 0), ej = this.ej ??= V(0, 0, 0);
    // En las paradas la derecha va a la palanca; con la puerta quieta vuelve al volante.
    const cambio = Math.max(Math.min(1, h[90] * 1.6), 0), k = Math.min(1, dt * 7);
    for (const b of this.brazos) {
      const base = b.lado < 0 ? 2.62 : .52, al = base - Math.sin(Math.max(-1.45, Math.min(1.45, giro * .55))) * .62; b.al += (al - b.al) * Math.min(1, dt * 14 || 1);
      // Punto del aro en el plano del volante (YZ local, sin el giro).
      W.set(0, -Math.sin(b.al) * R, Math.cos(b.al) * R).applyQuaternion(vo.userData.q0).add(vo.position); ej.set(0, Math.cos(b.al), Math.sin(b.al)).applyQuaternion(vo.userData.q0);
      if (b.lado > 0) { b.cam = (b.cam ?? 0) + (cambio - (b.cam ?? 0)) * k; W.lerp(e.set(4.205, 1.315, -.085), b.cam); ej.lerp(e.set(0, .15, 1), b.cam).normalize(); }
      const codo = e.set(3.74 + (b.lado > 0 ? .05 : 0), 1.335, -.62 + b.lado * .36), dx = (this.dx ??= V(0, 0, 0)).copy(W).sub(codo), L = dx.length(); dx.normalize(); const z = (this.z ??= V(0, 0, 0)).copy(ej).multiplyScalar(ej.z < 0 ? -1 : 1); const y = (this.y ??= V(0, 0, 0)).crossVectors(z, dx).normalize(); z.crossVectors(dx, y); (this.mm ??= new T.Matrix4()).makeBasis(dx, y, z);
      b.a.quaternion.setFromRotationMatrix(this.mm); b.a.position.copy(W); b.b.position.set(-.085, 0, 0); b.b.scale.set(Math.max(.2, L - .09), 1, 1); }
  }
}
