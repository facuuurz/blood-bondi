// Lo que hace la lluvia alrededor: dónde no llueve, el goteo de los toldos, el agua contra el cordón y el rocío de las ruedas.
import * as T from './three.js';
import { subir } from './fusion.js';
const LADO = 240, N = 512, PROY = 'gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);';
const suelto = (g, mt, orden) => { const m = new T.Mesh(g, mt); m.frustumCulled = false; m.renderOrder = orden; m.visible = false; return m; };
const cuadros = n => { const s = new Float32Array(n * 12), e = new Float32Array(n * 8), ix = new Uint32Array(n * 6); for (let i = 0; i < n; i++) { for (let k = 0; k < 4; k++) e.set([[-1, 0], [1, 0], [1, 1], [-1, 1]][k], i * 8 + k * 2); ix.set([0, 1, 2, 0, 2, 3].map(k => k + i * 4), i * 6); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(s, 3)); g.setAttribute('esq', new T.BufferAttribute(e, 2)); g.setAttribute('caida', new T.BufferAttribute(new Float32Array(n * 8), 2)); g.setIndex(new T.BufferAttribute(ix, 1)); return g; };

export class Lluvia {
  constructor(mot) {
    this.mot = mot; const u = mot.u, baja = mot.nivel === 'baja'; this.en = null;
    // Mapa de lo que está a cubierto, alrededor del colectivo.
    const c = this.c = document.createElement('canvas'); c.width = c.height = N; this.x = c.getContext('2d', { willReadFrequently: true }); this.x.fillRect(0, 0, N, N); const t = this.t = new T.CanvasTexture(c); t.flipY = false; t.generateMipmaps = false; t.minFilter = T.LinearFilter; u.uTecho.value = t;
    // Goteo del borde de cada toldo.
    this.nG = baja ? 260 : 900; this.gotea = suelto(cuadros(this.nG), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uT: u.uT, uLluvia: u.uLluvia, c: { value: new T.Color() } },
      vertexShader: `attribute vec2 esq,caida; uniform float uT,uLluvia; varying float a; varying vec2 q; void main(){ float f=fract(uT*(.9+caida.x*.7)+caida.x*17.), y=position.y*(1.-f*f); q=esq; vec3 p=vec3(position.x,max(y,.02),position.z), v=normalize(vec3(p.z-cameraPosition.z,0.,cameraPosition.x-p.x)); float l=length(p-cameraPosition); p+=v*esq.x*(.0045+l*.0004)+vec3(0.,esq.y*(.03+.16*f),0.); a=uLluvia*caida.y*smoothstep(45.,20.,l); ${PROY} }`,
      fragmentShader: 'uniform vec3 c; varying float a; varying vec2 q; void main(){ gl_FragColor=vec4(c,a*(1.-abs(q.x))*.7); }' }), 9);
    // Rocío: nubes bajas atrás de las ruedas de los otros autos.
    const K = 5, M = this.nR = 60, g = new T.InstancedBufferGeometry(), s = [], e = [], ix = []; for (let i = 0; i < K * 2; i++) { for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { s.push((i % K) / K, i < K ? -1 : 1, i * .37 % 1); e.push(x, y); } ix.push(...[0, 1, 2, 0, 2, 3].map(k => k + i * 4)); }
    g.setAttribute('position', new T.Float32BufferAttribute(s, 3)); g.setAttribute('esq', new T.Float32BufferAttribute(e, 2)); g.setIndex(ix); g.setAttribute('lugar', this.l = new T.InstancedBufferAttribute(new Float32Array(M * 4), 4)); g.setAttribute('marcha', this.v = new T.InstancedBufferAttribute(new Float32Array(M * 2), 2)); this.l.setUsage(T.DynamicDrawUsage); this.v.setUsage(T.DynamicDrawUsage);
    this.rocio = suelto(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: u.uT, c: { value: new T.Color() } },
      vertexShader: `attribute vec2 esq,marcha; attribute vec4 lugar; uniform float uT; varying vec2 q; varying float a; void main(){ float f=fract(position.x+uT*1.7+position.z), r=.18+f*.75, k=clamp((marcha.x-4.)/9.,0.,1.); vec2 b=vec2(-marcha.y-f*(.8+k*2.6),position.y*.72+position.y*f*.25); float cs=cos(lugar.w),sn=sin(lugar.w); vec3 p=vec3(lugar.x+cs*b.x-sn*b.y,.12+f*(.35+k*.5),lugar.z+sn*b.x+cs*b.y); q=esq; mat3 V=transpose(mat3(viewMatrix)); p+=(V[0]*esq.x+V[1]*esq.y*.8)*r; a=k*(1.-f)*smoothstep(0.,.15,f)*.34*smoothstep(0.,.35,p.y); ${PROY} }`,
      fragmentShader: 'uniform vec3 c; varying vec2 q; varying float a; void main(){ float d=dot(q,q); if(d>1.) discard; gl_FragColor=vec4(c,a*pow(1.-d,1.5)); }' }), 8);
    mot.esc.add(this.gotea, this.rocio); this.n = 0;
  }
  empezar() { this.n = 0; }
  rueda(x, z, ang, v, atras) { if (this.n >= this.nR || v < 4) return; const i = this.n++; this.l.array.set([x, 0, z, ang], i * 4); this.v.array.set([v, atras], i * 2); }

  /** Agua contra el cordón: una cinta que corre hacia la boca de tormenta más cercana. Se arma una vez por mapa. */
  cuneta(cordones) {
    const M = this.mot; if (M.nivel === 'baja') return; const p = [], u = [], ix = []; for (const c of cordones) { let L = 0; for (let i = 0; i + 3 < c.length; i += 2) { const ax = c[i], az = c[i + 1], bx = c[i + 2], bz = c[i + 3], l = Math.hypot(bx - ax, bz - az); if (l < .01) continue; const ox = -(bz - az) / l * .55, oz = (bx - ax) / l * .55, n = p.length / 3; p.push(ax, .009, az, bx, .009, bz, bx + ox, .009, bz + oz, ax + ox, .009, az + oz); u.push(L, 0, L + l, 0, L + l, 1, L, 1); ix.push(n, n + 1, n + 2, n, n + 2, n + 3); L += l; } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(new T.BufferAttribute(new Uint32Array(ix), 1));
    this.mc ??= new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -50, uniforms: { uT: M.u.uT, uMojado: M.u.uMojado, uNoche: M.u.uNoche, uNiebla: M.u.uNiebla, uFarol: M.u.uFarol, uLuz: M.u.uLuz, uLuzR: M.u.uLuzR, tR: { value: M.tR } },
      vertexShader: 'varying vec2 u; varying vec3 w; void main(){ u=uv; w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
      fragmentShader: `uniform float uT,uMojado,uNoche; uniform vec3 uNiebla,uFarol; uniform sampler2D tR,uLuz; uniform vec4 uLuzR; varying vec2 u; varying vec3 w; void main(){ float P=46., x=mod(u.x,P)-P*.5, d=abs(x), s=x>0.?-1.:1.; float k=smoothstep(P*.5,2.,d);
        float an=texture2D(tR,vec2(u.x*.21,.3)).r*.25+.38+.35*k; float borde=smoothstep(an,an-.22,u.y);
        vec2 f=vec2(u.x-s*uT*.85,u.y*.55); float a=texture2D(tR,f*vec2(.55,1.9)).g, b=texture2D(tR,f*vec2(1.3,3.1)+.4).r, o=a*.6+b*.4; float l=length(w-cameraPosition); vec3 v=normalize(w-cameraPosition); float fr=.08+.92*pow(1.-max(-v.y,0.),4.); float brillo=smoothstep(.50,.72,o);
        float lz=texture2D(uLuz,(w.xz-uLuzR.xy)/uLuzR.zw).b; vec3 c=uNiebla*(.10+.75*fr+brillo*.34)+uFarol*uNoche*lz*(.03+brillo*.35); float al=borde*uMojado*(.30+.45*fr+brillo*.3);
        // En seco: mugre contra el cordón y, cada tanto, agua que quedó de un lavado.
        float seco=1.-uMojado; if(seco>.01){ vec4 m=texture2D(tR,w.xz/9.), m2=texture2D(tR,w.xz/2.3); float mu=smoothstep(.95,.05,u.y+(m2.r-.5)*.7)*(.30+.45*m.g); float q=texture2D(tR,vec2(u.x/71.,.77)).g*.65+m.b*.35, ch=smoothstep(.585,.60,q-.11*u.y-.03*m2.g)*smoothstep(.98,.9,u.y); float al2=mix(mu,.80+.2*fr,ch); vec3 c2=mix(vec3(.012,.011,.010),vec3(.008)+uNiebla*fr*.9,ch); c=mix(c,c2,seco); al=mix(al,al2,seco); }
        // Boca de tormenta: rejilla de hierro donde se junta el agua.
        if(d<.62&&u.y<.86){ float ba=step(.5,fract(x*9.)); float mar=step(.56,d)+step(.80,u.y)+step(u.y,.05); c=mix(vec3(.006),vec3(.035,.034,.033)+uNiebla*.05,max(ba,min(mar,1.))); al=1.; } else if(l>110.) al*=smoothstep(170.,110.,l); gl_FragColor=vec4(c,al); }` });
    this.mc.uniforms.tR.value = M.tR; this.cu = suelto(g, this.mc, 1); M.mapa.add(this.cu);
  }

  /** `grupos` son los frentes de local (los mismos de las vidrieras) y `refugios` las paradas con techo. */
  cubrir(px, pz, grupos, refugios) {
    const x = this.x, k = N / LADO, x0 = px - LADO / 2, z0 = pz - LADO / 2, B = []; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, N, N); x.fillStyle = '#fff';
    const caja = (X, Z, tx, tz, w, a, b, y) => { const nx = -tz, nz = tx; x.setTransform(tx * k, tz * k, nx * k, nz * k, (X - x0) * k, (Z - z0) * k); x.fillRect(-w / 2, a, w, b - a); if (Math.hypot(X - px, Z - pz) < 60) B.push([X + nx * b, Z + nz * b, tx, tz, w, y]); };
    for (const f of grupos) for (let i = 0; i < f.length; i += 6) { const q = (f[i + 5] / 100 | 0) % 10; if (!q) continue; if (Math.abs(f[i] - px) > LADO / 2 || Math.abs(f[i + 1] - pz) > LADO / 2) continue; const far = .95 + (q - 1) * .15; caja(f[i], f[i + 1], f[i + 3], -f[i + 2], f[i + 4] - .4, -.3, far, 2.45); }
    for (const r of refugios ?? []) if (Math.hypot(r[0] - px, r[1] - pz) < LADO / 2) caja(r[0], r[1], Math.cos(r[2]), Math.sin(r[2]), 4.2, -.85, .85, 2.5);
    this.t.needsUpdate = true; this.mot.u.uTechoR.value.set(x0, z0, LADO, LADO); this.en = [px, pz];
    const G = this.gotea.geometry, P = G.attributes.position, D = G.attributes.caida, tot = B.reduce((s, b) => s + b[4], 0) || 1; let n = 0; for (const b of B) { const m = Math.min(this.nG - n, Math.round(b[4] / tot * this.nG), Math.ceil(b[4] * 9)); for (let i = 0; i < m; i++, n++) { const a = Math.random(), u = (Math.floor((a - .5) * b[4] / .11) * .11), X = b[0] + b[2] * u, Z = b[1] + b[3] * u; for (let c = 0; c < 4; c++) { P.setXYZ(n * 4 + c, X, b[5] - .24, Z); D.setXY(n * 4 + c, a, .4 + .6 * Math.random()); } } } for (let i = n * 4; i < this.nG * 4; i++) D.setXY(i, 0, 0); G.setDrawRange(0, n * 6); P.needsUpdate = D.needsUpdate = true;
  }
  cuadro(px, pz, grupos, refugios, cambio) {
    const M = this.mot, ll = M.u.uLluvia.value > .02, moja = M.u.uMojado.value > .05; if (this.cu) this.cu.visible = moja; this.gotea.visible = ll; this.rocio.visible = moja && this.n > 0; if (!moja) return;
    if (!this.en || Math.hypot(px - this.en[0], pz - this.en[1]) > 35 || this.ca !== cambio) { this.ca = cambio; this.cubrir(px, pz, grupos(), refugios); }
    const c = M.clima.u.uLuzG.value; this.gotea.material.uniforms.c.value.copy(c).multiplyScalar(1.5); this.rocio.material.uniforms.c.value.copy(c); if (this.rocio.visible) { this.rocio.geometry.instanceCount = this.n; subir(this.l, this.n); subir(this.v, this.n); }
  }
}
