// Clima y adornos de luz: lluvia, salpicaduras, halos de los faroles, haz de los faros y marcas de frenada.
import * as T from './three.js';

const PROY = 'gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);';
const caja = (b, n) => { b.boundingSphere = new T.Sphere(new T.Vector3(), 1e6); return n; };
const malla = (g, mt, orden = 8) => { const m = new T.Mesh(g, mt); m.frustumCulled = false; m.renderOrder = orden; m.visible = false; return m; };

/** Cuadraditos sueltos: cada uno lleva tres números al azar y su esquina. El sombreador los ubica. */
function cuadritos(n) {
  const s = new Float32Array(n * 12), e = new Float32Array(n * 12), ix = new Uint32Array(n * 6), E = [-1, 0, 1, 0, 1, 1, -1, 1];
  for (let i = 0; i < n; i++) { const a = Math.random(), b = Math.random(), c = Math.random(); for (let k = 0; k < 4; k++) { s.set([a, b, c], i * 12 + k * 3); e.set([E[k * 2], E[k * 2 + 1], i / n], i * 12 + k * 3); } ix.set([0, 1, 2, 0, 2, 3].map(k => k + i * 4), i * 6); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(s, 3)); g.setAttribute('esq', new T.BufferAttribute(e, 3)); g.setIndex(new T.BufferAttribute(ix, 1)); caja(g); return g;
}

/** Cuánto de LED tiene una cuadra: la misma cuenta que `esLed` en motor.js. */
const esLed = (x, z) => { const v = Math.sin(x * .0071 + 1.7 * Math.sin(z * .0046)) + .45 * Math.sin(z * .0093 + x * .0021) + .18, t = Math.max(0, Math.min(1, (v + .25) / .5)); return t * t * (3 - 2 * t); };

export class Clima {
  constructor(mot) {
    this.mot = mot; const u = this.u = { uT: mot.u.uT, uCuanta: { value: 1 }, uOjo: { value: new T.Vector3() }, uBus: mot.u.uBus, uLuzG: { value: new T.Color(.7, .75, .8) }, uViento: { value: new T.Vector2(1.6, .5) }, uTecho: mot.u.uTecho, uTechoR: mot.u.uTechoR, uLuz: mot.u.uLuz, uLuzR: mot.u.uLuzR, uNoche: mot.u.uNoche, uFarol: mot.u.uFarol, uAlt: mot.u.uAlt };
    const TAPA = `uniform sampler2D uTecho,uLuz,uAlt; uniform vec4 uTechoR,uLuzR; uniform float uNoche; uniform vec3 uFarol; varying vec3 luz;
      bool tapado(vec3 p){ vec2 q=(p.xz-uTechoR.xy)/uTechoR.zw, b=abs(q-.5); if(p.y<2.6&&max(b.x,b.y)<.5&&texture2D(uTecho,q).r>.5) return true; vec2 r=(p.xz-uLuzR.xy)/uLuzR.zw; return r.x>0.&&r.y>0.&&r.x<1.&&r.y<1.&&texture2D(uAlt,r).r*120.>p.y+1.; }
      float farol(vec2 p){ vec2 r=(p-uLuzR.xy)/uLuzR.zw; return r.x>0.&&r.y>0.&&r.x<1.&&r.y<1.?texture2D(uLuz,r).b:.3; }`;
    const base = { uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide };
    // Lluvia: una caja de gotas que acompaña a la cámara. Adentro del colectivo no llueve.
    this.gotas = malla(cuadritos(9000), new T.ShaderMaterial({ ...base, vertexShader: `
      attribute vec3 esq; uniform float uT,uCuanta; uniform vec3 uOjo; uniform vec4 uBus; uniform vec2 uViento; varying float a; varying vec2 q; ${TAPA}
      void main(){ vec3 B=vec3(44.,18.,44.); float v=15.+position.x*5.; vec3 vel=vec3(uViento.x,-v,uViento.y);
        vec3 p=mod(position*B+vel*uT-uOjo,B)-B*.5+uOjo; vec3 d=normalize(vel), lado=normalize(cross(d,p-uOjo)); float l=length(p-uOjo);
        vec2 b=p.xz-uBus.xy; vec2 f=vec2(dot(b,uBus.zw),b.y*uBus.z-b.x*uBus.w); bool dentro=abs(f.x)<5.7&&abs(f.y)<1.4&&p.y<3.3;
        a=(esq.z<uCuanta&&!dentro&&p.y>0.&&!tapado(p))?smoothstep(.6,2.5,l)*smoothstep(22.,9.,l):0.;
        // La lluvia se ve sobre todo donde le da una luz: los faros del colectivo y los de la calle.
        float fo=f.x>5.8?smoothstep(1.,.35,abs(f.y)/(1.2+(f.x-5.8)*.28))*exp(-(f.x-5.8)*.10)*smoothstep(3.6,1.4,p.y):0.; luz=uNoche*(vec3(1.,.93,.78)*fo*2.2+uFarol*farol(p.xz)*.55*smoothstep(0.,7.,p.y)); q=esq.xy; p+=d*esq.y*(.42+position.z*.3)+lado*esq.x*(.0035+l*.0006); ${PROY} if(a<=0.) gl_Position=vec4(2.,2.,2.,1.); }`,
      fragmentShader: 'uniform vec3 uLuzG; varying float a; varying vec2 q; varying vec3 luz; void main(){ gl_FragColor=vec4(uLuzG+luz,a*(1.-abs(q.x))*sin(q.y*3.14)*min(.34+dot(luz,vec3(.4)),.85)); }' }), 9);
    // Salpicaduras en el piso.
    this.salpica = malla(cuadritos(1400), new T.ShaderMaterial({ ...base, vertexShader: `
      attribute vec3 esq; uniform float uT,uCuanta; uniform vec3 uOjo; uniform vec4 uBus; varying float a,t; varying vec2 q; ${TAPA}
      void main(){ float s=uT*2.6+position.x*9.; t=fract(s); float k=floor(s); vec2 r=fract(sin(vec2(k*12.99+position.x*78.2,k*39.3+position.y*41.7))*43758.5)*40.;
        vec2 c=mod(r-uOjo.xz,40.)-20.+uOjo.xz; vec3 p=vec3(c.x,.03,c.y); float l=length(p-uOjo); vec3 lado=normalize(vec3(-(p.z-uOjo.z),0.,p.x-uOjo.x));
        vec2 b=c-uBus.xy; vec2 f=vec2(dot(b,uBus.zw),b.y*uBus.z-b.x*uBus.w); luz=uNoche*uFarol*farol(c)*.35; a=(esq.z<uCuanta&&!(abs(f.x)<5.6&&abs(f.y)<1.3)&&!tapado(p))?smoothstep(20.,8.,l):0.; q=esq.xy; p+=lado*esq.x*(.03+t*.07)+vec3(0.,esq.y*(.05+.07*sin(t*3.14)),0.); ${PROY} }`,
      fragmentShader: 'uniform vec3 uLuzG; varying float a,t; varying vec2 q; varying vec3 luz; void main(){ float c=smoothstep(.16,.0,abs(q.y-(.15+q.x*q.x*.8)))*smoothstep(.18,.55,abs(q.x)); gl_FragColor=vec4(uLuzG+luz,a*c*(1.-t)*.5); }' }), 8);
    // Haz de los faros: dos conos que se ven cuando hay aire cargado.
    const cono = new T.BufferGeometry(), v = [], n = [], k = 20; for (const z of [-.86, .86]) for (let i = 0; i < k; i++) { const p = j => { const a = j / k * Math.PI * 2; return [[5.5, .98, z], [20, .98 + Math.sin(a) * 2.1 - .7, z * 1.6 + Math.cos(a) * 3.1], [0, Math.sin(a), Math.cos(a)]]; }, A = p(i), B = p(i + 1); v.push(...A[0], ...A[1], ...B[1]); n.push(...A[2], ...A[2], ...B[2]); }
    cono.setAttribute('position', new T.Float32BufferAttribute(v, 3)); cono.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); caja(cono);
    this.haz = malla(cono, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { k: { value: 0 } },
      vertexShader: 'varying float x,f; void main(){ x=(position.x-5.5)/14.5; vec4 p=modelViewMatrix*vec4(position,1.); f=abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz))); gl_Position=projectionMatrix*p; }',
      fragmentShader: 'uniform float k; varying float x,f; void main(){ gl_FragColor=vec4(vec3(1.,.93,.78)*k*pow(1.-x,2.2)*f*f,1.); }' }), 7);
    mot.esc.add(this.gotas, this.salpica); mot.bus.add(this.haz);
    // Marcas de frenada: un anillo de tramos que se van pisando.
    const H = this.H = { max: 700, i: 0, pos: new Float32Array(700 * 12), alfa: new Float32Array(700 * 4), antes: [null, null] }, g = new T.BufferGeometry(), ix = new Uint32Array(H.max * 6); for (let i = 0; i < H.max; i++) ix.set([0, 1, 2, 2, 1, 3].map(q => q + i * 4), i * 6);
    g.setAttribute('position', new T.BufferAttribute(H.pos, 3)); g.setAttribute('alfa', new T.BufferAttribute(H.alfa, 1)); g.setIndex(new T.BufferAttribute(ix, 1)); caja(g);
    this.huellas = malla(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -30, vertexShader: 'attribute float alfa; varying float a; void main(){ a=alfa; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float a; void main(){ gl_FragColor=vec4(.012,.012,.014,a); }' }), 1);
    mot.esc.add(this.huellas);
  }

  /** Una bandada de palomas que cada tanto cruza la calle por adelante del colectivo. */
  palomas(h, t) {
    if (!this.aves) {
      const n = 26, p = [], a = [], f = (x, y, z, ala) => { p.push(x, y, z); a.push(ala); }, az = []; for (let i = 0; i < n; i++) { const r = [Math.random(), Math.random(), Math.random()]; const v = [[.17, 0, 0, 0], [-.10, 0, .045, 0], [-.10, 0, -.045, 0], [.07, 0, .03, 0], [-.07, 0, .03, 0], [-.05, 0, .33, 1], [.07, 0, -.03, 0], [-.05, 0, -.33, 1], [-.07, 0, -.03, 0], [-.10, 0, 0, 0], [-.21, 0, .05, 0], [-.21, 0, -.05, 0]]; for (const q of v) { f(...q); az.push(...r); } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('ala', new T.Float32BufferAttribute(a, 1)); g.setAttribute('az', new T.Float32BufferAttribute(az, 3)); caja(g);
      this.aves = malla(g, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { uT: this.mot.u.uT, ini: { value: new T.Vector3() }, dir: { value: new T.Vector2(1, 0) }, t: { value: 0 }, c: { value: new T.Color() } },
        vertexShader: 'attribute float ala; attribute vec3 az; uniform float uT,t; uniform vec3 ini; uniform vec2 dir; varying float s; void main(){ float ba=sin(uT*(15.+az.x*5.)+az.y*40.)*(.55+.45*sin(uT*.9+az.z*20.)); vec3 q=position*1.9; q.y+=ala*ba*.34; q.z*=1.-ala*abs(ba)*.25; vec3 d=vec3(dir.x,0.,dir.y), l=vec3(-dir.y,0.,dir.x); vec3 o=ini+d*(t*9.5+(az.x-.5)*9.+sin(uT*.7+az.y*6.)*.8)+l*((az.y-.5)*8.+sin(uT*.5+az.x*9.))+vec3(0.,(az.z-.5)*3.5+sin(uT*.8+az.x*7.)*.5+t*t*.02,0.); s=.75+az.z*.4+ala*.15; gl_Position=projectionMatrix*viewMatrix*vec4(o+d*q.x+l*q.z+vec3(0.,q.y,0.),1.); }',
        fragmentShader: 'uniform vec3 c; varying float s; void main(){ gl_FragColor=vec4(c*s,1.); }' }), 0); this.mot.esc.add(this.aves); this.vuelo = -4;
    }
    const d = t - (this.aT ?? t); this.aT = t; this.vuelo += Math.max(0, d); const u = this.aves.material.uniforms; if (this.vuelo > 15) { const a = h[34], l = Math.random() < .5 ? 1 : -1, g = a + l * (1.2 + Math.random() * .6); this.vuelo = -4 - Math.random() * 14; u.dir.value.set(Math.cos(g), Math.sin(g)); u.ini.value.set(h[31] + Math.cos(a) * 34 - Math.cos(g) * 48, 5.5 + Math.random() * 4, h[32] + Math.sin(a) * 34 - Math.sin(g) * 48); }
    this.aves.visible = this.vuelo > 0 && this.a?.noche < .9 && !this.a.lluvia; u.t.value = this.vuelo; u.c.value.setScalar(this.a?.noche > .2 ? .07 : .16);
  }
  /** Halos de los faroles del mapa: un punto de luz suave en cada lámpara. */
  faroles(f) {
    if (this.halos) { this.mot.mapa.remove(this.halos); this.halos.geometry.dispose(); }
    const n = f.length / 4, p = new Float32Array(n * 3), t = new Float32Array(n), led = new Float32Array(n); for (let i = 0; i < n; i++) { const c = f[i * 4 + 3] === 2, a = f[i * 4 + 2], l = c ? 0 : 2.75; p.set([f[i * 4] + Math.cos(a) * l, c ? 4.4 : 9.0, f[i * 4 + 1] + Math.sin(a) * l], i * 3); t[i] = c ? .8 : 1; led[i] = esLed(p[i * 3], p[i * 3 + 2]); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('tam', new T.BufferAttribute(t, 1)); g.setAttribute('led', new T.BufferAttribute(led, 1)); caja(g);
    this.matHalo ??= new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { k: { value: 0 }, r: { value: 1 }, alto: { value: 720 } },
      vertexShader: 'attribute float tam,led; uniform float r,alto; varying float l,b; void main(){ b=led; vec4 p=modelViewMatrix*vec4(position,1.); l=length(p.xyz); gl_Position=projectionMatrix*p; gl_PointSize=clamp(tam*r*projectionMatrix[1][1]*alto*.5/max(-p.z,.1),1.,alto*.35); }',
      fragmentShader: 'uniform float k; varying float l,b; void main(){ vec2 q=gl_PointCoord*2.-1.; float d=dot(q,q); if(d>1.) discard; gl_FragColor=vec4(mix(vec3(1.,.50,.18),vec3(.80,.87,.95),b)*k*(pow(1.-d,3.)*.30+exp(-d*30.)*.9)*smoothstep(420.,160.,l),1.); }' });
    this.halos = new T.Points(g, this.matHalo); this.halos.frustumCulled = false; this.halos.renderOrder = 7; this.mot.mapa.add(this.halos);
  }

  /** `a` es el ambiente que arma Motor.luces. */
  poner(a, cuanta = 1) {
    this.a = a; const ll = a.lluvia > 0; this.gotas.visible = this.salpica.visible = ll; this.cuanta = cuanta; this.u.uCuanta.value = cuanta; this.u.uLuzG.value.set(...a.gota);
    this.haz.visible = a.noche > .2; this.haz.material.uniforms.k.value = a.noche * (.018 + a.cargado * .16);
    if (this.matHalo) { this.matHalo.uniforms.k.value = a.noche * (.38 + a.cargado * .6); this.matHalo.uniforms.r.value = 2.0 + a.cargado * 2.6; } if (this.halos) this.halos.visible = a.noche > .2;
  }
  borrarHuellas() { this.H.alfa.fill(0); this.H.antes = [null, null]; this.huellas.visible = false; const g = this.huellas.geometry; g.attributes.alfa.needsUpdate = true; }

  cuadro(h, alto) {
    // Ni llovizna pareja ni diluvio eterno: la fuerza va y viene.
    const t = this.mot.reloj, U = this.mot.u.uLluvia.value; this.fuerza = .55 + .45 * Math.sin(t * .071 + 1.2) * Math.cos(t * .043); this.u.uCuanta.value = (this.cuanta ?? 1) * U * (.3 + .7 * this.fuerza); this.gotas.visible = this.salpica.visible = U > .02; this.u.uViento.value.set(1.2 + 1.6 * this.fuerza, .4 + .5 * Math.sin(t * .11));
    this.palomas(h, this.mot.reloj); this.u.uOjo.value.copy(this.mot.cam.position); if (this.matHalo) this.matHalo.uniforms.alto.value = alto;
    const H = this.H, c = Math.cos(h[34]), s = Math.sin(h[34]); if (h[111] > 0 && this.a) {
      [-1, 1].forEach((m, j) => { const x = h[31] - c * 3.2 - s * m, z = h[32] - s * 3.2 + c * m, A = H.antes[j]; if (A && Math.hypot(x - A[0], z - A[1]) < .25) return; if (A && Math.hypot(x - A[0], z - A[1]) < 2.5) { const i = H.i++ % H.max, w = .14, a = this.a.lluvia ? .22 : .5; H.pos.set([A[0] + A[3] * w, .021, A[1] - A[2] * w, A[0] - A[3] * w, .021, A[1] + A[2] * w, x + s * w, .021, z - c * w, x - s * w, .021, z + c * w], i * 12); H.alfa.fill(a, i * 4, i * 4 + 4); const g = this.huellas.geometry; g.attributes.position.needsUpdate = g.attributes.alfa.needsUpdate = true; this.huellas.visible = true; } H.antes[j] = [x, z, c, s]; });
    } else H.antes[0] = H.antes[1] = null;
  }
}
