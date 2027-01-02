// Borde suave de una sola pasada, para cuando el contraste del cielo le gana al promedio de muestras.
import * as T from './three.js';
export class Bordes extends T.ShaderPass {
  constructor(w, h) {
    super({ uniforms: { tDiffuse: { value: null }, p: { value: new T.Vector2(1 / w, 1 / h) } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 p; varying vec2 u;
      vec3 C(vec2 o){ return texture2D(tDiffuse,u+o*p).rgb; } float L(vec3 c){ return dot(c,vec3(.299,.587,.114)); }
      void main(){ vec3 m=C(vec2(0.)); float M=L(m),n=L(C(vec2(0.,1.))),s=L(C(vec2(0.,-1.))),e=L(C(vec2(1.,0.))),o=L(C(vec2(-1.,0.)));
        float lo=min(M,min(min(n,s),min(e,o))),hi=max(M,max(max(n,s),max(e,o))),r=hi-lo; gl_FragColor=vec4(m,1.); if(r<max(.04,hi*.12)) return;
        float ne=L(C(vec2(1.,1.))),no=L(C(vec2(-1.,1.))),se=L(C(vec2(1.,-1.))),so=L(C(vec2(-1.,-1.)));
        float gh=abs(no+ne-2.*n)+2.*abs(o+e-2.*M)+abs(so+se-2.*s), gv=abs(no+so-2.*o)+2.*abs(n+s-2.*M)+abs(ne+se-2.*e); bool H=gh>=gv;
        float a=H?s:o,b=H?n:e; vec2 d=H?vec2(0.,1.):vec2(1.,0.); float ga=abs(a-M),gb=abs(b-M),g=max(ga,gb)*.25,me=.5*(M+(ga>gb?a:b)); if(ga>gb) d=-d;
        vec2 t=H?vec2(1.,0.):vec2(0.,1.),q=d*.5; float A=0.,B=0.,x=1.,y=1.; bool fa=false,fb=false;
        for(int i=0;i<7;i++){ if(!fa){ A=L(C(q-t*x))-me; fa=abs(A)>=g; if(!fa) x+=i<2?1.:2.; } if(!fb){ B=L(C(q+t*y))-me; fb=abs(B)>=g; if(!fb) y+=i<2?1.:2.; } if(fa&&fb) break; }
        float z=min(x,y),k=((x<y?A:B)<0.)!=(M-me<0.)?.5-z/(x+y):0.;
        float f=clamp(abs((2.*(n+s+e+o)+ne+no+se+so)/12.-M)/r,0.,1.); f=smoothstep(0.,1.,f); gl_FragColor=vec4(C(d*max(k,f*f*.6)),1.); }` });
  }
  setSize(w, h) { this.uniforms.p.value.set(1 / w, 1 / h); }
}
