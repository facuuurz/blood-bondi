// Haces de luz: cuando el sol asoma entre los edificios, el aire se ilumina en la dirección en que entra.
// Se hace a un cuarto de tamaño: primero qué pedazo de cielo cerca del sol se ve, después un borrón desde el sol hacia afuera.
import * as T from './three.js';
const VS = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
export class Haces {
  constructor(mot, w, h) {
    this.mot = mot; this.enabled = true; this.needsSwap = false; this.clear = false; this.renderToScreen = false; const rt = () => new T.WebGLRenderTarget(Math.max(2, w >> 2), Math.max(2, h >> 2), { type: T.HalfFloatType, depthBuffer: false }); this.a = rt(); this.b = rt();
    const U = this.U = { t: { value: null }, sol: { value: new T.Vector3() }, c: { value: new T.Color() }, as: { value: 1 } }, mk = (fs, x = {}) => new T.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false, ...x });
    this.m1 = mk('uniform sampler2D t; uniform vec3 sol; uniform float as; varying vec2 u; void main(){ float d=texture2D(t,u).r; vec2 e=(u-sol.xy)*vec2(as,1.); float r=length(e); gl_FragColor=vec4(vec3(step(.99999,d)*(exp(-r*r*9.)+.25*exp(-r*2.2))),1.); }');
    this.m2 = mk('uniform sampler2D t; uniform vec3 sol; varying vec2 u; void main(){ vec2 p=(u-sol.xy)*(.82/28.), q=u-p*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5); float s=0.,k=1.; for(int i=0;i<28;i++){ s+=texture2D(t,q).r*k; q-=p; k*=.955; } gl_FragColor=vec4(vec3(s/16.),1.); }');
    this.m3 = mk('uniform sampler2D t; uniform vec3 c; varying vec2 u; void main(){ gl_FragColor=vec4(c*texture2D(t,u).r,1.); }', { transparent: true, blending: T.AdditiveBlending });
    this.q = new T.Mesh(new T.PlaneGeometry(2, 2), this.m1); this.q.frustumCulled = false; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.v = new T.Vector3();
  }
  setSize(w, h) { for (const r of [this.a, this.b]) r.setSize(Math.max(2, w >> 2), Math.max(2, h >> 2)); }
  dispose() { this.a.dispose(); this.b.dispose(); }
  render(r, _, lee) {
    const M = this.mot, u = M.u, f = M.haces ?? 0; if (!(f > 0) || !M.prof || !M.q.haces) return; const c = M.cam, s = this.v.copy(u.uSol.value).multiplyScalar(500).add(c.position).project(c), mira = c.getWorldDirection(this.d ??= new T.Vector3()).dot(u.uSol.value); if (mira < .15 || Math.abs(s.x) > 1.9 || Math.abs(s.y) > 1.9) return;
    const U = this.U, au = r.autoClear, paso = (m, t, donde) => { U.t.value = t; this.q.material = m; r.setRenderTarget(donde); r.render(this.q, this.cam); }; r.autoClear = false; U.sol.value.set(s.x * .5 + .5, s.y * .5 + .5, 0); U.as.value = c.aspect; U.c.value.copy(u.uSolC.value).multiplyScalar(f * Math.min(1, (mira - .15) * 2.5));
    paso(this.m1, M.prof, this.a); paso(this.m2, this.a.texture, this.b); paso(this.m3, this.b.texture, lee); r.autoClear = au;
  }
}
