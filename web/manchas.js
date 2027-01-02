// Sombra de contacto: una mancha suave abajo de cada auto, persona y del colectivo. Sin esto parecen flotar.
// Todas salen en una sola orden de dibujo. Con lluvia se aflojan, porque el reflejo ya los apoya.
import * as T from './three.js';
import { subir } from './fusion.js';
const MAX = 420, TAM = [[2.15, .82], [2.2, .86], [2.0, .84], [2.25, .9], [2.25, .92], [2.6, .92], [1.0, .2], [5.7, 1.2]];
export class Manchas {
  constructor(mot) {
    this.mot = mot; const g = new T.InstancedBufferGeometry(), at = (w) => { const a = new T.InstancedBufferAttribute(new Float32Array(MAX * w), w); a.setUsage(T.DynamicDrawUsage); return a; };
    g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3)); g.setIndex([0, 2, 1, 0, 3, 2]); g.setAttribute('lugar', this.l = at(4)); g.setAttribute('forma', this.f = at(4));
    this.m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -60, uniforms: { k: { value: 1 } },
      vertexShader: 'attribute vec4 lugar,forma; varying vec2 q; varying vec2 t; varying float a; void main(){ t=forma.xy; a=forma.w; vec2 p=position.xz*(t+forma.z); q=p; float c=cos(lugar.w),s=sin(lugar.w); vec4 w=vec4(lugar.x+c*p.x-s*p.y,lugar.y,lugar.z+s*p.x+c*p.y,1.); gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: 'uniform float k; varying vec2 q; varying vec2 t; varying float a; void main(){ float r=min(t.x,t.y)*.7; vec2 d=abs(q)-t+r; float e=length(max(d,0.))+min(max(d.x,d.y),0.)-r; float b=.14+min(t.x,t.y)*.28; gl_FragColor=vec4(0.,0.,0.,smoothstep(b,-b*.9,e)*a*k); }' }));
    // De noche, el piso que alumbran los faros de adelante y el resto rojo de las luces de atrás.
    const gf = new T.InstancedBufferGeometry(); gf.setAttribute('position', g.attributes.position); gf.setIndex(g.index); gf.setAttribute('lugar', this.h = at(4)); gf.setAttribute('freno', this.r = at(1));
    this.faros = new T.Mesh(gf, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -60, uniforms: { k: { value: 1 } },
      vertexShader: 'attribute vec4 lugar; attribute float freno; varying vec2 q; varying float r,l; void main(){ r=freno; vec2 p=vec2(position.x*9.5+5.,position.z*4.2); q=p; float c=cos(lugar.w),s=sin(lugar.w); vec4 w=vec4(lugar.x+c*p.x-s*p.y,.02,lugar.z+s*p.x+c*p.y,1.); l=length(w.xyz-cameraPosition); gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: 'uniform float k; varying vec2 q; varying float r,l; void main(){ float x=q.x-2.2, a=0.; vec3 c=vec3(0.); if(x>0.){ float an=1.1+x*.24; for(int i=0;i<2;i++){ float d=(q.y-(i==0?-.62:.62))/an; a+=exp(-d*d*2.2)*smoothstep(0.,1.6,x)*exp(-x*.24); } c=vec3(1.,.91,.74)*a*.20; } float y=-q.x-2.1; if(y>0.) c+=vec3(1.,.04,.02)*exp(-y*1.1-q.y*q.y*.5)*smoothstep(0.,.4,y)*r; gl_FragColor=vec4(c*k*smoothstep(130.,70.,l),1.); }' }));
    this.faros.frustumCulled = false; this.faros.renderOrder = 2; this.faros.visible = false; mot.esc.add(this.faros); this.nf = 0;
    this.m.frustumCulled = false; this.m.renderOrder = 1; this.m.visible = false; mot.esc.add(this.m); this.n = 0;
  }
  empezar() { this.n = this.nf = 0; }
  poner(x, y, z, ang, largo, ancho, borde, fuerza) { if (this.n >= MAX) return; const i = this.n++ * 4, L = this.l.array, F = this.f.array; L[i] = x; L[i + 1] = y + .012; L[i + 2] = z; L[i + 3] = ang; F[i] = largo; F[i + 1] = ancho; F[i + 2] = borde; F[i + 3] = fuerza; }
  /** Luz de los faros en el piso. `freno` de 0 a 1. */
  faro(x, z, ang, freno) { if (this.nf >= MAX) return; const i = this.nf++; this.h.array.set([x, 0, z, ang], i * 4); this.r.array[i] = freno; }
  auto(x, z, ang, tipo) { const t = TAM[tipo] ?? TAM[1]; this.poner(x, 0, z, ang, t[0], t[1], .5, tipo === 6 ? .5 : .78); }
  cerrar(noche, moja) {
    const si = this.nf > 0 && noche > .2; this.faros.visible = si; if (si) { this.faros.geometry.instanceCount = this.nf; subir(this.h, this.nf); subir(this.r, this.nf); this.faros.material.uniforms.k.value = noche * (1 - .35 * moja); }
    this.m.visible = this.n > 0; this.m.geometry.instanceCount = this.n; if (this.n) { subir(this.l, this.n); subir(this.f, this.n); } this.m.material.uniforms.k.value = (1 - .55 * moja) * (1 - .15 * noche); }
}
