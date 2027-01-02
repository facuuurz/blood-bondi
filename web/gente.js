// Dibuja a la gente con instancias. La animación viene horneada: cada cuadro de cada vértice está en una textura.
// Acá se mezclan las poses, se suavizan los giros y se camina entre la vereda, el pasillo y el asiento.
import { expandirLod } from './expandir.js';
import { subir } from './fusion.js';
const GLSL = `
uniform highp isampler2D posT, norT; uniform int uV; uniform vec3 uMin, uMax; attribute vec4 anim, anim2;
ivec4 leer(highp isampler2D t,int f){ int i=f*uV+gl_VertexID; return texelFetch(t,ivec2(i%2048,i/2048),0); }
vec3 posDe(int f){ return uMin+(vec3(leer(posT,f).xyz)+32768.)/65535.*(uMax-uMin); }
vec3 norDe(int f){ vec2 e=vec2(leer(norT,f).xy)/127.; vec3 n=vec3(e,1.-abs(e.x)-abs(e.y)); if(n.z<0.) n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.); return normalize(n); }
// Cada clip es (comienzo, cuadros, momento). Cuadros negativos: no se repite.
int cuadroDe(vec4 a,float t){ float n=abs(a.y); return int(a.x)+(a.y>0.?int(mod(t,n)):min(int(t),int(n)-1)); }
vec3 posClip(vec4 a){ return mix(posDe(cuadroDe(a,a.z)),posDe(cuadroDe(a,a.z+1.)),fract(a.z)); }
vec3 norClip(vec4 a){ return mix(norDe(cuadroDe(a,a.z)),norDe(cuadroDe(a,a.z+1.)),fract(a.z)); }
vec3 posAhora(){ vec3 p=posClip(anim); return anim2.w>.002?mix(p,posClip(anim2),anim2.w):p; }
vec3 norAhora(){ vec3 n=norClip(anim); return normalize(anim2.w>.002?mix(n,norClip(anim2),anim2.w):n); }
`;
const giro = x => x - Math.round(x / (2 * Math.PI)) * 2 * Math.PI, CAMINA = 0, SENTADO = 2, suave = k => k * k * (3 - 2 * k);
export function armarGente(mot, T) {
  const j = mot.gj, W = 2048, MAX = 150, tipos = [];
  const tex = (a, n, fmt, tipo, inf) => { const h = Math.ceil(n / W), k = fmt === T.RGBAIntegerFormat ? 4 : 2, d = new a.constructor(W * h * k); d.set(a); const t = new T.DataTexture(d, W, h, fmt, tipo); t.internalFormat = inf; t.needsUpdate = true; return t; };
  j.personas.forEach((p, pi) => {
    tipos.push([0, 1].map(l => {
      const m = expandirLod(j, mot.gbin, pi, l, 4), n = m.vertices * m.cuadros;
      const u = { posT: { value: tex(m.pos, n, T.RGBAIntegerFormat, T.ShortType, 'RGBA16I') }, norT: { value: tex(m.nor, n, T.RGIntegerFormat, T.ByteType, 'RG8I') }, uV: { value: m.vertices }, uMin: { value: new T.Vector3(...j.caja.min) }, uMax: { value: new T.Vector3(...j.caja.max) } };
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(m.vertices * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(m.vertices * 3).fill(.5), 3)); g.setAttribute('uv', new T.BufferAttribute(m.uv, 2, true)); g.setIndex(new T.BufferAttribute(m.indices, 1));
      const at = ['anim', 'anim2'].map(k => { const a = new T.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); return a; }); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e5);
      const toca = (s, normal) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + GLSL).replace('#include <begin_vertex>', 'vec3 transformed=posAhora();'); if (normal) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal=norAhora();'); };
      const mt = new T.MeshStandardMaterial({ map: mot.gtex[pi], roughness: .85, alphaTest: .5, side: T.DoubleSide }); mot.vestir(mt, { extra: s => toca(s, true), claves: 'gente' });
      const im = new T.InstancedMesh(g, mt, MAX); im.frustumCulled = false; im.castShadow = l === 0 || mot.q.gtao; im.receiveShadow = true; const dm = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); dm.onBeforeCompile = s => toca(s, false); dm.customProgramCacheKey = () => 'genteprof'; im.customDepthMaterial = dm; im.onBeforeShadow = (r, o, c, cs) => { const k = mot.csm.lights.findIndex(z => z.shadow.camera === cs); im.count = k <= l ? caja.n : 0; }; im.onAfterShadow = () => { im.count = caja.nv; }; mot.esc.add(im); const caja = { im, a: at[0], b: at[1], n: 0, c: 0, nv: 0, cola: new Float32Array(MAX * 24) }; return caja;
    }));
  });
  const clips = j.clips, M = new T.Matrix4(), q = new T.Quaternion(), q2 = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(), UP = new T.Vector3(0, 1, 0), e = new T.Vector3();
  // Lo que se recuerda de cada persona entre un cuadro y el otro.
  const E = Array.from({ length: 960 }, () => ({ c: -9, quien: -1, f: 0, l: 0, y: 0, ad: false, rot: 0, clip: 1, fase: 0, clipA: 1, faseA: 0, peso: 0, tr: null })); let cuadro = 0;
  /** Camino por adentro del colectivo, en metros desde el centro: adelante y al costado. */
  const camino = (s, f, l, sentado) => { const p = [[s.f, s.l]]; if (s.l > 1.3 && l < 1.3) p.push([4.45, .85]); if (sentado) { p.push([Math.min(p.at(-1)[0], 4), .05], [f, .05]); } p.push([f, l]); let L = 0; const t = [0]; for (let i = 1; i < p.length; i++) t.push(L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { p, t, L, d: 0 }; };
  return { estado: E, olvidar() { for (const s of E) s.c = -9; }, poner(inst, n, h, dt) {
    for (const t of tipos) for (const l of t) l.n = l.c = 0; const c = mot.cam.position, ca = Math.cos(h[34]), sa = Math.sin(h[34]), anda = dt > 0; if (anda) cuadro++;
    for (let i = 0; i < n; i++) {
      const o = i * 10, id = inst[o + 6] / 16 | 0, quien = inst[o + 6] % 16, s = E[id] ?? E[959], dx = inst[o] - h[31], dy = inst[o + 1] - h[32], F = dx * ca + dy * sa, L = -dx * sa + dy * ca, Y = inst[o + 2], ad = Y > .6 && Math.abs(F) < 6 && Math.abs(L) < 1.5; let clip = inst[o + 4] | 0, fase = Math.max(0, inst[o + 5]) * 20, x = inst[o], z = inst[o + 1], y = Y, rot = inst[o + 3];
      const nuevo = s.c < cuadro - 1 || s.quien !== quien; if (nuevo) Object.assign(s, { rot: ad ? rot - h[34] : rot, clip, peso: 0, tr: null, quien });
      else if (anda) {
        // Cuando la lógica lo cambia de lugar de golpe (sube, se sienta, baja), camina hasta ahí.
        if ((ad || s.ad) && !s.tr && Math.hypot(F - s.f, L - s.l) > .45 + dt * 4 && Math.hypot(s.f, s.l) < 9) s.tr = camino(s, F, L, clip === SENTADO); if (!ad && s.ad && !s.tr) s.rot += h[34]; if (ad && !s.ad && !s.tr) s.rot -= h[34];
      }
      if (s.tr) {
        const t = s.tr; if (anda) t.d += dt * Math.min(3.2, 1.9 + t.L * .12); t.p[t.p.length - 1] = [F, L]; if (t.d >= t.L) { s.tr = null; s.rot = giro(s.rot - (ad ? h[34] : 0)); }
        else { let k = 1; while (k < t.t.length - 1 && t.t[k] < t.d) k++; const a = t.p[k - 1], b = t.p[k], u = (t.d - t.t[k - 1]) / Math.max(t.t[k] - t.t[k - 1], .01), f = a[0] + (b[0] - a[0]) * u, l = a[1] + (b[1] - a[1]) * u, piso = .82 + h[35]; x = h[31] + f * ca - l * sa; z = h[32] + f * sa + l * ca; y = piso + (.14 - piso) * suave(Math.max(0, Math.min(1, (l - .95) / .6))); clip = CAMINA; fase = t.d / 1.3 * 20; rot = h[34] + Math.atan2(b[1] - a[1], b[0] - a[0]); s.f = f; s.l = l; s.rot += giro(rot - s.rot) * Math.min(1, dt * 10); rot = s.rot; }
      }
      if (!s.tr) { s.f = F; s.l = L; if (ad) { s.rot += giro(rot - h[34] - s.rot) * Math.min(1, dt * 8); rot = s.rot + h[34]; } else { s.rot += giro(rot - s.rot) * Math.min(1, dt * 8); rot = s.rot; } }
      // Los gestos que no se repiten, como el susto, arrancan cuando empieza la pose.
      if (clip !== s.clip || nuevo) s.dura = 0; else if (anda) s.dura += dt; if (clips[clip]?.ciclo === false) fase = s.dura * 20;
      // De una pose a la otra en un cuarto de segundo.
      if (clip !== s.clip) { if (s.peso < .5) { s.clipA = s.clip; s.faseA = s.fase; } s.clip = clip; s.peso = 1; } if (anda) { s.peso = Math.max(0, s.peso - dt / .28); s.faseA += dt * 20; } s.fase = fase; s.ad = s.tr ? s.l < 1.3 : ad; s.x = x; s.z = z; s.y = y; if (anda) s.c = cuadro; else if (nuevo) s.c = cuadro;
      const t = tipos[quien % tipos.length], d = Math.hypot(x - c.x, z - c.z), l = t[d > 26 ? 1 : 0]; if (l.n + l.c >= MAX) continue; const cl = clips[clip] ?? clips[1], cA = clips[s.clipA] ?? clips[1], lx = inst[o + 8], ly = inst[o + 9]; q.setFromAxisAngle(UP, -rot);
      // Se inclina hacia adelante o al costado del colectivo cuando frena o dobla.
      if (lx || ly) { const wx = ca * lx - sa * ly, wz = sa * lx + ca * ly, a = Math.hypot(wx, wz); if (a > .001) q.premultiply(q2.setFromAxisAngle(e.set(wz / a, 0, -wx / a), Math.min(a, .45))); }
      if (d < 60 && y < .5 && mot.mira.ve(x, y, z, .6)) mot.manchas.poner(x, y, z, -rot, .20, .20, .24, clip === SENTADO ? .3 : .62);
      M.compose(P.set(x, y, z), q, S.setScalar(inst[o + 7])); 
      // Los que no están a la vista se guardan para el final de la lista: los usan solo el espejo y las sombras.
      const ve = mot.mira.ve(x, y + .9, z, 1.3) || mot.mira.ve(x, -y - .9, z, 1.3); if (!ve) { const k = l.c++ * 24, C = l.cola; M.toArray(C, k); C[k + 16] = cl.inicio; C[k + 17] = cl.ciclo === false ? -cl.cuadros : cl.cuadros; C[k + 18] = fase; C[k + 20] = cA.inicio; C[k + 21] = cA.ciclo === false ? -cA.cuadros : cA.cuadros; C[k + 22] = s.faseA; C[k + 23] = suave(s.peso); continue; }
      l.im.setMatrixAt(l.n, M); l.a.setXYZW(l.n, cl.inicio, cl.ciclo === false ? -cl.cuadros : cl.cuadros, fase, 0); l.b.setXYZW(l.n, cA.inicio, cA.ciclo === false ? -cA.cuadros : cA.cuadros, s.faseA, suave(s.peso)); l.n++;
    }
    for (const t of tipos) for (const l of t) { l.nv = l.n; for (let k = 0; k < l.c; k++, l.n++) { const C = l.cola, o = k * 24; l.im.instanceMatrix.array.set(C.subarray(o, o + 16), l.n * 16); l.a.array.set(C.subarray(o + 16, o + 20), l.n * 4); l.b.array.set(C.subarray(o + 20, o + 24), l.n * 4); } subir(l.im.instanceMatrix, l.n); subir(l.a, l.n); subir(l.b, l.n); } this.contar(false);
  }, contar(todos) { for (const t of tipos) for (const l of t) { l.im.count = todos ? l.n : l.nv; l.im.visible = l.n > 0; } } };
}
