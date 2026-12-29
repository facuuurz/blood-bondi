// Dibuja a la gente con instancias. La animación viene horneada: cada cuadro de cada vértice está en una textura.
import { expandirLod } from './expandir.js';
const GLSL = `
uniform highp isampler2D posT, norT; uniform int uV; uniform vec3 uMin, uMax; attribute vec4 anim;
ivec4 leer(highp isampler2D t,int f){ int i=f*uV+gl_VertexID; return texelFetch(t,ivec2(i%2048,i/2048),0); }
vec3 posDe(int f){ return uMin+(vec3(leer(posT,f).xyz)+32768.)/65535.*(uMax-uMin); }
vec3 norDe(int f){ vec2 e=vec2(leer(norT,f).xy)/127.; vec3 n=vec3(e,1.-abs(e.x)-abs(e.y)); if(n.z<0.) n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.); return normalize(n); }
int cuadroDe(float t){ return int(anim.x)+(anim.w>.5?int(mod(t,anim.y)):min(int(t),int(anim.y)-1)); }
`;
export function armarGente(mot, T) {
  const j = mot.gj, W = 2048, MAX = 90, tipos = [];
  const tex = (a, n, fmt, tipo, inf) => { const h = Math.ceil(n / W), k = fmt === T.RGBAIntegerFormat ? 4 : 2, d = new a.constructor(W * h * k); d.set(a); const t = new T.DataTexture(d, W, h, fmt, tipo); t.internalFormat = inf; t.needsUpdate = true; return t; };
  j.personas.forEach((p, pi) => {
    const niveles = [0, 1].map(l => {
      const m = expandirLod(j, mot.gbin, pi, l, 4), n = m.vertices * m.cuadros;
      const u = { posT: { value: tex(m.pos, n, T.RGBAIntegerFormat, T.ShortType, 'RGBA16I') }, norT: { value: tex(m.nor, n, T.RGIntegerFormat, T.ByteType, 'RG8I') }, uV: { value: m.vertices }, uMin: { value: new T.Vector3(...j.caja.min) }, uMax: { value: new T.Vector3(...j.caja.max) } };
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(m.vertices * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(m.vertices * 3).fill(.5), 3)); g.setAttribute('uv', new T.BufferAttribute(m.uv, 2, true)); g.setIndex(new T.BufferAttribute(m.indices, 1));
      const anim = new T.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); anim.setUsage(T.DynamicDrawUsage); g.setAttribute('anim', anim); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e5);
      const toca = (s, normal) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + GLSL);
        const pos = 'float t_=anim.z; int a_=cuadroDe(t_), b_=cuadroDe(t_+1.); float k_=fract(t_);'; if (normal) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', pos + ' vec3 objectNormal=normalize(mix(norDe(a_),norDe(b_),k_));').replace('#include <begin_vertex>', 'vec3 transformed=mix(posDe(a_),posDe(b_),k_);'); else s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', pos + ' vec3 transformed=mix(posDe(a_),posDe(b_),k_);'); };
      const mt = new T.MeshStandardMaterial({ map: mot.gtex[pi], roughness: .85, alphaTest: .5, side: T.DoubleSide }); mot.vestir(mt, { extra: s => toca(s, true), claves: 'gente' });
      const im = new T.InstancedMesh(g, mt, MAX); im.frustumCulled = false; im.castShadow = im.receiveShadow = true; const dm = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); dm.onBeforeCompile = s => toca(s, false); dm.customProgramCacheKey = () => 'genteprof'; im.customDepthMaterial = dm; mot.esc.add(im); return { im, anim, n: 0 };
    }); tipos.push(niveles);
  });
  const clips = j.clips, M = new T.Matrix4(), q = new T.Quaternion(), q2 = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(), UP = new T.Vector3(0, 1, 0), e = new T.Vector3();
  return { poner(inst, n, h) {
    for (const t of tipos) for (const l of t) l.n = 0; const c = mot.cam.position;
    for (let i = 0; i < n; i++) { const o = i * 10, t = tipos[inst[o + 6] % tipos.length]; const d = Math.hypot(inst[o] - c.x, inst[o + 1] - c.z), l = t[d > 26 ? 1 : 0]; if (l.n >= MAX) continue;
      const cl = clips[inst[o + 4]] ?? clips[1], lx = inst[o + 8], ly = inst[o + 9]; q.setFromAxisAngle(UP, -inst[o + 3]);
      // Se inclina hacia adelante o al costado del colectivo cuando frena o dobla.
      if (lx || ly) { const ca = Math.cos(h[34]), sa = Math.sin(h[34]), wx = ca * lx - sa * ly, wz = sa * lx + ca * ly, a = Math.hypot(wx, wz); if (a > .001) q.premultiply(q2.setFromAxisAngle(e.set(wz / a, 0, -wx / a), Math.min(a, .45))); }
      M.compose(P.set(inst[o], inst[o + 2], inst[o + 1]), q, S.setScalar(inst[o + 7])); l.im.setMatrixAt(l.n, M); l.anim.setXYZW(l.n, cl.inicio, cl.cuadros, Math.max(0, inst[o + 5]) * 20, cl.cicla === false ? 0 : 1); l.n++; }
    for (const t of tipos) for (const l of t) { l.im.count = l.n; l.im.instanceMatrix.needsUpdate = true; l.anim.needsUpdate = true; }
  } };
}
