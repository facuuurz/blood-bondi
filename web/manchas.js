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
    this.m.frustumCulled = false; this.m.renderOrder = 1; this.m.visible = false; mot.esc.add(this.m); this.n = 0;
  }
  empezar() { this.n = 0; }
  poner(x, y, z, ang, largo, ancho, borde, fuerza) { if (this.n >= MAX) return; const i = this.n++ * 4, L = this.l.array, F = this.f.array; L[i] = x; L[i + 1] = y + .012; L[i + 2] = z; L[i + 3] = ang; F[i] = largo; F[i + 1] = ancho; F[i + 2] = borde; F[i + 3] = fuerza; }
  auto(x, z, ang, tipo) { const t = TAM[tipo] ?? TAM[1]; this.poner(x, 0, z, ang, t[0], t[1], .5, tipo === 6 ? .5 : .78); }
  cerrar(noche, moja) { this.m.visible = this.n > 0; this.m.geometry.instanceCount = this.n; if (this.n) { subir(this.l, this.n); subir(this.f, this.n); } this.m.material.uniforms.k.value = (1 - .55 * moja) * (1 - .15 * noche); }
}
