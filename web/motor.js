// El motor gráfico. Dibuja con three.js lo que calcula Blood; acá no hay reglas de juego.
// Ejes de three.js: X = x del mapa (este), Y = altura, Z = y del mapa (sur).
import { Bordes } from './bordes.js';
import * as T from './three.js';
import { bajar } from './bajar.js';
import { Clima } from './clima.js';
import { Escena } from './escena.js';
import { Cabina } from './cabina.js';
import { Carteles, TramBondi } from './flota.js';
import { laminas } from './locales.js';
import { Vidrieras } from './vidrieras.js';
import { Frentes } from './frentes.js';
import { Balcones } from './balcones.js';
import { masEspecies, SILUETA, fundido, petalos, Pasto } from './arboles.js';
import { rieles, manchas, veredas, Vereda } from './calle.js';
import { Manchas } from './manchas.js';
import { Entorno } from './entorno.js';
import { Lluvia } from './lluvia.js';
import { Haces } from './haces.js';
import { piezas, fusionar, cuerpoDeSombra, Sombras, subir, unir } from './fusion.js';
import { Mira, Lista, Sombrario, esfera, CLASE, unSoloCuerpo } from './vistas.js';

const V3 = T.Vector3, M4 = T.Matrix4, Q = T.Quaternion;
const ARR = new T.Vector3(0, 1, 0);
const esCel = matchMedia('(pointer:coarse)').matches;
export const CALIDADES = {
  baja:  { px: 1,    sombra: 1024, casc: 2, lejos: 110, msaa: 0, gtao: false, bloom: false, tex: 512,  ver: 380, espejo: 3, reflejos: 0 },
  media: { px: 1.25, sombra: 2048, casc: 3, lejos: 190, msaa: 4, gtao: false, bloom: true,  tex: 1024, ver: 700, espejo: 2, reflejos: 0 },
  alta:  { px: 1.75, sombra: 2048, casc: 3, lejos: 260, msaa: 4, gtao: true,  bloom: true,  tex: 1024, ver: 1100, espejo: 1, reflejos: 2, rebote: 1, cubo: 128, haces: 1 },
  ultra: { px: 2,    sombra: 4096, casc: 3, lejos: 320, msaa: 4, gtao: true,  bloom: true,  tex: 1024, ver: 1600, espejo: 1, reflejos: 1.5, rebote: 1, cubo: 192, haces: 1 },
};
// Luz de cada hora: dirección del sol o la luna, color, cielo, niebla y revelado.
const HORAS = {
  dia:   { noche: 0,   calle: [.62, .56, .48], dir: [-.56, .74, -.37], sol: [1, .875, .68],  fuerza: 8.4, amb: .43, frio: [.80, .94, 1.22], rebote: [.46, .36, .25], niebla: [.60, .69, .80], nsol: [1, .86, .68],   lejos: 1050, cielo: 1.9, hz: .12, hzc: 0xc9d3dc, tarde: 0, exp: .84,  g: [1.045, 1, .945], s: 1.04, brillo: [.08, 1.8],  cartel: .08, gota: [.72, .76, .80] },
  tarde: { noche: .38, calle: [.62, .40, .26], dir: [-.80, .30, -.50], sol: [1, .43, .13],  fuerza: 10.5, amb: .40, frio: [.74, .86, 1.30], rebote: [.95, .42, .15], niebla: [.50, .41, .42], nsol: [1.9, .86, .34], lejos: 760,  cielo: 1.5, hz: .0,  hzc: 0xc08060, tarde: 1, exp: .98, g: [1.05, .99, .95], s: 1.10, brillo: [.16, 1.4],  cartel: .45, gota: [.62, .55, .52] },
  noche: { noche: 1,   calle: [.050, .036, .027], dir: [-.40, .80, -.45],  sol: [.55, .66, 1],  fuerza: .26, amb: .36, frio: [1, 1, 1], rebote: [.030, .024, .022], niebla: [.030, .028, .042], nsol: [0, 0, 0],   lejos: 620,  cielo: .8,  hz: .85, hzc: 0x2a2018, tarde: 0, exp: 1.18, g: [1, .98, 1.02],   s: 1.02, brillo: [.26, 1.15], cartel: 1.0, gota: [.34, .32, .33] },
};
// Qué le hace el clima a esa luz.
// Revelado de cada recorrido: color de las sombras, color de las luces, contraste y saturación. Son cambios chicos, para que cada barrio tenga su aire.
const REVELADO = {
  0: { s: [.985, 1, 1.03], l: [1.01, 1, .985], c: 1.03, v: 1.02 },   // Congreso–Retiro: limpio y apenas frío
  1: { s: [1.01, 1, .99], l: [1.03, 1, .955], c: 1.05, v: 1.14 },    // La Boca: cálido y con los colores de las chapas
  2: { s: [1.01, .985, 1.04], l: [1.03, .995, .97], c: 1.09, v: 1.07 }, // Corrientes: sombras violetas y marquesinas ámbar
  3: { s: [1.015, 1.005, .98], l: [1.02, 1.005, .96], c: .99, v: .98 }, // Abasto–Almagro: barrio, más suave
};
const CLIMAS = {
  despejado: { sol: 1,   amb: 1,   lejos: 1,   gris: 0,   moja: 0, lluvia: 0, cargado: 0 },
  lluvia:    { sol: .14, amb: .74, lejos: .40, gris: .92, moja: 1, lluvia: 1, cargado: .55 },
  niebla:    { sol: .26, amb: .86, lejos: .15, gris: .96, moja: .25, lluvia: 0, cargado: 1 },
};

const imagen = async (url) => createImageBitmap(await (await fetch(url)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });

/** Junta imágenes sueltas en una textura de capas. */
async function capas(urls, lado, srgb, avance, mascaras) {
  const datos = new Uint8Array(lado * lado * 4 * urls.length);
  const cv = new OffscreenCanvas(lado, lado), x = cv.getContext('2d', { willReadFrequently: true });
  for (let i = 0; i < urls.length; i++) {
    x.clearRect(0, 0, lado, lado);
    if (urls[i]) { const b = typeof urls[i] === 'string' ? await imagen(urls[i]) : urls[i]; x.save(); x.translate(0, lado); x.scale(1, -1); x.drawImage(b, 0, 0, lado, lado); x.restore(); b.close?.(); }
    const px = x.getImageData(0, 0, lado, lado).data;
    if (mascaras?.[i]) { const b = await imagen(mascaras[i]); x.save(); x.translate(0, lado); x.scale(1, -1); x.drawImage(b, 0, 0, lado, lado); x.restore(); b.close?.(); const a = x.getImageData(0, 0, lado, lado).data; for (let k = 0; k < px.length; k += 4) px[k + 3] = a[k]; }
    else if (mascaras) for (let k = 3; k < px.length; k += 4) px[k] = 0;
    // Brillo medio de la pared, para emparejar las capas entre sí.
    if (mascaras && srgb) { let a = 0, c = 0; for (let k = 0; k < px.length; k += 164) if (px[k + 3] < 90) { a += (px[k] * .3 + px[k + 1] * .59 + px[k + 2] * .11) / 255; c++; } (capas.media ??= [])[i] = c ? Math.pow(a / c, 2.2) : .3; }
    datos.set(px, i * lado * lado * 4); avance?.();
  }
  const t = new T.DataArrayTexture(datos, lado, lado, urls.length);
  t.format = T.RGBAFormat; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8;
  if (srgb) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t;
}

const GLSL_LUZ = `
uniform sampler2D uLuz,uLuz2,uLuz3; uniform vec4 uLuzR,uLuz2R,uLuz3R,uFoco; uniform vec3 uRebote,uSolC,uSol,uFrio; uniform float uNoche, uDentro; uniform vec3 uFarol; uniform vec4 uBus; uniform float uMojado,uLluvia; varying vec3 vWP;
// Adentro del mapa detallado manda su luz; afuera, la que se arma alrededor del colectivo.
vec4 luzEn(vec2 p){ vec2 q=(p-uLuz2R.xy)/uLuz2R.zw; vec4 a=texture2D(uLuz,(p-uLuzR.xy)/uLuzR.zw); if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) return a; vec4 b=texture2D(uLuz2,q); return mix(a,b,smoothstep(.02,.06,b.g)); }
// Altura del edificio que hay en un punto; 0 en la calle.
uniform sampler2D uAlt,uRuido; uniform float uNubes,uReloj;
// Sombra de las nubes: una mancha enorme que cruza la ciudad con el viento.
float sombraNube(vec2 p){ vec2 q=p-uReloj*vec2(7.5,2.6); return 1.-uNubes*smoothstep(.50,.66,texture2D(uRuido,q/930.).r*.62+texture2D(uRuido,q/310.+.37).g*.38); }
float techoEn(vec2 p){ vec2 q=(p-uLuzR.xy)/uLuzR.zw, b=abs(q-.5); return max(b.x,b.y)>.5?0.:texture2D(uAlt,q).r*120.; }
// Cuánto sol le pega al piso en un punto: camina hacia el sol sobre el mapa de techos.
float solEnPiso(vec2 p){ vec2 d=uSol.xz/max(uSol.y,.12); float s=1.; for(int i=0;i<4;i++){ float h=i==0?3.:i==1?8.:i==2?17.:32.; s*=1.-smoothstep(-1.,3.,techoEn(p+d*h)-h); } return s; }
float cieloVisible(vec3 n){ vec4 L=luzEn(vWP.xz+n.xz*1.6); return mix(.10+.90*L.r,1.,smoothstep(0.,max(L.g*96.,4.),vWP.y)); }
// Luz de color que sale de las vidrieras: pega en el piso y en lo que está cerca, a la altura de la gente.
vec3 vidriera(vec3 n){ vec2 q=(vWP.xz+n.xz*.5-uLuz3R.xy)/uLuz3R.zw, b=abs(q-.5); if(max(b.x,b.y)>.5) return vec3(0.); vec3 c=texture2D(uLuz3,q).rgb; if(c.r+c.g+c.b<.01) return vec3(0.);
  // El mapa crece hacia la vidriera: la pendiente dice de qué lado viene la luz. Así no ilumina su propio cartel y a la gente le pega de un solo lado.
  float e=1.6/uLuz3R.z; vec2 g=vec2(dot(texture2D(uLuz3,q+vec2(e,0.)).rgb-texture2D(uLuz3,q-vec2(e,0.)).rgb,vec3(.33)),dot(texture2D(uLuz3,q+vec2(0.,e)).rgb-texture2D(uLuz3,q-vec2(0.,e)).rgb,vec3(.33))); g/=length(g)+.02;
  return c*c*smoothstep(.5,.40,max(b.x,b.y))*exp(-max(vWP.y-1.8,0.)*.5)*(max(n.y,0.)*.62+smoothstep(-.15,1.,dot(n.xz,g))*1.15); }
// Hay cuadras con faroles de sodio, anaranjados, y cuadras ya pasadas a LED, blancas.
float esLed(vec2 p){ return smoothstep(-.25,.25,sin(p.x*.0071+1.7*sin(p.y*.0046))+.45*sin(p.y*.0093+p.x*.0021)+.18); }
vec3 colorFarol(vec2 p){ return mix(uFarol*vec3(1.05,.86,.58),uFarol.r*vec3(.50,.55,.61),esLed(p)); }
// Los semáforos cercanos tiñen lo que tienen alrededor: x, z, estado y fuerza.
uniform vec4 uSem[4];
vec3 semaforo(vec3 n){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec4 s=uSem[i]; if(s.w<=0.) continue; vec3 d=vec3(s.x,4.6,s.y)-vWP; float l=dot(d,d); c+=(s.z<.5?vec3(1.,.05,.02):s.z<1.5?vec3(1.,.5,.05):vec3(.04,1.,.38))*s.w*(.25+.75*max(dot(n,d)/sqrt(l),0.))/(5.+l); } return c; }
float farol(vec3 n){ vec4 L=luzEn(vWP.xz+n.xz*1.2); return pow(L.b,1.7)*.72*mix(exp(-max(vWP.y-5.,0.)*.42),exp(-max(vWP.y-5.,0.)*.085),.34)*(.35+.65*clamp(n.y*.6+.55,0.,1.)); }
uniform samplerCube uCubo; uniform sampler2D uTecho; uniform vec4 uTechoR; uniform vec3 uCorre;
// 1 al aire libre, 0 abajo de un toldo, un refugio o un balcón.
float alAire(vec2 p){ vec2 q=(p-uTechoR.xy)/uTechoR.zw, b=abs(q-.5); return max(b.x,b.y)>.5?1.:1.-texture2D(uTecho,q).r; }
 uniform vec4 uCuboP; uniform vec3 uCalle;
// Calle inventada para lo que refleja de lejos: piso, edificios hasta donde tapan el cielo, con sus ventanas, y arriba lo que trae el cielo.
vec3 calleEn(vec3 R,vec3 cielo,float lod){ float al=mix(.95,.10,luzEn(vWP.xz+R.xz*5.).r), b=.05+lod*.05, d=smoothstep(al+b,al-b,R.y); if(d<=0.) return cielo; vec2 a=vec2(atan(R.z,R.x)*9.,R.y/(length(R.xz)+.15)*11.), i=floor(a), f=abs(fract(a)-.5); float h=fract(sin(dot(i,vec2(12.9898,78.233)))*43758.5), ve=step(f.x,.28)*step(f.y,.32)*(1.-lod*.18);
  vec3 c=uCalle*(.75+.5*fract(h*7.3))*mix(1.,.35,ve*(1.-uNoche)); c+=ve*step(.55,h)*uNoche*vec3(.95,.62,.34)*(.25+h*.5); c=mix(c,uCalle*.55,smoothstep(.02,-.06,R.y)); return mix(cielo,c,d); }
vec2 hash2(vec2 p){ p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))); return fract(sin(p)*43758.5453); }
`;

const EJX = new V3(1, 0, 0);
/** Si un punto de la imagen sale inválido, el resplandor lo estira y tapa media pantalla con un rectángulo negro. Acá se descarta antes, mirando los bits. */
const limpiar = b => { const m = b.materialHighPassFilter, a = m.fragmentShader, s = a.replace(/vec4 texel = texture2D\( ?tDiffuse, ?vUv ?\);/, 'vec4 texel = texture2D(tDiffuse, vUv); { uvec3 e_ = floatBitsToUint(texel.rgb) & 0x7f800000u; if (any(equal(e_, uvec3(0x7f800000u)))) texel = vec4(0.); texel = clamp(texel, 0., 400.); }'); if (s === a) console.warn('resplandor sin filtro'); m.fragmentShader = s; return b; };
export class Motor {
  constructor(cv, calidad, extra = {}) {
    this.cv = cv; this.nivel = calidad; this.q = { ...CALIDADES[calidad], ...extra }; this.reloj = 0; this.cuadros = 0;
    const r = this.r = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance', stencil: false });
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.info.autoReset = false; r.outputColorSpace = T.SRGBColorSpace;
    this.esc = new T.Scene(); this.cam = new T.PerspectiveCamera(60, 1, .08, 1600); this.camEsp = new T.PerspectiveCamera(30, 4.4, .1, 260);
    this.mapa = new T.Group(); this.esc.add(this.mapa); this.sombras = new Sombras(r);
    // Lo fijo se ubica una sola vez; lo que se mueve, una vez por cuadro aunque la escena se dibuje varias.
    this.esc.matrixWorldAutoUpdate = false; this.mapa.updateMatrixWorld = () => { };
    this.u = { uFunde: { value: 0 }, uLuz: { value: null }, uLuzR: { value: new T.Vector4(0, 0, 1, 1) }, uNoche: { value: 0 }, uLuz2: { value: null }, uLuz2R: { value: new T.Vector4(-1e6, -1e6, 1, 1) }, uLuz3: { value: null }, uLuz3R: { value: new T.Vector4(-1e6, -1e6, 1, 1) }, uRebote: { value: new T.Color() }, uFrio: { value: new V3(1, 1, 1) }, uSolC: { value: new T.Color() }, uFoco: { value: new T.Vector4() }, uCorre: { value: new V3() }, uRuido: { value: null }, uNubes: { value: 0 }, uReloj: { value: 0 }, uAlt: { value: Object.assign(new T.DataTexture(new Uint8Array(1), 1, 1, T.RedFormat), { needsUpdate: true }) }, uTecho: { value: null }, uTechoR: { value: new T.Vector4(-1e6, -1e6, 1, 1) }, uCubo: { value: null }, uCuboP: { value: new T.Vector4() }, uCalle: { value: new T.Color() }, uSem: { value: Array.from({ length: 4 }, () => new T.Vector4()) }, uFarol: { value: new T.Color(1.9, 1.25, .68) }, uBus: { value: new T.Vector4() }, uT: { value: 0 }, uSol: { value: new V3(0, 1, 0) }, uNiebla: { value: new T.Color() }, uNieblaSol: { value: new T.Color() }, uNieblaD: { value: new T.Vector2(1050, 1) }, uMojado: { value: 0 }, uLluvia: { value: 0 }, uReflejo: { value: 0 }, tReflejo: { value: null }, uMatR: { value: new M4() }, uLib: { value: 0 }, uLibA: { value: new T.Color() }, uLibB: { value: new T.Color() } };
    this.camR = new T.PerspectiveCamera(); this.pisos = []; this.final = { nitidez: .35, brillo: 1, grano: .5 };
    this.vestidos = []; this.rodales = []; this.mira = new Mira(); this.miraE = new Mira(); this.gl = new T.GLTFLoader(); this.gl.setMeshoptDecoder(T.MeshoptDecoder);
    this.rtEsp = new T.WebGLRenderTarget(1024, 232, { type: T.HalfFloatType, samples: 2 }); this.rtEsp.texture.wrapS = T.RepeatWrapping; this.rtEsp.texture.repeat.x = -1; this.rtEsp.texture.offset.x = 1; this.rtEsp.texture.wrapT = T.RepeatWrapping; this.rtEsp.texture.repeat.y = -1; this.rtEsp.texture.offset.y = 1;
  }

  // ── Materiales ──
  /** Le suma a un material las sombras en cascada, la luz de la calle y la niebla. `extra` puede tocar el sombreador. */
  vestir(m, { extra, dentro = 0, claves = '', clave2 = '' } = {}) {
    if (m.userData.vestido) return m; m.userData.vestido = true; if (m.alphaTest > 0 && this.q.msaa) m.alphaToCoverage = true;
    this.csm.setupMaterial(m); const base = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => {
      base.call(m, s, r); Object.assign(s.uniforms, this.u, { uDentro: { value: dentro } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 w_=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          w_=instanceMatrix*w_;
        #endif
        vWP=(modelMatrix*w_).xyz; }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL_LUZ + 'uniform vec3 uNiebla,uNieblaSol; uniform vec2 uNieblaD; uniform float uT;')
        .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        { vec3 nW=inverseTransformDirection(normal,viewMatrix); float cv=uDentro>.5?.80:cieloVisible(nW);
          if(uNubes>0.){ float nb_=sombraNube(vWP.xz+uSol.xz/max(uSol.y,.2)*vWP.y); reflectedLight.directDiffuse*=nb_; reflectedLight.directSpecular*=nb_; }
          reflectedLight.indirectDiffuse*=cv; reflectedLight.indirectSpecular*=mix(cv,1.,.25)*(uDentro>.5?.55:1.);
          // La sombra la ilumina el cielo, que es azul. Lo que devuelven el piso y la vereda de enfrente con sol la entibia, pero solo donde hay sol cerca.
          if(uDentro<.5){ float sol_=${this.q.rebote ? 'solEnPiso(vWP.xz+nW.xz*4.5)' : 'cv*cv*.8'}; reflectedLight.indirectDiffuse*=mix(uFrio,vec3(1.),nW.y*nW.y*.35); float lado_=max(dot(nW.xz,-normalize(uSol.xz)),0.);
            reflectedLight.indirectDiffuse+=diffuseColor.rgb*uRebote*(.06+sol_*1.5)*((.60-.40*nW.y)*(.22+.78*exp(-max(vWP.y,0.)/9.))+lado_*.55)*mix(cv,1.,.5); }
          if(uNoche>.0){ if(uDentro<.5){ reflectedLight.indirectDiffuse+=diffuseColor.rgb*(vidriera(nW)*1.9${this.q.rebote ? '+semaforo(nW)*6.' : ''})*uNoche;
              // Resto de luz de la ciudad: el cielo de noche no es negro, y las medianeras tampoco.
              reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.034,.029,.032)*uNoche*(.55+.45*cv)*(.7+.3*nW.y); }
            reflectedLight.indirectDiffuse+=diffuseColor.rgb*colorFarol(vWP.xz)*farol(nW)*uNoche*(uDentro>.5?.12:1.);
            vec2 b=vWP.xz-uBus.xy; float fw=dot(b,uBus.zw), sd=abs(b.x*uBus.w-b.y*uBus.z);
            if(fw>5.7&&uDentro<.5) reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(3.4,3.1,2.6)*uNoche*smoothstep(.55,.04,sd/(fw-3.2))*exp(-(fw-6.)/20.)*smoothstep(3.5,.3,vWP.y)*(.3+.7*clamp(dot(nW,normalize(vec3(-uBus.z,.35,-uBus.w))),0.,1.)); } }`)
        .replace('#include <fog_fragment>', `{ vec3 d_=vWP-cameraPosition; float l_=length(d_); float f_=1.-exp(-pow(l_/uNieblaD.x*mix(1.22,.72,smoothstep(0.,70.,vWP.y)),1.45)); float s_=pow(max(dot(d_/l_,uSol),0.),5.);
          gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(uNiebla,uNieblaSol,s_*uNieblaD.y),f_); }`);
      // Con lluvia, lo que mira al cielo se oscurece y brilla; abajo de un toldo, no.
      if (!/^(suelo|agua|hoja|ciudad)/.test(claves)) s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        float mojado_=0.; if(uMojado>.02&&uDentro<.5){ vec3 nM_=inverseTransformDirection(normalize(vNormal),viewMatrix); mojado_=uMojado*(vWP.y<3.1?alAire(vWP.xz):1.)*(.55+.45*max(nM_.y,0.)); diffuseColor.rgb*=1.-${/^(bus|auto)/.test(claves) ? '.10' : '.34'}*mojado_; roughnessFactor=mix(roughnessFactor,min(roughnessFactor,.16+roughnessFactor*.30),mojado_); }`);
      if (/^bus/.test(claves)) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        // Gotas quietas y chorritos sobre la chapa, en coordenadas del colectivo para que viajen con él.
        if(uMojado>.3&&uDentro<.5){ vec2 r_=vWP.xz-uBus.xy; vec3 l_=vec3(dot(r_,uBus.zw),vWP.y,r_.y*uBus.z-r_.x*uBus.w); vec3 nB_=inverseTransformDirection(normal,viewMatrix); float cer=smoothstep(16.,4.,length(vWP-cameraPosition)); if(cer>0.){ vec2 u_=abs(nB_.y)>.7?l_.xz:abs(dot(nB_.xz,uBus.zw))>.7?l_.zy:l_.xy; vec2 q=u_*52., c=floor(q), h=hash2(c); vec2 d=fract(q)-.5-(h-.5)*.5; float ra=.10+.26*h.y*h.x; vec2 g=step(length(d),ra)*step(h.x,.45)*d/ra;
          float co=floor(u_.x*16.), hc=hash2(vec2(co,3.)).x; float ch=step(hc,.35)*(1.-step(.7,abs(nB_.y))), x_=(fract(u_.x*16.)-.5+.12*sin(u_.y*19.+hc*30.))*7., ca=fract(u_.y*.9+uT*(.12+.25*hc)+hc*7.); g.x+=ch*x_*exp(-x_*x_*2.)*smoothstep(0.,.25,ca)*.9;
          normal=normalize(normal+(viewMatrix*vec4(cross(nB_,vec3(0.,1.,0.)+nB_*.01),0.)).xyz*g.x*.55*cer+(viewMatrix*vec4(0.,1.,0.,0.)).xyz*g.y*.55*cer); } }`);
      // Reflejos de la calle en lo que brilla.
      if (!/^(suelo|agua|gente|hoja)/.test(claves)) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        #if defined(USE_ENVMAP)&&defined(RE_IndirectSpecular)
        if(uDentro<.5&&material.roughness<.62){ vec3 R_=inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix); float lod_=material.roughness*6.; radiance=calleEn(R_,radiance,lod_);
          ${this.q.cubo && /^(bus|auto|rotulo)/.test(claves) ? 'float cu_=uCuboP.w*smoothstep(24.,10.,distance(vWP,uCuboP.xyz)); if(cu_>0.) radiance=mix(radiance,textureLod(uCubo,R_,lod_*.85).rgb,cu_);' : ''} }
        ${/^(buslib|buspin|auto1)/.test(claves) ? `if(uDentro<.5${claves[0] === 'a' ? '&&vPieza.x>.5&&vPieza.x<2.5' : ''}){ // Barniz: una capa pulida arriba de la pintura.
          vec3 R_=inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix); vec3 b_=calleEn(R_,radiance,.6); ${this.q.cubo ? 'float cu_=uCuboP.w*smoothstep(24.,10.,distance(vWP,uCuboP.xyz)); if(cu_>0.) b_=mix(b_,textureLod(uCubo,R_,1.1).rgb,cu_);' : ''}
          float f_=.045+.955*pow(1.-max(dot(geometryViewDir,geometryNormal),0.),5.); reflectedLight.indirectSpecular+=min(b_,vec3(6.))*f_*.85; }` : ''}
        #endif`);
      extra?.(s);
      // De afuera, lo que queda entre la cámara y el colectivo se va deshaciendo de a poco, con borde ancho para que no salte.
      if (/^(gl|hoja|nombres|letrero|cartel|pieza|parada|frente|hito|rotulo|ciudadh|auto.*)$/.test(claves)) s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if(uFoco.w>.5){ vec3 o_=uFoco.xyz-cameraPosition, p_=vWP-cameraPosition; float t_=clamp(dot(p_,o_)/dot(o_,o_),0.,1.), r_=length(p_-o_*t_), ve_=${/^(auto|rotulo)/.test(claves) ? 'max(smoothstep(.7,2.1,r_),smoothstep(.34,.52,t_))' : claves === 'ciudadh' ? 'max(smoothstep(.8,2.2,r_),smoothstep(.62,.84,t_))' : 'max(smoothstep(1.2,mix(3.,2.5,t_),r_),smoothstep(.62,.84,t_))'}; if(ve_<.999&&ve_<=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))) discard; }`);
    };
    const c0 = m.customProgramCacheKey?.bind(m); m.customProgramCacheKey = () => clave2 + (claves || (extra ? extra.toString().length + m.uuid : '')) + 'v' + dentro + this.q.casc; this.vestidos.push(m); return m;
  }

  /** Pone la luz de una hora (dia, tarde o noche) y un clima (despejado, lluvia o niebla). */
  luces(hora = 'dia', clima = 'despejado') {
    const H = HORAS[hora] ?? HORAS.dia, K = CLIMAS[clima] ?? CLIMAS.despejado, u = this.u, noche = H.noche, g = K.gris;
    const mez = (a, b, k) => a + (b - a) * k, claro = noche > .9 ? (clima === 'niebla' ? .075 : .022) : hora === 'tarde' ? .30 : .52;
    const nube = [claro * (noche > .9 ? 1.25 : .97), claro, claro * (noche > .9 ? .95 : 1.06)];
    u.uNoche.value = Math.max(noche, clima === 'despejado' ? 0 : hora === 'dia' ? .12 : 0); this.meta = { moja: K.moja, lluvia: K.lluvia }; u.uMojado.value = K.moja; u.uLluvia.value = K.lluvia;
    const dir = new V3(...H.dir).normalize(); u.uSol.value.copy(dir);
    u.uNiebla.value.setRGB(...H.niebla.map((v, i) => mez(v, nube[i], g))); u.uNieblaSol.value.setRGB(...H.nsol); u.uNieblaD.value.set(H.lejos * K.lejos, noche > .9 ? 0 : 1 - g);
    { const r = H.rebote, k = mez(1, .25, g); u.uRebote.value.setRGB(r[0] * k, r[1] * k, r[2] * k); u.uFrio.value.fromArray(H.frio).lerp(new V3(1, 1, 1), g * .8); u.uSolC.value.setRGB(...H.sol).multiplyScalar(H.fuerza * K.sol); }
    this.haces = clima === 'despejado' ? (hora === 'tarde' ? .1 : noche > .9 ? 0 : .025) : 0; u.uNubes.value = clima === 'despejado' && noche < .9 ? (hora === 'dia' ? .72 : .5) : 0; u.uCalle.value.setRGB(...H.calle).multiplyScalar(mez(1, .55, g)); this.csm.lightDirection.copy(dir).negate(); this.csm.lights.forEach(l => { l.color.setRGB(...H.sol.map(v => mez(v, .9, g * .6))); l.intensity = H.fuerza * K.sol; });
    this.esc.environment = noche > .9 ? this.envN : this.envD; this.esc.environmentIntensity = H.amb * K.amb;
    const cv = noche > .9 ? this.cieloVisN : this.cieloVis;
    if (cv) {
      if (!this.domo) {
        this.domo = new T.Mesh(new T.SphereGeometry(1, 48, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: true, fog: false,
          uniforms: { m: { value: null }, k: { value: 1 }, hz: { value: new T.Color() }, q: { value: 0 }, tarde: { value: 0 }, gris: { value: 0 }, nube: { value: new T.Color() }, sol: u.uSol, uT: u.uT },
          vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position*50.,1.); gl_Position=p.xyww; gl_Position.z*=.99999; }',
          fragmentShader: `uniform sampler2D m; uniform float k,q,tarde,gris,uT; uniform vec3 hz,nube,sol; varying vec3 d;
          // Dos copias del cielo que avanzan y se relevan: las nubes pasan sin que se note el corte.
          vec3 cielo(vec2 u){ float a=fract(uT/64.), b=fract(a+.5), y=.25+.75*u.y; vec2 v=vec2(.030,.004)*y; return mix(textureGrad(m,u-v*(a-.5),vec2(.0005,0.),vec2(0.,.001)).rgb,textureGrad(m,u-v*(b-.5),vec2(.0005,0.),vec2(0.,.001)).rgb,abs(a*2.-1.)); }
          void main(){ vec3 n=normalize(d); vec2 u=vec2(atan(n.z,n.x)/6.2831853+.5,max(asin(n.y)/1.5707963,.004)); vec3 c=cielo(u)*k; float l=dot(c,vec3(.25,.6,.15))/k;
            if(tarde>0.){ vec3 s=normalize(sol); float h=max(n.y,0.), cerca=max(dot(n,s),0.); float lado=.5+.5*dot(normalize(vec2(n.x,n.z)+1e-4),normalize(s.xz));
              vec3 a=mix(mix(vec3(.70,.46,.34),vec3(1.55,.66,.20),lado*lado),vec3(.19,.29,.50),smoothstep(0.,.45,h)); a+=vec3(1.6,.75,.28)*pow(cerca,24.)+vec3(5.,3.2,1.6)*smoothstep(.9992,.9997,cerca);
              c=mix(c,a*(.50+l*.95)+vec3(.60,.30,.12)*smoothstep(.35,.9,l)*(.3+.7*lado),tarde); }
            ${this.nivel === 'ultra' ? '{ vec2 ds=vec2(sin(atan(sol.z,sol.x)-atan(n.z,n.x))*.004,(asin(sol.y)-asin(n.y))*.01); float l2=dot(cielo(u+ds),vec3(.25,.6,.15)); c*=1.+clamp((l-l2)*1.6,-.28,.35)*(1.-gris); }' : ''}
            c=mix(c,nube*(.72+.55*l)*(1.+.25*n.y),gris); gl_FragColor=vec4(mix(c,hz,q*smoothstep(.34,.0,n.y)),1.); }` }));
        this.domo.frustumCulled = false; this.domo.renderOrder = -1000; this.esc.add(this.domo);
      }
      const d = this.domo.material.uniforms; cv.mapping = T.UVMapping; cv.wrapS = T.RepeatWrapping; d.m.value = cv; d.k.value = H.cielo; d.tarde.value = H.tarde; d.gris.value = g; d.nube.value.setRGB(...nube); d.q.value = mez(H.hz, 1, g * .9);
      d.hz.value.set(H.hzc); if (g) d.hz.value.lerp(u.uNiebla.value, g);
    }
    this.esc.background = cv ? null : noche > .9 ? this.fonN : this.fonD; this.esc.backgroundIntensity = noche > .9 ? .28 : 1; this.esc.backgroundRotation.set(0, 0, 0);
    this.r.toneMapping = T.ACESFilmicToneMapping; this.expo = H.exp; this.acostumbra = noche > .9 || g > .5 ? 0 : 1; this.ojo = null; this.r.toneMappingExposure = H.exp * this.final.brillo;
    for (const m of this.hitos ?? []) { if (/vidrio/.test(m.name)) continue; if (!m.userData.ilum) { m.userData.ilum = 1; m.emissive.copy(m.color).multiply(new T.Color(1, .82, .58)); m.emissiveMap = m.map; m.needsUpdate = true; } m.emissiveIntensity = noche * noche * .5; }
    { const R = REVELADO[this.ramal ?? 0] ?? REVELADO[0]; if (this.tono) { const U = this.tono.uniforms, q = 1 - g * .5; U.rs.value.fromArray(R.s.map(v => 1 + (v - 1) * q)); U.rl.value.fromArray(R.l.map(v => 1 + (v - 1) * q)); U.rc.value = 1 + (R.c - 1) * q * (1 - noche); } this.vivo = R.v; }
    if (this.tono) { this.tono.uniforms.g.value.set(...H.g.map(v => mez(v, 1, g * .7))); this.tono.uniforms.s.value = H.s * mez(1, .86, g) * (this.vivo ?? 1); }
    if (this.matCartelL) this.matCartelL.emissiveIntensity = H.cartel;
    if (this.bloom) { this.bloom.strength = H.brillo[0] * (1 + K.cargado); this.bloom.threshold = H.brillo[1]; this.bloom.radius = .55; }
    this.noche = noche; this.clima?.poner({ noche, lluvia: K.lluvia, cargado: K.cargado, gota: H.gota }, this.nivel === 'baja' ? .45 : 1); this.ajustarFinal();
  }
  /** Brillo, nitidez y grano de la imagen final. */
  ajustarFinal(f) { Object.assign(this.final, f); this.r.toneMappingExposure = (this.expo ?? 1) * this.final.brillo * (this.ojo ?? 1); if (this.tono) { const u = this.tono.uniforms; u.n.value = this.final.nitidez * .4; u.gr.value = this.final.grano; u.px.value.set(1 / this.cv.width, 1 / this.cv.height); } }

  componer() {
    this.ao = null; const q = this.q, w = this.cv.width, h = this.cv.height; this.comp?.dispose?.();
    const rt = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: q.msaa, depthTexture: q.gtao ? new T.DepthTexture(w, h, T.UnsignedIntType) : null });
    const c = this.comp = new T.EffectComposer(this.r, rt); c.setPixelRatio(1); c.setSize(w, h); c.addPass(new T.RenderPass(this.esc, this.cam));
    if (q.gtao) { const g = this.ao = new T.GTAOPass(this.esc, this.cam, w >> 1, h >> 1); g.output = T.GTAOPass.OUTPUT.Default; g.blendIntensity = .85;
      // Usa la profundidad de la imagen ya dibujada. Antes dibujaba toda la ciudad otra vez nada más que para esto.
      g.setGBuffer(c.renderTarget1.depthTexture); g.normalRenderTarget ??= { setSize() { }, dispose() { } }; const pinta = g.render; g.render = (r, e, l, ...x) => { for (const m of [g.gtaoMaterial, g.pdMaterial, g.depthRenderMaterial]) m.uniforms.tDepth.value = this.prof = l.depthTexture; pinta.call(g, r, e, l, ...x); }; g.updateGtaoMaterial({ radius: .7, distanceExponent: 1.4, thickness: 1, scale: 1.1, samples: 12, screenSpaceRadius: false }); c.addPass(g); }
    this.bloom = null; if (q.bloom) { this.bloom = limpiar(new T.UnrealBloomPass(new T.Vector2(w >> 1, h >> 1), .2, .5, 1)); c.addPass(this.bloom); }
    this.rayos = null; if (q.gtao) c.addPass(this.rayos = new Haces(this, w, h));
    this.tono = new T.ShaderPass({ uniforms: { tDiffuse: { value: null }, g: { value: new V3(1, 1, 1) }, rs: { value: new V3(1, 1, 1) }, rl: { value: new V3(1, 1, 1) }, rc: { value: 1 }, s: { value: .9 }, n: { value: 0 }, gr: { value: 0 }, px: { value: new T.Vector2(.001, .001) }, t: this.u.uT }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform sampler2D tDiffuse; uniform vec3 g,rs,rl; uniform float s,n,gr,t,rc; uniform vec2 px; varying vec2 u; vec3 T(vec2 o){ return max(texture2D(tDiffuse,u+o*px).rgb,0.); } void main(){ vec3 c=T(vec2(0.)); if(n>0.){ vec3 a=T(vec2(0.,1.)),b=T(vec2(0.,-1.)),e=T(vec2(1.,0.)),f=T(vec2(-1.,0.)); vec3 lo=min(c,min(min(a,b),min(e,f))),hi=max(c,max(max(a,b),max(e,f))); c=clamp(c+(c-(a+b+e+f)*.25)*n*1.6,lo*.92,hi*1.08); } float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,s)*g; c*=mix(rs,rl,smoothstep(.02,.55,l)); c=pow(max(c,0.)/.18,vec3(rc))*.18; c=c*mix(.84,1.07,smoothstep(.01,.42,l)); vec2 q=u-.5; c*=1.-dot(q,q)*.42; float gn=fract(sin(dot(floor(u/px),vec2(12.9898,78.233))+fract(t)*91.7)*43758.5453)-.5; c*=1.+gn*.045*gr; gl_FragColor=vec4(c,1.); }' }); c.addPass(this.tono);
    c.addPass(new T.OutputPass()); if (!q.msaa) c.addPass(new T.SMAAPass(w, h)); else if (q.gtao) c.addPass(new Bordes(w, h));
  }

  /** Compila lo que haya en la escena, a la vista o no, para la misma salida en la que se dibuja: si no, se compila todo dos veces. */
  async compilar(ms) {
    const r = this.r, o = []; this.esc.traverse(x => { if (!x.visible) { o.push(x); x.visible = true; } }); let p; const H = this.huecoG ??= Object.assign(new T.Mesh(new T.BufferGeometry(), this.matCiudadH), { frustumCulled: false }); H.receiveShadow = H.castShadow = true; this.esc.add(H);
    try { r.setRenderTarget(this.comp.renderTarget1); p = r.compileAsync(this.esc, this.cam); } catch { } r.setRenderTarget(null); this.esc.remove(H); o.forEach(x => x.visible = false); await Promise.race([p, new Promise(f => setTimeout(f, ms))]).catch(() => { });
  }

  talle(w, h, px) { const d = Math.min(px ?? devicePixelRatio, this.q.px) * (this.escala ?? 1); this.cv.width = Math.max(2, w * d | 0); this.cv.height = Math.max(2, h * d | 0); this.r.setViewport(0, 0, this.cv.width, this.cv.height); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.comp?.setSize(this.cv.width, this.cv.height); this.csm?.updateFrustums(); this.rtR?.setSize(Math.max(2, this.cv.width / (this.q.reflejos || 2) | 0), Math.max(2, this.cv.height / (this.q.reflejos || 2) | 0)); this.ajustarFinal(); }

  // ── Carga ──
  async cargar(avance) {
    const D = 'datos/', q = this.q; let hechos = 0; const tic = () => avance?.(++hechos);
    const js = async f => (await fetch(D + f)).json(), glb = f => bajar(D + f).then(b => this.gl.parseAsync(b, '')).then(g => (tic(), g.scene)).catch(e => { console.warn('falta ' + f, e.message); return new T.Group(); });
    this.csm = new T.CSM({ maxFar: q.lejos, cascades: q.casc, mode: 'practical', parent: this.esc, shadowMapSize: q.sombra, lightDirection: new V3(-1, -1, -1).normalize(), camera: this.cam, lightMargin: 160, lightNear: 1, lightFar: 900 });
    this.csm.fade = true; this.csm.lights.forEach(l => { l.shadow.bias = -.00018; l.shadow.normalBias = .035; });
    const [fj, sj, cj, cielos, kj] = await Promise.all([js('fachadas.json'), js('suelos.json'), js('carteles.json').catch(() => null), js('cielos.json'), js('calcos.json').catch(() => null)]); tic();
    this.cielos = { dia: { sol: cielos.dia.sol_direccion_three }, noche: { sol: [cielos.noche.luna_direccion[0], cielos.noche.luna_direccion[2], cielos.noche.luna_direccion[1]] } };
    this.fach = fj; this.suelos = Object.fromEntries(sj.map(s => [s.nombre, s]));
    const nombres = this.capaSuelo = Object.keys(this.suelos), L = q.tex;
    // En un teléfono se carga de a una cosa por vez: todo junto pasa el límite de memoria y el navegador cierra la página.
    const lista = [], pone = f => lista.push(f); if (q.maxT) this.r.capabilities.maxTextureSize = q.maxT;
    // Los carteles de los locales se dibujan acá; van al final, después de las fachadas bajadas.
    const hojas = laminas(L); this.capaCartel = fj.length; this.capaToldo = fj.length + hojas.length - 3; this.capaPubli = this.capaToldo + 2; this.local0 = fj.findIndex(f => f.local === 0); this.locales = fj.filter(f => f.local != null).length;
    fj.forEach(f => { f.color ??= f.archivo; f.mascara ??= f.mascara_vidrio; });
    const ruta = (f, k) => f[k] ? D + (f[k].includes('/') ? f[k] : 'fachadas/' + f[k]) : null;
    const nada = hojas.map(() => null); pone(() => capas([...fj.map(f => ruta(f, 'color')), ...hojas], L, true, tic, [...fj.map(f => ruta(f, 'mascara')), ...nada]).then(t => this.tF = t)); pone(() => capas([...fj.map(f => ruta(f, 'normal')), ...nada], L / 2, false, tic, [...fj.map(f => ruta(f, 'hondo')), ...nada]).then(t => this.tFn = t)); pone(() => capas([...fj.map(f => ruta(f, 'noche')), ...nada], L / 2, true, tic).then(t => this.tFe = t));
    pone(() => capas(nombres.map(n => D + this.suelos[n].color), L, true, tic).then(t => this.tS = t)); pone(() => capas(nombres.map(n => D + this.suelos[n].nra), L / 2, false, tic).then(t => this.tSn = t));
    const tl = new T.TextureLoader(), tex = (f, srgb, rep) => tl.loadAsync(D + f).then(t => { if (srgb) t.colorSpace = T.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; tic(); return t; });
    pone(() => tex('ruido.webp', false, true).then(t => this.tR = t)); pone(() => tex('agua_normal.webp', false, true).then(t => this.tA = t)); pone(() => tex('carteles.webp', true).then(t => this.tC = t).catch(() => this.tC = new T.Texture())); pone(() => tex('calcos.webp', true).then(t => this.tK = t).catch(() => { }));
    this.cartelesJ = cj; this.calcosJ = kj;
    pone(() => glb('colectivo.glb').then(g => this.gBus = g)); pone(() => glb('autos.glb').then(g => this.gAutos = g)); pone(() => glb('arboles.glb').then(g => this.gArb = g)); pone(() => glb('mobiliario.glb').then(g => this.gMob = g)); pone(() => glb('hitos.glb').then(g => this.gHit = g));
    pone(() => this.cargarGente(D).then(tic));
    const pm = new T.PMREMGenerator(this.r), hd = new T.HDRLoader();
    const hdr = async f => { const x = hd.parse(await bajar(D + f)), t = new T.DataTexture(x.data, x.width, x.height, T.RGBAFormat, x.type); t.colorSpace = T.LinearSRGBColorSpace; t.minFilter = t.magFilter = T.LinearFilter; t.generateMipmaps = false; t.flipY = true; t.needsUpdate = true; t.mapping = T.EquirectangularReflectionMapping; tic(); return t; };
    pone(() => hdr('cielo_dia.hdr').then(t => { this.envD = pm.fromEquirectangular(t).texture; this.fonD = t; })); pone(() => hdr('cielo_noche.hdr').then(t => { this.envN = pm.fromEquirectangular(t).texture; this.fonN = t; }));
    pone(() => tex('cielo_dia.webp', true).then(t => { this.cieloVis = t; }).catch(() => { }));
    pone(() => tex('cielo_noche.webp', true).then(t => { this.cieloVisN = t; }).catch(() => { }));
    if (q.deAUno) for (const f of lista) await f(); else await Promise.all(lista.map(f => f())); pm.dispose();
    this.materiales(); this.armarBus(); this.cabina = new Cabina(this); this.armarAutos(); this.rotulos = new Carteles(this); this.vidrieras = new Vidrieras(this); this.frentes = new Frentes(this); this.balcones = new Balcones(this); this.veredaC = new Vereda(this); this.pastoC = new Pasto(this); this.manchas = new Manchas(this); this.entorno = this.q.cubo ? new Entorno(this, this.q.cubo) : null; this.TramBondi = TramBondi; this.armarGente(); this.armarChicos(); this.clima = new Clima(this); this.lluvia = new Lluvia(this); this.escena = new Escena(this);
    this.u.tReflejo.value = this.tR; this.u.uRuido.value = this.tR;
  }

  /** Una vez que están en la placa, las copias en memoria sobran. */
  soltar() {
    const G = new Map(), suma = t => { if (!t?.isTexture || !t.source) return; if (!G.has(t.source)) G.set(t.source, new Set()); G.get(t.source).add(t); }, mira = o => o?.traverse?.(x => { for (const m of [].concat(x.material ?? [])) { for (const k in m) suma(m[k]); } });
    [this.esc, this.gBus, this.gAutos, this.gArb, this.gMob, this.gHit].forEach(mira); for (const k in this) suma(this[k]); for (const k in this.u) suma(this.u[k]?.value);
    for (const [s, l] of G) { const d = s.data; if (!d || ![...l].every(t => this.r.properties.get(t).__webglTexture)) continue; if (d instanceof ImageBitmap) { s.data = { width: d.width, height: d.height }; d.close(); } else if (d instanceof HTMLImageElement) s.data = { width: d.naturalWidth, height: d.naturalHeight }; else if ([this.tF, this.tFn, this.tFe, this.tS, this.tSn].some(t => t?.source === s)) s.data = { data: null, width: d.width, height: d.height, depth: d.depth }; }
  }
  /** Edificios y suelos quedan solo en la placa. Lo demás no: los monumentos y muebles se vuelven a usar al cambiar de barrio. */
  aliviar(de = this.mapa) { const suelos = new Set(Object.values(this.ms ?? {})), suelta = function () { this.array = new this.array.constructor(0); }; de.traverse(o => { if (o.material !== this.matCiudad && !suelos.has(o.material)) return; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); for (const a of [...Object.values(g.attributes), g.index]) if (a?.isBufferAttribute && a.usage === T.StaticDrawUsage && a.array.length > 3000) a.onUpload(suelta); }); }

  materiales() {
    const S = this.capaSuelo, idx = n => Math.max(0, S.indexOf(n)), met = S.map(n => this.suelos[n].metros ?? this.suelos[n] ?? 2);
    // Relieve de cerca, solo en alta y ultra: las juntas quedan atrás de la piedra al mirar en ángulo. La altura sale del color, que en las juntas es oscuro.
    const hundir = (capa, prof, lo, hi) => this.q.gtao ? `{ vec3 v_=vWP-cameraPosition; float l_=length(v_); if(l_<12.){ vec2 dp=vec2(v_.x,-v_.z)/max(-v_.y,.22*l_)*${prof}*smoothstep(12.,7.,l_); vec2 q_=p; float h_=1.; for(int i=0;i<7;i++){ float c_=smoothstep(${lo},${hi},textureLod(tS,vec3(q_/uMet[int(${capa})],${capa}),l_*.22).g); if(c_>=h_) break; h_-=.142; q_=p+dp*(1.-h_); } p=q_; } }` : '';
    const comunes = { tS: { value: this.tS }, tSn: { value: this.tSn }, tR: { value: this.tR }, uMet: { value: met } };
    const NS = S.length, defS = `uniform sampler2DArray tS,tSn; uniform sampler2D tR; uniform float uMet[${NS}]; precision highp sampler2DArray;
      vec4 sinRepetir(sampler2DArray t,vec2 uv,float c,float k){ vec4 a=texture(t,vec3(uv,c)); vec4 b=texture(t,vec3(vec2(uv.y,-uv.x)*.73+vec2(.37,.61),c)); return mix(a,b,smoothstep(.38,.62,k)); }`;
    // Suelo: un solo material con la capa elegida por malla y colores por posición en el mundo.
    this.matSuelo = (tipo, opc = {}) => {
      const m = new T.MeshStandardMaterial({ roughness: 1, metalness: 0, ...opc.mat });
      return this.vestir(m, { claves: 'suelo' + tipo, extra: s => {
        Object.assign(s.uniforms, comunes, { tK: { value: this.tK ?? this.tR } }); if (tipo === 'baldosas') s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 dat; attribute float anV; varying vec4 vDat; varying float vAn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDat=dat; vAn=anV;');
        s.fragmentShader = s.fragmentShader.replace('void main() {', defS + `uniform sampler2D tK,tReflejo; uniform mat4 uMatR; uniform float uReflejo; ${tipo === 'baldosas' ? 'varying vec4 vDat; varying float vAn;' : ''} vec3 nTS; float rug, charco;
          // Ondas de las gotas en los charcos.
          vec2 ondas(vec2 p){ vec2 s=vec2(0.); for(int i=0;i<2;i++){ vec2 q=p*(i==0?1.9:3.1)+float(i)*17.3, h=hash2(floor(q)), d=fract(q)-.5-(h-.5)*.5; float t=fract(uT*1.25+h.x+h.y), r=length(d), e=r-t*.45; s+=d/max(r,.001)*sin(e*46.)*exp(-abs(e)*20.)*(1.-t); } return s; }
          void main() {`).replace('#include <map_fragment>', `
          { vec2 p=vec2(vWP.x,-vWP.z); vec4 r1=texture2D(tR,p/37.), r2=texture2D(tR,p/7.3+.3), r3=texture2D(tR,p/143.); vec4 a,n; vec3 c; float hoyo=0.;
          ${{
            asfalto: `float A=${idx('asfalto_a')}., B=${idx('asfalto_b')}.; float k=smoothstep(.46,.60,r3.g*.6+r1.r*.4);
              a=mix(sinRepetir(tS,p/uMet[int(A)],A,r1.g),sinRepetir(tS,p/uMet[int(B)],B,r1.b),k); n=mix(sinRepetir(tSn,p/uMet[int(A)],A,r1.g),sinRepetir(tSn,p/uMet[int(B)],B,r1.b),k);
              c=a.rgb*(.80+.42*r1.r)*(.9+.2*r2.g); c=mix(c,c*.72,smoothstep(.55,.8,r3.r)); rug=n.b*mix(1.,.72,smoothstep(.55,.75,r1.b));`,
            empedrado: `float A=${idx('empedrado')}.; vec2 p0=p; ${hundir('A', '.045', '.04', '.30')} a=textureGrad(tS,vec3(p/uMet[int(A)],A),dFdx(p0)/uMet[int(A)],dFdy(p0)/uMet[int(A)]); n=texture(tSn,vec3(p/uMet[int(A)],A)); c=a.rgb*(.72+.5*r1.r); rug=n.b*.92;`,
            vereda: `float A=${idx('vereda_vainilla')}., B=${idx('vereda_64panes')}.; vec2 blq=floor(p/61.+r3.rg*.02); float k=step(.55,hash2(blq).x);
              a=mix(texture(tS,vec3(p/uMet[int(A)],A)),texture(tS,vec3(p/uMet[int(B)],B)),k); n=mix(texture(tSn,vec3(p/uMet[int(A)],A)),texture(tSn,vec3(p/uMet[int(B)],B)),k);
              // Cuando una baldosa ocupa pocos píxeles, el dibujo y el relieve se apagan hacia su promedio: si no, vibran.
              { float pie=max(length(dFdx(p)),length(dFdy(p))), q=smoothstep(.014,.060,pie); a.rgb=mix(a.rgb,mix(textureLod(tS,vec3(p/uMet[int(A)],A),7.).rgb,textureLod(tS,vec3(p/uMet[int(B)],B),7.).rgb,k),q*.9); n=mix(n,vec4(.5,.5,n.b,n.a),smoothstep(.006,.024,pie)); }
              c=a.rgb*1.75*(.74+.46*r1.r)*(.86+.28*r2.b); c=mix(c,c*vec3(.74,.72,.70),smoothstep(.58,.74,r1.g)); rug=n.b;`,
            baldosas: `// Un tipo por frente: 1 nueve panes, 2 loseta, 3 cemento alisado, 4 granito; 5 y 6, rampa.
              int t_=int(vDat.z+.5); vec2 q=vDat.xy; vec2 hs=hash2(vec2(vDat.w,vDat.w*.37)); float A=t_==4?${idx('cordon_granito')}.:${idx('hormigon')}.; a=texture(tS,vec3(p/uMet[int(A)]*(t_==4?1.4:1.),A)); n=texture(tSn,vec3(p/uMet[int(A)],A)); if(t_==4) n=vec4(.5,.5,.62,1.);
              vec2 ta=t_==1?vec2(.2):t_==2?vec2(.6,.4):t_==3?vec2(1.5,1.2):t_==4?vec2(.6,.3):vec2(.3); if(t_==2||t_==4) q.x+=step(.5,fract(q.y/ta.y*.5))*ta.x*.5; vec2 i_=floor(q/ta), f_=fract(q/ta), hb=hash2(i_+vDat.w); float pie=max(length(dFdx(p)),length(dFdy(p))), lej=smoothstep(.10,.02,pie);
              vec3 to=t_==1?(hs.x<.35?vec3(1.02,.90,.66):hs.x<.6?vec3(.92,.58,.46):vec3(.86,.85,.82)):t_==2?mix(vec3(.80,.80,.78),vec3(.98,.93,.84),hs.y):t_==4?mix(vec3(.92,.90,.90),vec3(1.08,.96,.92),hs.y):t_>4?vec3(.95,.93,.88):vec3(.92,.91,.88);
              vec2 b_=abs(f_-.5)*ta; vec2 m_=ta*.5-b_; float ju=1.-smoothstep(.0035,.0035+max(.003,pie),min(m_.x,m_.y)); vec2 in_=(f_-.5)*ta;
              if(t_==1){ vec2 g3=abs(fract(f_*3.)-.5)*ta/3.; float gr=1.-smoothstep(.002,.006+pie,ta.x/6.-max(g3.x,g3.y)); ju=max(ju,gr*.7); }
              c=a.rgb*to*2.05*(1.+(hb.x-.5)*(t_==3?.05:.16)*lej)*(.80+.34*r1.r)*(.9+.2*r2.b); rug=mix(n.b,.5,.3); n.xy=mix(n.xy,vec2(.5),.35);
              // Rota, hundida o con un remiendo de cemento.
              if(t_<5){ vec2 k=floor(q/vec2(2.7,1.6)), hk=hash2(k+vDat.w*1.7); if(hk.x<.09){ vec2 w=(fract(q/vec2(2.7,1.6))-.5)*vec2(2.7,1.6)+(r2.rg-.5)*.18; float d=min(.35+hk.y*.7-abs(w.x),.25+hk.y*.4-abs(w.y)), en=smoothstep(-.01,.02,d); c=mix(c,vec3(.33,.325,.31)*(.8+.4*r2.g),en); ju*=1.-en; c*=1.-.4*smoothstep(.03,0.,abs(d)); } else if(hb.y>.975&&t_!=3){ c*=hb.x<.5?.45:1.18; n.xy+=(hb-.5)*.16; } }
              c*=1.-.55*ju*mix(.45,1.,lej);
              if(t_==5){ vec2 d_=fract(p/.066)-.5; float bo=smoothstep(.34,.22,length(d_)); c=mix(vec3(.60,.42,.06),vec3(.74,.55,.12),bo*lej)*(.7+.5*r2.r); rug=.7; } else if(t_==6) c=vec3(.40,.395,.375)*(.75+.4*r2.r);
              // Humedad contra la pared, mugre contra el cordón y el medio pulido de tanto pasar.
              if(t_<5){ float u_=vDat.y, v_=vAn-vDat.y; c*=mix(.62,1.,smoothstep(0.,.5,u_+(r2.g-.5)*.5))*mix(.78,1.,smoothstep(0.,.6,v_+(r2.r-.5)*.5)); float me=smoothstep(.5,1.3,u_)*smoothstep(.7,1.5,v_); c*=mix(1.,1.07,me); rug*=mix(1.,.86,me); }`,
            pasto: `float A=${idx('cesped')}., B=${idx('tierra')}.; float k=smoothstep(.62,.72,r1.r*.6+r2.r*.4); a=mix(sinRepetir(tS,p/uMet[int(A)],A,r1.g),texture(tS,vec3(p/uMet[int(B)],B)),k); n=mix(texture(tSn,vec3(p/uMet[int(A)],A)),texture(tSn,vec3(p/uMet[int(B)],B)),k); c=a.rgb*(.75+.5*r1.b); rug=1.;`,
            plazoleta: `float A=${idx('hormigon')}., B=${idx('ladrillo')}.; a=sinRepetir(tS,p/uMet[int(A)],A,r1.g); n=texture(tSn,vec3(p/uMet[int(A)],A)); c=a.rgb*(.8+.4*r1.r); rug=n.b;`,
            cordon: `float A=${idx('cordon_granito')}.; a=texture(tS,vec3(p/uMet[int(A)]+vWP.y,A)); n=vec4(.5,.5,.8,1.); c=a.rgb*(.75+.45*r2.r); rug=.85;`,
            pintura: `{ vec2 g=p/13., i=floor(g), h=hash2(i+91.), h2=hash2(i+17.); if(h.x<.20&&length((fract(g)-.5-(h2-.5)*.5)*13.*vec2(1.,.62+.5*h.y))-(.35+h.y*.95)+(r2.r-.5)*.9+(texture2D(tR,p/1.9).g-.5)*.34<.05) discard; } c=diffuseColor.rgb*(.8+.3*r2.r); float gast=smoothstep(.30,.52,r2.g*.55+r1.b*.25+texture2D(tR,p/1.9).r*.28); if(gast<.2) discard; n=vec4(.5,.5,.6,1.); rug=.62;`,
          }[tipo]}
          ${{
            asfalto: `float ld=length(vWP-cameraPosition), cerca=smoothstep(60.,18.,ld);
              // Bacheo viejo: rectángulos de otro tono con el borde sellado con brea.
              { vec2 g=p/8.5, i=floor(g), h=hash2(i), h2=hash2(i+41.); if(h.x<.34){ vec2 q=(fract(g)-.5-(h2-.5)*.35)*8.5; float an=(h.y-.5)*.16, ca=cos(an), sa=sin(an); q=vec2(ca*q.x+sa*q.y,-sa*q.x+ca*q.y)+(r2.rg-.5)*.16; vec2 m=vec2(.55+h2.x*1.5,.45+h2.y*1.0)-abs(q); float d=min(m.x,m.y); float en=smoothstep(-.02,.03,d); float bo=en*smoothstep(.10,.045,d); c=mix(c,c*mix(.58,1.20,step(.55,h2.x)),en*.85); c=mix(c,vec3(.018),bo*.75); rug=mix(rug,rug*.72,bo); n.xy=mix(n.xy,mix(n.xy,vec2(.5),.45),en); } }
              // Grietas selladas y huellas pulidas.
              { float e=abs(texture2D(tR,p/19.+.13).g-.5+(r2.b-.5)*.10); float gr=smoothstep(.010,.004,e)*smoothstep(.60,.72,r3.b+r1.b*.25)*cerca; c=mix(c,vec3(.02),gr*.5); rug=mix(rug,.55,gr); }
              // Peladuras: el asfalto se fue y abajo sigue estando el adoquín de siempre. Algunas ya son bache.
              { vec2 g=p/13., i=floor(g), h=hash2(i+91.), h2=hash2(i+17.); if(h.x<.20){ float d=length((fract(g)-.5-(h2-.5)*.5)*13.*vec2(1.,.62+.5*h.y))-(.35+h.y*.95)+(r2.r-.5)*.9+(texture2D(tR,p/1.9).g-.5)*.34; if(d<.16){ float ad=smoothstep(.0,-.05,d), C=${idx('empedrado')}.; vec4 e=texture(tS,vec3(p/uMet[int(C)],C)), en=texture(tSn,vec3(p/uMet[int(C)],C)); c=mix(c,vec3(.016),smoothstep(.16,.03,abs(d-.01))*.72); c=mix(c,e.rgb*(.42+.3*r1.r),ad); n=mix(n,en,ad); rug=mix(rug,en.b,ad); hoyo=ad*step(.5,h2.y); } } }
              // Aceite, sobre todo donde los autos esperan.
              { vec2 g=p/3.1, i=floor(g), h=hash2(i+7.); float d=length((fract(g)-.5-(h-.5)*.6)*3.1+(r2.gb-.5)*.5); float ac=smoothstep(.34*h.y+.10,.02,d)*step(h.x,.20); c*=1.-.62*ac; rug=mix(rug,.42,ac*.7); }`,
            vereda: `float ld=length(vWP-cameraPosition), cerca=smoothstep(46.,14.,ld);
              // Baldosas cambiadas, flojas o que faltan, y chicles pisados.
              { vec2 i=floor(p/.4), h=hash2(i); float mas=step(.5,r3.r); c*=1.+(h.y-.5)*.11*cerca; if(h.x>.988-.012*mas){ float fa=step(.5,h.y); vec2 b=abs(fract(p/.4)-.5); float ad=smoothstep(.49,.46,max(b.x,b.y)); c=mix(c,mix(c*1.5+.03,vec3(.10,.09,.08)*(.6+.8*r2.r),fa),ad*.85*cerca); n.xy=mix(n.xy,vec2(.5),ad*fa*.8); rug=mix(rug,1.,fa*ad); }
                vec2 g=p/.9, k=floor(g), w=hash2(k+3.); float ch=smoothstep(.030,.018,length((fract(g)-.5-(w-.5)*.8)*.9))*step(.62,w.x); c*=1.-.5*ch*cerca; }
              c*=mix(1.,.80,smoothstep(.45,.75,texture2D(tR,p/2.7).r)*.8);`,
            cordon: `// Pintura amarilla gastada en los tramos donde no se estaciona.
              { vec2 i=floor(p/23.); float am=step(.66,hash2(i).x)*smoothstep(.30,.50,r2.g*.6+r1.r*.4); c=mix(c,vec3(.62,.42,.05)*(.7+.5*r2.r),am*.8); }`,
          }[tipo] ?? ''}
          ${tipo === 'asfalto' || tipo === 'vereda' || tipo === 'baldosas' || tipo === 'pasto' ? `// Hojas secas y papelitos, más juntos cerca del cordón y en la sombra de los árboles.
          { float lh=length(vWP-cameraPosition); if(lh<34.){ float de=smoothstep(.44,.70,texture2D(tR,p/13.+.7).b)*${tipo === 'asfalto' ? '.38' : '.85'}; for(int z=0;z<2;z++){ vec2 g=p/(z==0?.42:.31)+float(z)*9.7, i=floor(g), h=hash2(i+float(z)*13.), h2=hash2(i.yx+5.); if(h.x<de*.55){ vec2 q=(fract(g)-.5-(h2-.5)*.55)*(z==0?.42:.31); float an=h.y*6.28, ca=cos(an), sa=sin(an); q=vec2(ca*q.x+sa*q.y,-sa*q.x+ca*q.y); bool papel=h2.y>.93; float d=papel?max(abs(q.x)/.045,abs(q.y)/.032):length(vec2(q.x/.055,q.y/(.024*(1.-.5*abs(q.x)/.055)+.001))); float ho=smoothstep(1.05,.85,d)*smoothstep(34.,22.,lh); vec3 k=papel?vec3(.72,.70,.64):mix(vec3(.34,.20,.05),mix(vec3(.55,.40,.07),vec3(.20,.24,.05),step(.6,h2.x)),h2.y); c=mix(c,k*(.75+.5*r2.g),ho*.92); c*=1.-.35*smoothstep(1.7,1.,d)*(1.-ho); } } } }` : ''}
          float uMj=uMojado${tipo === 'vereda' || tipo === 'baldosas' || tipo === 'plazoleta' ? '*mix(.25,1.,alAire(vWP.xz))' : ''}; charco=0.; if(uMj>0.){ charco=smoothstep(.50,.63,r1.g*.62+r2.b*.38)*uMj*${({ asfalto: '1.', empedrado: '.75', vereda: '.4', baldosas: '.4', plazoleta: '.6', pintura: '.8' })[tipo] ?? '0.'}; charco=max(charco,hoyo*smoothstep(.1,.6,uMj)); c*=mix(1.,.60,uMj); c*=mix(1.,.62,charco); rug=mix(rug,max(rug*.45,.20),uMj); rug=mix(rug,.04,charco); n.xy=mix(n.xy,vec2(.5),max(charco*.97,uMj*.45)); }
          ${tipo === 'pintura' ? 'diffuseColor.rgb*=mix(1.,.8,uMojado);' : 'diffuseColor.rgb*=c;'} nTS=vec3((n.xy*2.-1.)*${opc.rel ?? '1.'},1.); if(uLluvia>0.&&charco>.05){ float l=length(vWP-cameraPosition); if(l<24.) nTS.xy+=ondas(p)*charco*uLluvia*.13*pow(1.-l/24.,1.5); } }
          ${tipo === 'pintura' ? '{vec2 p=vec2(vWP.x,-vWP.z); diffuseColor.rgb*=.85+.3*texture2D(tR,p/5.).r;}' : ''}`)
          .replace('#include <opaque_fragment>', opc.canto || tipo === 'pasto' ? '#include <opaque_fragment>' : `
          if(uReflejo>0.&&uMojado>.5){ vec4 pr=uMatR*vec4(vWP,1.); vec2 q=pr.xy/pr.w+nTS.xy*vec2(.035,.06); vec3 v_=normalize(cameraPosition-vWP); float ab=mix(.052,.006,charco), pe_=0.; vec3 rf=vec3(0.); for(int i=0;i<7;i++){ float t_=float(i-3)/3., g_=exp(-t_*t_*1.6); rf+=min(texture2D(tReflejo,q+vec2((hash2(gl_FragCoord.xy+float(i)*7.).x-.5)*ab*.14,t_*ab*1.9)).rgb,vec3(9.))*g_; pe_+=g_; } rf/=pe_;
            float fr=.04+.96*pow(1.-max(v_.y,0.),4.); outgoingLight=mix(outgoingLight,rf,clamp(fr*mix(.42,1.25,charco)*(1.+.7*uNoche),0.,.88)*uReflejo); }
          #include <opaque_fragment>`)
          .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(rug,.05,1.);')
          .replace('#include <normal_fragment_maps>', opc.canto ? '' : 'normal=normalize((viewMatrix*vec4(normalize(vec3(nTS.x,1.1,-nTS.y)),0.)).xyz);');
      } });
    };
    // Fachadas.
    const nf = this.fach.length, rev = idx('revoque'), mem = idx('membrana_aluminio');
    const fachada = s => {
      const gan = Array.from({ length: 64 }, (_, i) => Math.min(3.2, Math.max(.9, .34 / (capas.media?.[i] ?? .34)))); for (let i = this.local0; i < 64; i++) gan[i] = 1; const tam = Array.from({ length: 64 }, (_, i) => new T.Vector2(this.fach[i]?.ancho_m ?? 6, this.fach[i]?.alto_m ?? 4.2)); Object.assign(s.uniforms, comunes, { uTam: { value: tam }, uMed: { value: Array.from({ length: 64 }, (_, i) => this.fach[i]?.tipo === 'medianera' ? 1 : 0) }, uGan: { value: gan }, uMez: { value: Array.from({ length: 64 }, (_, i) => { const f = this.fach[i], q = { francesa_a: [1, 2], francesa_b: [1, 2], racionalista: [0, 1], racionalista_deco: [0, 1], balcon_corrido: [1, 1], ladrillo_a_la_vista: [1, 1], torre_vidriada: [1, 1], ladrillo_galpon: [1, 1], oficinas: [1, 1], moderno_vidrio: [1, 1], hormigon_y_verde: [1, 1] }[f?.nombre] ?? [0, 0]; return new V3(f?.vanos || 1, ...q); }) }, tF: { value: this.tF }, tFn: { value: this.tFn }, tFe: { value: this.tFe } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float capa; attribute vec4 tinte; attribute vec2 uvF; varying vec2 vF; varying vec3 vTin; flat varying float vCap; flat varying float vAb; flat varying float vSe; uniform float uNoche;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=uvF; vTin=tinte.rgb; vCap=capa; vSe=tinte.a*255.; vAb=tinte.a<.2?0.:tinte.a<.7?(uNoche>.5?0.:1.):1.;');
      s.fragmentShader = s.fragmentShader.replace('void main() {', defS + `uniform sampler2DArray tF,tFn,tFe; uniform float uGan[64]; uniform vec2 uTam[64]; uniform float uMed[64]; uniform vec3 uMez[64]; varying vec2 vF; varying vec3 vTin; flat varying float vCap; flat varying float vAb; flat varying float vSe; vec3 nTS; float rug, vid, chapa=0.;
        void main() {`).replace('#include <map_fragment>', `
        vec4 fA,fN; vec3 fE=vec3(0.); vid=0.; vec2 gx=dFdx(vF), gy=dFdy(vF);
        { vec2 q=vec2(vWP.x+vWP.z,vWP.y); vec4 r1=texture2D(tR,q/23.), r2=texture2D(tR,q/5.1);
          if(vCap>${this.local0}.-.5&&vCap<${this.capaCartel}.-.5){
            // Local: lo de adentro tiene fondo. Se avanza por el rayo de la vista hasta dar con algo, usando la profundidad que trae el render.
            vec2 uv=vF; fA=texture(tF,vec3(vF,vCap)); fN=texture(tFn,vec3(vF,vCap)); vid=smoothstep(.35,.65,fA.a);
            // Cerrado: persiana baja, de chapa acanalada, con pintura gastada y a veces una pintada.
            if(vAb<.5&&abs(vF.x-.5)<.456&&vF.y<.69){ vid=0.; chapa=1.; vec2 h_=hash2(floor(vWP.xz/90.+.5)+floor(vTin.xy*255.+.5)+floor(vTin.zz*255.+.5)*.37), h3=hash2(floor(vTin.yz*255.+.5)+h_*9.); float y_=vF.y*4.2, lis=y_/.085, fl=fract(lis), fin_=clamp(1.-abs(gx.y+gy.y)*69.,0.,1.); vec3 cp=h_.x<.38?vec3(.42,.44,.45):h_.x<.55?vec3(.20,.23,.25):h_.x<.7?vec3(.05,.13,.085):h_.x<.84?vec3(.55,.53,.47):h_.x<.93?vec3(.06,.12,.20):vec3(.26,.045,.035);
              cp*=.78+.36*r2.g; cp=mix(cp,vec3(.20,.10,.05),smoothstep(.60,.80,r1.b*.55+r2.r*.45)*.6*smoothstep(1.6,.1,y_)); cp*=mix(1.,.62+.5*smoothstep(0.,.35,fl)*(1.-.55*smoothstep(.75,1.,fl)),fin_); float g_=floor(h3.x*8.); vec2 up=vec2((vF.x-.044)/.912,(vF.y-.13)/.56); if(h3.y<.46&&up.y>0.&&up.y<1.){ vec2 es=vec2(.548,.446); vec3 pi=textureGrad(tF,vec3((up+vec2(mod(g_,2.),3.-floor(g_/2.)))*vec2(.5,.25),${this.capaToldo + 1}.),gx*es,gy*es).rgb; cp=mix(cp,pi*.8,smoothstep(.02,.10,max(pi.r,max(pi.g,pi.b)))*.9*(.75+.35*r2.b)*mix(1.,.75+.25*step(.12,fl),fin_)); }
              fA.rgb=cp; fN=vec4(.5,.5+(fl<.5?.16:-.16)*fin_,.55,1.); }
            else fA.rgb*=mix(vTin*vTin,vec3(1.),vid); vec3 col=fA.rgb; vec3 d=vWP-cameraPosition; float l=length(d); d/=l; float tapa=1.;
            if(vid>.01&&l<${this.q.hondo ?? 48}.){ vec3 n=normalize(cross(dFdx(vWP),dFdy(vWP))); if(dot(d,n)>0.) n=-n; vec3 t=vec3(n.z,0.,-n.x); vec2 s=vec2(dot(d,t)/uTam[int(vCap+.5)].x,d.y/uTam[int(vCap+.5)].y)/max(-dot(d,n),.34)*2.3; float z=0.,h=0.,z0=0.; vec2 b=vec2(floor(vF.x+.0001),0.);
              // Adelante de la vidriera no hay nada: se arranca del vidrio y se frena en lo primero que aparece. Las cosas tienen medio metro de espesor: si el rayo pasa por atrás, sigue.
              #define HON(k) textureLod(tFn,vec3(clamp(vF+s*(k)-b,vec2(.03,.05),vec2(.97,.68))+b,vCap),0.).a
              for(int i=0;i<16;i++){ z0=z; z+=.0625; h=HON(z); if(z>=h&&(z<h+.14||h>.8)) break; }
              for(int i=0;i<5;i++){ float m=(z0+z)*.5; { float hm=HON(m); if(m>=hm&&(m<hm+.14||hm>.8)) z=m; else z0=m; } } h=HON(z);
              uv=vF+s*z-b; float fu=max(max(.03-uv.x,uv.x-.97),max(.05-uv.y,uv.y-.68)); tapa=mix(1.,.62,smoothstep(0.,.06,fu))*mix(1.,.72,smoothstep(.06,.25,z-h)); uv=clamp(uv,vec2(.03,.05),vec2(.97,.68))+b;
              // Si cayó justo atrás de un marco, toma lo que hay al lado.
              if(textureLod(tF,vec3(uv,vCap),1.).a<.7){ float g=.022; if(textureLod(tF,vec3(uv+vec2(g,0.),vCap),1.).a>.7) uv.x+=g; else if(textureLod(tF,vec3(uv-vec2(g,0.),vCap),1.).a>.7) uv.x-=g; else if(textureLod(tF,vec3(uv-vec2(0.,.03),vCap),1.).a>.7) uv.y-=.03; else uv.y+=.04; }
              col=mix(col,textureLod(tF,vec3(uv,vCap),max(.4,l*.045)+fu*40.).rgb,smoothstep(${this.q.hondo ?? 48}.,${(this.q.hondo ?? 48) * .7 | 0}.,l)); }
            fE=col*tapa*vid*mix(.50,.66,uNoche); fA.rgb=mix(fA.rgb*mix(.90+.2*r1.r,1.,chapa),vec3(.03),vid); }
          else if(vCap>${this.capaPubli}.-.5&&vCap<59.5){
            // Publicidad vieja pintada en la medianera: lavada por el sol y saltada.
            float g_=r1.g*.5+texture2D(tR,q/2.3).r*.5+.16*texture2D(tR,vec2(q.x/1.7,q.y/23.)).b; if(g_>.66) discard; fA=texture(tF,vec3(vF,vCap)); fA.rgb=mix(vec3(dot(fA.rgb,vec3(.33))),fA.rgb,.72)*mix(1.,.62,smoothstep(.50,.66,g_))*.82+.03; fN=vec4(.5,.5,.92,1.); }
          else if(vCap>${this.capaCartel}.-.5&&vCap<59.5){ fA=texture(tF,vec3(vF,vCap)); fN=vec4(.5,.5,.6,1.); if(vCap<${this.capaToldo}.-.5) fE=fA.rgb*uNoche*mix(.46,.20,dot(fA.rgb,vec3(.33)))*vAb; else fE=fA.rgb*.05*(1.-uNoche); fA.rgb*=.92+.12*r2.g; }
          else if(vCap<59.5){ vec2 uv=vF; vec3 mz=uMez[int(vCap+.5)];
            // Cada ventana sale de otra parte de la lámina: distinta persiana, cortina o aire en cada piso y en cada casa.
            if(mz.y+mz.z>0.){ vec2 re=vec2(mz.x,3.), g_=vF*re, ce=floor(g_), ha=hash2(ce*1.31+vSe*.731+vCap); float co=mz.y>.5?floor(ha.x*mz.x):ce.x, fi=mod(ce.y,3.); fi=mz.z>1.5?(abs(fi-1.)<.5?1.:ha.y<.5?0.:2.):floor(ha.y*3.); uv=(vec2(co,fi)+fract(g_))/re; }
            fA=textureGrad(tF,vec3(uv,vCap),gx,gy); fN=textureGrad(tFn,vec3(uv,vCap),gx,gy); vid=fA.a; vec2 id=floor(vF*vec2(4.,3.)), hv=hash2(id+vSe*.37), hw=hash2(id*1.7+vSe*.53+9.); float h=hv.x;
            // De noche hay gente que no está. Cada ventana prendida tiene su lámpara: cálida, fría o el azul de la tele; y su cortina.
            { vec3 lam=hv.y<.62?vec3(1.18,.80,.46):hv.y<.9?vec3(.92,.97,1.04):vec3(.42,.66,1.25)*(.75+.25*sin(uT*(3.+h*5.)+h*40.)); float cor=hw.y<.5?1.:mix(.35,.75,smoothstep(.2,.8,abs(fract(vF.x*4.)-.5)*2.)); fE=textureGrad(tFe,vec3(uv,vCap),gx,gy).rgb*lam*(.16+.95*h*h)*cor*step(hw.x,.60)*uNoche; } vec3 t=mix(vTin,vec3(1.),vid); fA.rgb*=t*t*mix(uGan[int(vCap+.5)],1.,vid); fA.rgb*=mix(1.,(.93+.13*r1.r)*(.97+.06*r2.g),1.-vid);
            // Hollín que baja desde arriba y humedad al pie.
            float chor=texture2D(tR,vec2(q.x/3.1,vWP.y/46.)).b; if(vCap>${this.fach.findIndex(f => f.tipo === 'medianera')}.-.5&&uMed[int(vCap+.5)]>.5){ vec4 r4=texture2D(tR,q/61.+.2); fA.rgb*=mix(vec3(.62,.60,.57),vec3(.90,.84,.74),r4.r*.7+r1.b*.3)*(.80+.34*texture2D(tR,vec2(q.x/1.3,vWP.y/21.)).g); } fA.rgb*=1.-.09*smoothstep(.55,.9,chor)*(1.-vid); fA.rgb*=mix(.88,1.,smoothstep(0.,1.6,vWP.y+r2.r)); }
          else { float c=vCap>62.5?${mem}.:vCap<61.5?${idx('asfalto_a')}.:${rev}.; fA=texture(tS,vec3(vF*4./uMet[int(c)],c)); fN=texture(tSn,vec3(vF*4./uMet[int(c)],c)); fA.rgb=mix(vec3(dot(fA.rgb,vec3(.33))),fA.rgb,.5)*vTin*vTin*(.95+.12*r1.r)*(c>${mem}.-.5&&c<${mem}.+.5?1.:1.35); }
          diffuseColor.rgb*=fA.rgb; nTS=vec3(fN.xy*2.-1.,1.); rug=mix(fN.b,.05+.16*smoothstep(.45,.85,texture2D(tR,q/1.7).g),vid); }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(rug,.04,1.);')
        .replace('#include <normal_fragment_maps>', `{ vec3 nw=inverseTransformDirection(normal,viewMatrix); if(abs(nw.y)<.7){ vec3 t=normalize(cross(vec3(0.,1.,0.),nw)); nw=normalize(t*nTS.x+vec3(0.,1.,0.)*nTS.y+nw*1.05); } normal=normalize((viewMatrix*vec4(nw,0.)).xyz); }`)
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=fE*2.6;')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor=mix(material.specularColor,vec3(.09),vid); material.diffuseColor*=mix(1.,.55,vid);');
    };
    // Dos copias: la común y la que se deshace cuando tapa al colectivo. La segunda se usa solo en la cuadra que molesta.
    [this.matCiudad, this.matCiudadH] = ['ciudad', 'ciudadh'].map(claves => this.vestir(new T.MeshStandardMaterial({ roughness: 1, metalness: 0, vertexColors: false, side: T.DoubleSide, shadowSide: T.DoubleSide }), { claves, extra: fachada }));
    // Agua del Riachuelo y los diques.
    this.matAgua = this.vestir(new T.MeshStandardMaterial({ color: 0x2b2a1f, roughness: .12, metalness: 0 }), { claves: 'agua', extra: s => {
      s.uniforms.tA = { value: this.tA };
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform sampler2D tA;\nvoid main() {').replace('#include <normal_fragment_maps>', `{ vec2 p=vWP.xz; vec3 a=texture2D(tA,p/9.+uT*.012).xyz*2.-1., b=texture2D(tA,p/23.-uT*.008).xyz*2.-1.; normal=normalize((viewMatrix*vec4(normalize(vec3((a.x+b.x)*.35,1.,(a.y+b.y)*.35)),0.)).xyz); }`);
    } });
    this.matCartel = this.vestir(new T.MeshStandardMaterial({ map: this.tC, emissiveMap: this.tC, emissive: 0xffffff, emissiveIntensity: 0, roughness: .55, alphaTest: .4, side: T.DoubleSide }), { claves: 'cartel' });
  }

  /** Viste los materiales de un modelo y prende sombras. */
  preparar(g, { dentro = 0, sombra = true, alfa = false } = {}) {
    g.traverse(o => { if (!o.isMesh) return; o.castShadow = sombra; o.receiveShadow = true;
      for (const m of [].concat(o.material)) {
        if (m.map) m.map.anisotropy = 4;
        if (m.transparent || m.alphaTest > 0 || m.alphaMode === 'MASK') { if (alfa || /hoja|leaf|copa|follaje/i.test(m.name) || m.alphaTest > 0) { m.alphaTest = .45; if (!m.userData.t) { m.userData.t = 1; m.color.multiply(new T.Color(.74, .70, .62)); } m.transparent = false; m.side = T.DoubleSide; m.alphaToCoverage = this.q.msaa > 0; } }
        if (/^vidrio/.test(m.name)) { m.transparent = true; m.opacity = Math.min(m.opacity, .32); m.roughness = .04; m.metalness = 0; m.depthWrite = false; o.castShadow = false; o.renderOrder = 5; }
        // Las hojas se mueven con el viento, más arriba que abajo.
        const arb = m.userData.nivel != null ? /_(hojas|lejos|corteza)$/.exec(m.name)?.[1] : null, hoja = arb && arb !== 'corteza', vio = /^jacaranda/.test(m.name); this.vestir(m, { dentro, claves: arb ? arb : 'gl', clave2: hoja ? m.name : '', extra: arb ? s => { fundido(s, m.userData.nivel, this.radArb ??= this.q.ver > 600 ? [38, 120, 520] : [22, 70, 300], this.u.uFunde); if (!hoja) { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + SILUETA); return; } s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT,uLluvia;').replace('#include <begin_vertex>', `#include <begin_vertex>
          vCo=vec3(position.x,position.y-${/^palmera/.test(m.name) ? '7.2' : /^ficus/.test(m.name) ? '4.9' : '7.4'},position.z);${/^palmera/.test(m.name) ? '' : SILUETA}
          #ifdef USE_INSTANCING
          { float f=instanceMatrix[3].x*.7+instanceMatrix[3].z*.5, a=max(transformed.y-1.5,0.)*(.010+.012*uLluvia); transformed.x+=(sin(uT*1.1+f)+.5*sin(uT*2.9+f*1.7+transformed.y*.8))*a; transformed.z+=(cos(uT*.9+f)+.5*sin(uT*3.3+transformed.x*.9))*a*.8; }
          #endif
          #ifdef USE_INSTANCING
          vSem=fract(sin(instanceMatrix[3].x*12.9898+instanceMatrix[3].z*78.233)*43758.5);
          #endif`).replace('#include <common>', '#include <common>\nvarying vec3 vCo; varying float vSem;').replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
          // Normales redondeadas: la copa se ilumina como un volumen y no como láminas sueltas.
          ${arb === 'lejos' ? 'objectNormal=normalize(vec3(position.x,(position.y-6.2)*1.25,position.z)*.9+vec3(0.,1.6,0.));' : `objectNormal=normalize(mix(objectNormal*sign(dot(objectNormal,vec3(position.x,position.y-6.5,position.z))+.001),normalize(vec3(position.x,(position.y-6.2)*1.15,position.z)),.78));`}`);
          s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vCo; varying float vSem;\nvoid main() {').replace('#include <color_fragment>', `#include <color_fragment>
          float hondo=clamp(length(vCo*vec3(1.,1.15,1.))/5.2,0.,1.); { float l=dot(diffuseColor.rgb,vec3(.3,.6,.1)); diffuseColor.rgb=mix(vec3(l),diffuseColor.rgb,${/^jacaranda/.test(m.name) ? '.80' : '.86'}); diffuseColor.rgb*=mix(vec3(1.03,1.,.82),vec3(.80,.94,1.02),vSem)${vio ? '*vec3(1.40,1.44,1.62)' : /^tipa/.test(m.name) ? '*vec3(.86,.93,.80)' : ''}*(.82+.36*fract(vSem*7.3)); diffuseColor.rgb*=mix(.42,1.22,smoothstep(.35,1.,hondo))*mix(.78,1.1,smoothstep(-3.,3.,vCo.y)); }`).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          // Luz del sol que atraviesa la hoja.
          { vec3 v_=normalize(vWP-cameraPosition); float de=pow(max(dot(v_,normalize(uSol)),0.),2.5); reflectedLight.directDiffuse+=diffuseColor.rgb*${vio || /^palo/.test(m.name) ? 'vec3(1.05,.85,1.2)' : 'vec3(1.05,1.12,.45)'}*uSolC*(.035+.16*de)*smoothstep(.45,1.,hondo); }`); } : null });
      } }); return g;
  }

  /** Ajusta los materiales con transparencia recortada, sin vestirlos todavía. */
  sinVestir(g) { g.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.alphaTest > 0 || m.transparent) { m.alphaTest = .45; m.transparent = false; m.side = T.DoubleSide; } }); return g; }

  // ── Colectivo ──
  armarBus() {
    const b = this.bus = new T.Group(); this.esc.add(b); const g = this.gBus; b.add(g); this.nb = {}; g.traverse(o => { this.nb[o.name] ??= o; });
    const interior = this.nb.interior; const dentro = new Set(); for (const k of ['interior', 'volante', 'aguja_velocidad', 'aguja_bronca', 'colgantes', 'flecos']) this.nb[k]?.traverse(o => dentro.add(o));
    this.mb = {}; g.traverse(o => { if (!o.isMesh) return; const ms = [].concat(o.material).map(m => { const d = dentro.has(o); const c = d && !/^(espejo|cartel|luz_|faro|tablero|pantalla)/.test(m.name) ? (m.userData.dent ??= m.clone()) : m; (this.mb[m.name] ??= new Set()).add(c); return c; }); o.material = Array.isArray(o.material) ? ms : ms[0]; });
    g.traverse(o => { if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true; for (const m of [].concat(o.material)) { if (/^vidrio/.test(m.name)) { m.transparent = true; m.opacity = .13; m.roughness = .03; m.metalness = 0; m.depthWrite = false; m.side = T.DoubleSide; o.castShadow = false; o.renderOrder = 6; } if (m.map) m.map.anisotropy = 8;
      if (m.name === 'espejo') { this.meshEsp = o; continue; }
      const extra = /^librea_/.test(m.name) ? s => this.pintado(s) : /^vidrio/.test(m.name) ? s => this.parabrisas(s) : null;
      this.vestir(m, { dentro: dentro.has(o) ? 1 : 0, claves: 'bus' + (extra || /^pintura/.test(m.name) ? m.name.slice(0, 6) : ''), extra }); } });
    if (this.meshEsp) this.meshEsp.material = new T.MeshBasicMaterial({ map: this.rtEsp.texture, toneMapped: true });
    { const q = piezas(b), t = new Set(); this.nb.techo?.traverse(o => o.isMesh && t.add(o.geometry)); g.traverse(o => { if (o.isMesh) o.castShadow = false; }); const ad = new Set(); for (const k of ['interior', 'volante', 'aguja_velocidad', 'aguja_bronca', 'colgantes', 'flecos']) this.nb[k]?.traverse(o => o.isMesh && ad.add(o.geometry));
      // Primero lo de afuera y al final lo de adentro: en las sombras de lejos se dibuja solo la primera parte.
      this.somBus = [q, q.filter(p => !t.has(p.g))].map(l => { const fuera = l.filter(p => !ad.has(p.g)), m = this.sombras.malla(cuerpoDeSombra([...fuera, ...l.filter(p => ad.has(p.g))])), n = cuerpoDeSombra(fuera).index.count; m.onBeforeShadow = (r, o, c, cs) => m.geometry.setDrawRange(0, cs === this.csm.lights[0].shadow.camera ? Infinity : n); b.add(m); return m; }); this.busDentro = [...ad]; }
    this.techo = this.nb.techo; this.luzInt = [new T.PointLight(0xfff0d8, 0, 6, 1.6), new T.PointLight(0xfff0d8, 0, 6, 1.6)]; this.luzInt.forEach((l, i) => { l.position.set(i ? 1.2 : -3, 2.55, 0); b.add(l); });
    this.cartelTx = new T.CanvasTexture(Object.assign(document.createElement('canvas'), { width: 1024, height: 192 })); this.cartelTx.colorSpace = T.SRGBColorSpace; this.cartelTx.flipY = false;
    for (const m of this.mb.cartel ?? []) { m.map = null; m.color.set(0); m.emissive.set(0xffffff); m.emissiveMap = this.cartelTx; m.emissiveIntensity = 1.3; m.needsUpdate = true; }
  }
  /** Cambia el azul y el rojo de la librea por otros dos colores; el oro, los blancos y los dibujos quedan. */
  pintado(s) { s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uLib; uniform vec3 uLibA,uLibB;\nvoid main() {').replace('#include <map_fragment>', `#include <map_fragment>
    if(uLib>.5){ vec3 c=diffuseColor.rgb; float a=smoothstep(.02,.12,c.b-max(c.r,c.g)*1.15), b=smoothstep(.05,.28,c.r-max(c.g,c.b)*2.2); diffuseColor.rgb=mix(mix(c,uLibA*clamp(c.b/.27,.15,1.6),a),uLibB*clamp(c.r/.60,.15,1.5),b); }`); }
  librea(l) { const u = this.u; u.uLib.value = l?.a == null ? 0 : 1; if (l?.a != null) { u.uLibA.value.set(l.a); u.uLibB.value.set(l.b); } for (const m of this.mb.pintura_crema ?? []) { m.userData.c0 ??= m.color.clone(); m.color.copy(m.userData.c0); if (l?.techo != null) m.color.multiply(new T.Color(l.techo)); } }
  /** Gotas en el parabrisas y limpiaparabrisas. La posición local del vidrio sirve de coordenada. */
  parabrisas(s) {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc=position;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vLoc;
      float hace(vec2 p,float T_,out float hoja){ float r=length(p), a=atan(p.y,p.x); if(r>1.02||r<.16||a<.10||a>1.98) { hoja=0.; return 9.; } float u=(a-.10)/1.88, t1=acos(1.-2.*u)/6.2831853*T_, t=mod(uT,T_); float an=.10+.94*(1.-cos(t/T_*6.2831853)); hoja=smoothstep(.016,.008,abs(a-an)*r)*step(r,1.); return t>=T_-t1?t-(T_-t1):t>=t1?t-t1:t+t1; }
      // Una capa de gotas: celdas de e por metro, radio de r0 a r1 (en celdas). Devuelve hacia dónde dobla la luz (xy) y cuánto tapa (z).
      vec3 gotas(vec2 p,float e,float r0,float r1,float cuantas,float s){ vec2 q=p*e, c=floor(q), h=hash2(c+s), k=hash2(c*1.7+s+5.); if(h.x>cuantas) return vec3(0.); float r=mix(r0,r1,k.x*k.x); vec2 d=(fract(q)-.5-(vec2(h.y,k.y)-.5)*(1.-2.2*r))*vec2(1.,.86+.2*k.y); d.x+=.10*r*sin(d.y*9./r+h.y*6.); float l=length(d)/r; return l>1.?vec3(0.):vec3(d/r,smoothstep(1.,.72,l)); }
      void main() {`).replace('#include <opaque_fragment>', `if(uLluvia>0.){ bool fr=vLoc.x>5.0; vec2 p=abs(vLoc.x)>5.0?vec2(vLoc.z,vLoc.y):vec2(vLoc.x,vLoc.y); float moja=1., hoja=0.; if(fr){ float h1,h2, a=hace(p-vec2(-.98,1.28),1.5,h1), b=hace(p-vec2(.06,1.28),1.5,h2); moja=clamp(min(a,b)*.9,0.,1.); hoja=max(h1,h2); }
        // Quietas casi no corren; andando, el viento las empuja para arriba en el parabrisas y para atrás en los costados.
        vec3 g=gotas(p,46.,.10,.34,.34*moja*uLluvia,1.), g2=gotas(p+.3,92.,.14,.36,.30*moja*uLluvia,2.); if(g2.z>g.z) g=g2;
        { float e=11.; vec2 q=fr?p:vec2(p.y,p.x); float co=floor(q.x*e), h=hash2(vec2(co,7.)).x, v=(fr?uCorre.x:uCorre.y)*(.5+h)+h*9.; vec2 w=vec2(q.x+.006*sin(q.y*31.+h*20.),q.y-v); vec2 c=vec2(co,floor(w.y*3.2)); vec2 z=hash2(c+3.); float si=step(z.x,.30*moja*uLluvia);
          vec2 d=vec2(w.x*e-co-.5,(fract(w.y*3.2)-.5)/3.2*e); float sg=uCorre.z>=0.||!fr?1.:-1.; float l=length(d*vec2(1.,.8))/.13; if(si>.5&&l<1.) g=vec3(d/.13,smoothstep(1.,.7,l)); else if(si>.5&&abs(d.x)<.05&&d.y*sg<0.&&d.y*sg>-1.3){ float t=smoothstep(.05,.02,abs(d.x))*smoothstep(-1.3,-.1,d.y*sg); g=mix(g,vec3(d.x*8.,0.,.30*t),step(g.z,.30*t)); } }
        // Cada gota es una lente: muestra la calle patas para arriba.
        if(g.z>0.){ vec3 V=normalize(vWP-cameraPosition), L=normalize(vec3(-V.z,0.,V.x)); vec3 D=normalize(V+L*g.x*.9*(fr?1.:-1.)-vec3(0.,1.,0.)*g.y*1.25); vec3 ci=mix(uNiebla*.45,uNiebla*1.5,smoothstep(-.35,.55,D.y)), co_=${this.q.cubo ? 'mix(ci,textureLod(uCubo,D,2.).rgb,uCuboP.w*.8)' : 'calleEn(D,ci,1.)'}; co_+=vec3(.9,.95,1.)*uNiebla*pow(max(1.-length(g.xy-vec2(-.35,.45))*1.7,0.),2.)*2.2; float bo=smoothstep(.55,1.,length(g.xy)); outgoingLight=mix(outgoingLight,co_*(1.-.55*bo),g.z); diffuseColor.a=mix(diffuseColor.a,.62+.25*bo,g.z); }
        // Película de agua recién barrida.
        if(fr){ float f=smoothstep(.0,.10,moja)*smoothstep(.45,.10,moja); diffuseColor.a=max(diffuseColor.a,.05*f); }
        if(hoja>0.){ outgoingLight=mix(outgoingLight,vec3(.01),hoja); diffuseColor.a=max(diffuseColor.a,hoja); } }
      #include <opaque_fragment>`);
  }
  cartel(t) { const c = this.cartelTx.image, x = c.getContext('2d'); x.fillStyle = '#050506'; x.fillRect(0, 0, 1024, 192); x.fillStyle = '#ffae2b'; x.textAlign = 'center'; x.textBaseline = 'middle'; let s = 150; do x.font = `800 ${s -= 4}px Archivo,sans-serif`; while (x.measureText(t).width > 980); x.fillText(t, 512, 102); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 1024; i += 8) x.fillRect(i, 0, 1.6, 192); for (let j = 0; j < 192; j += 8) x.fillRect(0, j, 1024, 1.6); x.globalCompositeOperation = 'source-over'; this.cartelTx.needsUpdate = true; }

  // ── Autos ──
  armarAutos() {
    this.TIPOS = ['taxi', 'sedan', 'hatch', 'utilitario', 'suv', 'pickup', 'moto', 'colectivo_transito']; this.autos = [];
    const nod = {}; this.gAutos.updateMatrixWorld(true); this.gAutos.traverse(o => { nod[o.name] ??= o; });
    const kindAncho = t => t === 'colectivo_transito' ? 1.05 : t === 'moto' ? 0 : .72;
    for (const t of this.TIPOS) {
      const inst = [], base = (nod[t] ?? nod[t + '_cuerpo']).matrixWorld, de = (...s) => s.flatMap(x => nod[t + x] ? piezas(nod[t + x], base, x === '_ruedas' ? { rueda: true, ancho: kindAncho(t) } : null) : []), l0 = de('_cuerpo', '_ruedas'), l1 = de('_lod'); inst.hayL = l1.length > 0;
      for (const [l, lod] of [[l0, 0], [l1, 1]]) {
        if (!l.length) continue; const inst_ = (w, v = 0) => { const a = new T.InstancedBufferAttribute(new Float32Array(150 * w).fill(v), w); a.setUsage(T.DynamicDrawUsage); return a; }, niv = { lod, matriz: inst_(16), giro: inst_(2), pin: inst_(3, 1), luz: inst_(2), gira: l.some(p => p.rueda), n: 0, nv: 0, m: [] };
        // Las cubiertas van aparte porque tienen su propia textura; los vidrios también, pero solo de cerca. Todo el resto, en una sola malla.
        const goma = l.filter(p => p.mt.normalMap), cristal = lod ? [] : l.filter(p => /^vidrio/.test(p.mt.name)), resto = l.filter(p => !p.mt.normalMap && !cristal.includes(p)).map(p => { const mt = p.mt.clone(); mt.name = p.mt.name; if (/^vidrio/.test(mt.name)) { mt.roughness = .05; mt.metalness = .1; mt.color.set(0x0b0e11); } if (/^pintura/.test(mt.name)) { mt.roughness = .32; mt.metalness = .15; } return { ...p, mt }; });
        for (const [q, uno, vid] of [[resto, true], [goma, false], [cristal, false, true]]) {
          if (!q.length) continue; const g = unir(q, true), mt = (q.find(p => p.mt.roughnessMap) ?? q.find(p => p.mt.map) ?? q[0]).mt.clone(); mt.transparent = false; mt.opacity = 1; mt.depthWrite = true; mt.userData = {}; let toca = null; if (niv.gira) { if (!g.attributes.eje) g.setAttribute('eje', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4)); g.setAttribute('giro', niv.giro); }
          if (uno) { const z = new Float32Array(g.attributes.position.count * 3); let k = 0; for (const p of q) { const c = CLASE(p.mt), n = p.g.attributes.position.count, v = [c, p.mt.roughnessMap ? -1 : p.mt.roughness, p.mt.metalness]; for (let e = k + n; k < e; k++) z.set(v, k * 3); } g.setAttribute('pieza', new T.BufferAttribute(z, 3)); g.setAttribute('pin', niv.pin); g.setAttribute('luz', niv.luz); toca = unSoloCuerpo(mt); } else if (vid) { mt.color.set(0x07090a); mt.vertexColors = false; mt.transparent = true; mt.opacity = .68; mt.depthWrite = false; mt.roughness = .05; mt.metalness = 0; } else { mt.vertexColors = true; mt.color.setRGB(1, 1, 1); }
          this.vestir(mt, { claves: 'auto' + (uno ? 1 : vid ? 2 : 0) + (niv.gira ? 'r' : ''), extra: s => { if (niv.gira) this.rodar(s); toca?.(s); } });
          const m = new T.InstancedMesh(g, mt, 1); m.instanceMatrix = niv.matriz; m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; m.visible = false; if (vid) m.renderOrder = 4; this.esc.add(m); niv.m.push(m);
        } inst.push(niv);
      }
      // La sombra usa el modelo sencillo, de cerca y de lejos.
const g = cuerpoDeSombra(l1.length ? l1 : l0); if (g) { inst.sombra = new Sombrario(this, [[g]], 150, this.esc); inst.ms = new Float32Array(150 * 16); } this.autos.push(inst);
    }
  }

  // ── Gente: animación guardada en texturas ──
  async cargarGente(D) {
    const j = this.gj = await (await fetch(D + 'gente.json')).json(); this.gbin = await bajar(D + 'gente.bin');
    const tl = new T.TextureLoader(), chico = this.nivel === 'baja'; this.gtex = await Promise.all(j.personas.map(p => tl.loadAsync(D + (chico ? p.textura : p.textura.replace('.webp', '_1024.webp'))).then(t => { t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; return t; })));
  }
  armarGente() { this.gente = window.armarGente ? window.armarGente(this, T) : []; }

  /** Conjunto de objetos iguales repartidos por el mapa: solo dibuja los cercanos, con menos detalle a lo lejos. */
  rodal(niveles, radios, items, { sombra = true, mas = false } = {}) {
    const max = mas ? 900 : Math.min(items.length, 900), esf = { y: 0, r: 0 }, R = { items, propios: items, radios, cerca: [], cand: niveles.map(() => []), esf, niv: niveles.map((n, k) => {
      const F = this.fundidos ??= new Map(); if (!F.has(n)) { const q = piezas(n), hojas = q.some(p => p.mt.alphaTest > 0); F.set(n, { hojas, l: fusionar(q, /^luz_(roja|amarilla|verde)$/), s: hojas ? null : cuerpoDeSombra(q) }); }
      const f = F.get(n); if (!k) { let a = 1e9, b = -1e9, w = 0; for (const p of f.l) { p.g.boundingBox ?? p.g.computeBoundingBox(); const c = p.g.boundingBox; a = Math.min(a, c.min.y); b = Math.max(b, c.max.y); w = Math.max(w, Math.hypot(Math.max(-c.min.x, c.max.x), Math.max(-c.min.z, c.max.z))); } esf.y = (a + b) / 2; esf.r = Math.hypot((b - a) / 2, w); }
      const lista = new Lista(max), l = f.l.map(p => { const m = new T.InstancedMesh(p.g, this.vestir(p.mt, { claves: 'gl' }), 1); m.instanceMatrix = lista.at; m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.visible = false; m.nombre = p.nombre; m.max = max; this.mapa.add(m); return m; });
      l.hojas = f.hojas; l.vista = { imagen: lista }; if (f.hojas) { l.vista.espejo = new Lista(Math.min(max, 200)); if (this.q.reflejos) l.vista.reflejo = new Lista(Math.min(max, 400)); } return l; }) };
    // Las sombras tienen su lista: las tira también lo que está fuera de cuadro. Los árboles usan el modelo liviano.
    if (sombra) { const k = R.niv[0].hojas ? Math.min(1, niveles.length - 1) : 0, f = this.fundidos.get(niveles[k]); R.ls = new Sombrario(this, f.hojas ? f.l.map(p => [p.g, p.mt]) : f.s ? [[f.s]] : [], Math.min(max, 400), this.mapa); R.candS = []; R.lejosS = R.niv[0].hojas ? radios[1] ?? 120 : Math.min(radios[0], this.csm.maxFar + 15); }
    this.rodales.push(R); return R;
  }
  /** Separa lo cercano por nivel de detalle y arma la lista de las sombras. No depende de para dónde se mira. */
  repartir(R, px, pz) {
    if (R.antes !== R.items) { R.antes = R.items; this.ensuciar(R); } for (const c of R.cand) c.length = 0; const L = R.ls; if (L) R.candS.length = 0;
    for (let i = 0; i < R.items.length; i++) { const it = R.items[i], d = Math.hypot(it.x - px, it.z - pz); if (L && d < R.lejosS) R.candS.push(i); let k = 0; while (k < R.radios.length && d > R.radios[k]) k++; if (k >= R.niv.length || !R.niv[k].length) continue; R.cand[k].push(i); if (R.niv[0].hojas && k + 1 < R.niv.length && d > R.radios[k] - 6.5) R.cand[k + 1].push(i); else if (R.niv[0].hojas && k && d < R.radios[k - 1] + 2) R.cand[k - 1].push(i); }
  }
  ensuciar(R) { for (const l of R.niv) for (const v in l.vista) l.vista[v].cambio = true; if (R.ls) for (const l of R.ls.listas) l.cambio = true; }
  /** De lo cercano, deja en cada lista lo que entra en esa vista. Va en cada cuadro: son unos cientos de cuentas. */
  tamizar(vista) {
    const M = vista === 'espejo' ? this.miraE : this.mira, piso = vista !== 'espejo' && this.q.reflejos && this.u.uMojado.value > .5;
    for (const R of this.rodales) {
      const ult = R.niv.length - 1; for (const l of R.niv) l.vista[vista]?.empezar(); if (vista !== 'imagen' && !R.niv[0].hojas) continue; if (vista === 'imagen') R.cerca.length = 0;
      for (let k = 0; k <= ult; k++) { const L = R.niv[vista === 'imagen' ? k : Math.min(k + 1, ult)].vista[vista]; for (const i of R.cand[k]) { const it = R.items[i], [x, y, z, r] = esfera(it, R.esf); if (vista === 'reflejo' ? M.ve(x, -y, z, r) : M.ve(x, y, z, r) || (piso && !R.niv[0].hojas && M.ve(x, -y, z, r))) { if (!k && vista === 'imagen' && L.v < L.max) R.cerca.push(i); L.sumar(i, it); } } }
      for (const l of R.niv) l.vista[vista]?.cerrar();
    }
  }
  /** Lo mismo para las sombras: cada cascada recibe solo lo que puede tirar sombra adentro de ella. */
  sombrear() {
    this.camS ??= this.csm.lights.map(() => new Mira());
    this.csm.lights.forEach((l, i) => {
      if (i && !l.shadow.needsUpdate) return; l.shadow.updateMatrices(l); const M = this.camS[i].poner(l.shadow.camera);
      for (const R of this.rodales) { const L = R.ls?.listas[i]; if (!L) continue; L.empezar(); for (const k of R.candS) { const it = R.items[k], [x, y, z, r] = esfera(it, R.esf); if (M.ve(x, y, z, r)) L.sumar(k, it); } L.cerrar(); }
      for (const t of this.autos) { const L = t.sombra?.listas[i]; if (!L) continue; let n = 0; const A = t.ms, B = L.at.array; for (let k = 0; k < t.n; k++) { const o = k * 16; if (!M.ve(A[o + 12], A[o + 13] + 1.2, A[o + 14], 5.5)) continue; for (let e = 0; e < 16; e++) B[n * 16 + e] = A[o + e]; n++; } L.n = n; if (n) subir(L.at, n); }
    });
  }
  /** Pone la fachada que se deshace en los edificios que están entre la cámara y el colectivo. */
  ahuecar(c, x, z) {
    for (const o of this.huecos ??= []) o.material = this.matCiudad; this.huecos.length = 0; if (!this.u.uFoco.value.w) return;
    const mira = o => { if (!o?.visible || o.material !== this.matCiudad) return; const g = o.geometry, b = g.boundingBox ?? (g.computeBoundingBox(), g.boundingBox); for (let k = 0; k <= 4; k++) { const X = c.x + (x - c.x) * k * .2, Z = c.z + (z - c.z) * k * .2; if (X > b.min.x - 2.3 && X < b.max.x + 2.3 && Z > b.min.z - 2.3 && Z < b.max.z + 2.3) { o.material = this.matCiudadH; this.huecos.push(o); return; } } };
    for (const q of this.sect ?? []) mira(q.o); for (const q of this.ciudad?.cerca ?? []) if (q.d < 260) for (const o of q.o ?? []) mira(o);
  }
  /** Lente encendida del semáforo: color liso, pero se deshace junto con el poste cuando tapa al colectivo. */
  matLente() { const m = new T.MeshBasicMaterial({ toneMapped: true }); m.onBeforeCompile = s => { s.uniforms.uFoco = this.u.uFoco; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', '#include <project_vertex>\nvWP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform vec4 uFoco;').replace('#include <clipping_planes_fragment>', `if(uFoco.w>.5){ vec3 o_=uFoco.xyz-cameraPosition, p_=vWP-cameraPosition; float t_=clamp(dot(p_,o_)/dot(o_,o_),0.,1.), r_=length(p_-o_*t_); if(max(smoothstep(1.2,mix(3.,2.5,t_),r_),smoothstep(.62,.84,t_))<.9) discard; }`); }; m.customProgramCacheKey = () => 'lente'; return m; }
  /** Cambia las copias de todos los grupos por las de otra pasada. */
  mostrar(vista) { for (const R of this.rodales) for (const l of R.niv) { const v = l.vista[vista] ?? (vista === 'reflejo' ? l.vista.imagen : null), n = v?.n ?? 0; for (const m of l) { if (v) m.instanceMatrix = v.at; m.count = n; m.visible = n > 0; } } }

  armarChicos() {
    // Partículas, flechas del recorrido y marca de la parada.
    // Humo y chispas: planos que miran a la cámara, con una nube suave dibujada acá mismo.
    const g = new T.PlaneGeometry(2, 2); this.partV = new T.InstancedBufferAttribute(new Float32Array(160 * 4), 4); this.partV.setUsage(T.DynamicDrawUsage); g.setAttribute('vida', this.partV); this.partG = new T.InstancedMesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uNoche: this.u.uNoche, uFarol: this.u.uFarol, uNiebla: this.u.uNiebla },
      vertexShader: 'attribute vec4 vida; attribute vec3 tono; varying vec2 q; varying vec4 a; varying vec3 c,w; void main(){ q=position.xy; a=vida; c=tono; vec4 p=modelMatrix*instanceMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
      fragmentShader: `uniform float uNoche; uniform vec3 uFarol,uNiebla; varying vec2 q; varying vec4 a; varying vec3 c,w; float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); } float rui(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
      void main(){ float d=length(q); if(d>1.) discard; vec3 col; float k;
        if(a.y>.5){ k=pow(1.-d,2.); col=c*4.; }
        else { float s=sin(a.z),t=cos(a.z); vec2 p=mat2(t,-s,s,t)*q; float n=rui(p*1.7+a.w)*.62+rui(p*4.1+a.w*1.7)*.38; k=smoothstep(1.,.15,d+(n-.5)*.75)*(.55+.45*n); col=c*mix(.85+.3*q.y,.10,uNoche)+c*uFarol*uNoche*.16; }
        // Se apaga contra el piso y cerca del ojo, en vez de cortarse.
        k*=a.x*smoothstep(.0,.55,w.y)*smoothstep(1.2,4.,length(w-cameraPosition)); gl_FragColor=vec4(col,k);
      }` }), 160); this.partG.frustumCulled = false; this.partC = new T.InstancedBufferAttribute(new Float32Array(480), 3); g.setAttribute('tono', this.partC); this.esc.add(this.partG);
    const f = new T.BufferGeometry(); f.setAttribute('position', new T.Float32BufferAttribute([-.6, 0, -.95, .35, 0, 0, .95, 0, 0, 0, 0, -.95, -.6, 0, .95, .35, 0, 0, .95, 0, 0, 0, 0, .95], 3)); f.setIndex([0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6]);
    this.flechas = new T.InstancedMesh(f, new T.MeshBasicMaterial({ color: 0x35b6ff, transparent: true, opacity: .62, side: T.DoubleSide, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4 }), 12); this.flechas.frustumCulled = false; this.esc.add(this.flechas);
    const z = new T.BufferGeometry(), q = (a, b, c, d) => [a, 0, b, c, 0, b, c, 0, d, a, 0, b, c, 0, d, a, 0, d]; z.setAttribute('position', new T.Float32BufferAttribute([...q(-9, -3.4, 9, -3.2), ...q(-9, -.45, 9, -.25), ...q(-9, -3.4, -8.8, -.25), ...q(8.8, -3.4, 9, -.25)], 3));
    this.zona = new T.Mesh(z, new T.MeshBasicMaterial({ color: 0xffc41f, side: T.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4 })); this.zona.position.y = .03; this.esc.add(this.zona);
    this.pin = new T.Mesh(new T.ConeGeometry(.42, 1.1, 20).rotateX(Math.PI), new T.MeshBasicMaterial({ color: 0xffc41f, toneMapped: false })); this.esc.add(this.pin);
  }

  // ── Mapa ──
  /** `d` es el JSON del mapa; `levantar(desde, hasta)` pide a Blood los vértices de un grupo de edificios. */
  ponerMapa(d, levantar) {
    this.mapa.traverse(o => { if (o.isMesh && !o.isInstancedMesh) o.geometry.dispose(); }); this.sombras.baja(this.mapa); this.mapa.clear(); this.parG = null; this.escena.olvidar(); this.rodales = []; this.d = d;
    const plano = (P, y, mat, cs = true) => { if (!P?.i?.length) return; const n = P.v.length / 2, p = new Float32Array(n * 3), nn = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = P.v[i * 2]; p[i * 3 + 1] = y; p[i * 3 + 2] = P.v[i * 2 + 1]; nn[i * 3 + 1] = 1; } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(nn, 3)); g.setIndex(P.i.length && n > 65535 ? new T.Uint32BufferAttribute(P.i, 1) : new T.Uint16BufferAttribute(P.i, 1)); mat.side = T.DoubleSide; const m = new T.Mesh(g, mat); m.receiveShadow = true; this.mapa.add(m); this.pisos.push(m); return m; };
    this.pisos = []; this.ms ??= { calzada: this.matSuelo('asfalto', { rel: '1.5' }), empedrado: this.matSuelo('empedrado', { rel: '1.5' }), vereda: this.matSuelo('vereda', { rel: '1.4' }), pasto: this.matSuelo('pasto'), plazoleta: this.matSuelo('plazoleta'), cordon: this.matSuelo('cordon', { canto: true, mat: { side: T.DoubleSide } }), blanca: this.matSuelo('pintura', { mat: { color: 0xe8e6df, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -48 } }), amarilla: this.matSuelo('pintura', { mat: { color: 0xe0a81e, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -48 } }) };
    const m = this.ms; plano(d.calzada, 0, m.calzada); plano(d.empedrado, .004, m.empedrado); plano(d.vereda, .14, m.vereda); plano(d.pasto, .15, m.pasto); plano(d.plazoleta, .145, m.plazoleta); plano(d.agua, -.9, this.matAgua);
    const [x0, y0, x1, y1] = d.meta.limites; plano({ v: [x0 - 900, y0 - 900, x1 + 900, y0 - 900, x1 + 900, y1 + 900, x0 - 900, y1 + 900], i: [0, 1, 2, 0, 2, 3] }, -.06, this.ms.base ??= this.matSuelo('vereda', { rel: '1.1', mat: { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 24 } }));
    // Cordones: canto vertical y tapa de granito.
    { const p = [], n = []; for (const c of d.cordones) for (let i = 0; i + 3 < c.length; i += 2) { const ax = c[i], az = c[i + 1], bx = c[i + 2], bz = c[i + 3], l = Math.hypot(bx - ax, bz - az); if (l < .01) continue; const ox = (bz - az) / l, oz = -(bx - ax) / l, w = .17; const f = (a, b, c2, d2, nx, ny, nz) => { p.push(...a, ...b, ...c2, ...a, ...c2, ...d2); for (let k = 0; k < 6; k++) n.push(nx, ny, nz); };
        f([ax, -.02, az], [bx, -.02, bz], [bx, .15, bz], [ax, .15, az], -ox, 0, -oz); f([ax, .15, az], [bx, .15, bz], [bx + ox * w, .15, bz + oz * w], [ax + ox * w, .15, az + oz * w], 0, 1, 0); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); const o = new T.Mesh(g, m.cordon); o.receiveShadow = true; this.mapa.add(o); this.pisos.push(o); }
    this.lluvia.cu = null; this.lluvia.en = null; this.lluvia.cuneta(d.cordones);
    for (const am of [0, 1]) { const p = [], n = []; for (const q of d.marcas) { if ((q.t === 1) !== !!am) continue; const v = q.p; for (const k of [0, 1, 2, 0, 2, 3]) { p.push(v[k * 2], .012, v[k * 2 + 1]); n.push(0, 1, 0); } } if (!p.length) continue; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); const mt = am ? m.amarilla : m.blanca; mt.side = T.DoubleSide; const o = new T.Mesh(g, mt); o.receiveShadow = true; this.mapa.add(o); this.pisos.push(o); }
    // Edificios, por sector.
    // En la compu se levanta toda la ciudad; en el teléfono, solo las cuadras cercanas, a medida que se avanza.
    this.levantar = levantar; this.sect = d.sectores.map(s => ({ s, cx: (s[2] + s[4]) / 2, cz: (s[3] + s[5]) / 2, o: null })); if (!this.q.deAUno) this.sect.forEach(q => this.alzar(q));
    this.techos(d); this.negocios(d); this.calcos(d); this.poblar(d); this.fijar();
  }

  /** Ubica lo que no se mueve. Hay que llamarla cada vez que se agrega algo al mapa. */
  /** Construye los edificios de un sector. */
  /** Malla de edificios con los vértices que arma Blood. */
  edificio(v) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(v.pos, 3)); g.setAttribute('normal', new T.BufferAttribute(v.nor, 3, true)); g.setAttribute('capa', new T.BufferAttribute(v.capa, 1)); g.setAttribute('tinte', new T.BufferAttribute(v.tinte, 4, true)); g.setAttribute('uvF', new T.BufferAttribute(v.uv, 2)); const ix = new Uint32Array(v.n / 4 * 6); for (let i = 0, k = 0; i < v.n; i += 4) { ix[k++] = i; ix[k++] = i + 1; ix[k++] = i + 2; ix[k++] = i; ix[k++] = i + 2; ix[k++] = i + 3; } g.setIndex(new T.BufferAttribute(ix, 1)); g.computeBoundingSphere(); const o = new T.Mesh(g, this.matCiudad); o.castShadow = o.receiveShadow = true; return o; }
  alzar(q) { const s = q.s, v = this.levantar(s[0], s[1]); if (!v.n) { q.vacio = true; return; } const o = this.edificio(v), g = o.geometry; q.luces = v.luces; q.frentes = v.frentes; this.luzCambio = (this.luzCambio ?? 0) + 1; g.boundingBox = new T.Box3(new V3(s[2] - 2, 0, s[3] - 2), new V3(s[4] + 2, s[6] + 8, s[5] + 2)); g.boundingSphere = g.boundingBox.getBoundingSphere(new T.Sphere()); q.o = o; this.mapa.add(o); if (this.q.deAUno) this.aliviar(o); }
  /** Mapa de techos: la altura de cada edificio vista desde arriba, a dos metros y medio por punto. Sale de las mismas mallas. En el teléfono no se arma. */
  techos(d) {
    this.u.uAlt.value.dispose(); const vacio = () => { const t = new T.DataTexture(new Uint8Array(1), 1, 1, T.RedFormat); t.needsUpdate = true; this.u.uAlt.value = t; }; if (this.q.deAUno || !d.luz) return vacio();
    const W = d.luz.width, H = d.luz.height, k = 1 / 2.5, [x0, z0] = d.meta.limites, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'lighten';
    for (const q of this.sect) { const g = q.o?.geometry; if (!g) continue; const P = g.attributes.position.array, N = g.attributes.normal.array; for (let i = 0; i < P.length / 3; i += 4) { if (N[i * 3 + 1] < 100 || P[i * 3 + 1] < 3.4) continue; const a = i * 3; if (Math.abs(P[a] - P[a + 6]) < 2.2 || Math.abs(P[a + 2] - P[a + 8]) < 2.2) { if (Math.hypot(P[a] - P[a + 3], P[a + 2] - P[a + 5]) < 2.2 || Math.hypot(P[a + 3] - P[a + 6], P[a + 5] - P[a + 8]) < 2.2) continue; } const v = Math.min(255, P[a + 1] / 120 * 255 | 0); x.fillStyle = `rgb(${v},0,0)`; x.beginPath(); for (let e = 0; e < 4; e++) x.lineTo((P[a + e * 3] - x0) * k, (P[a + e * 3 + 2] - z0) * k); x.closePath(); x.fill(); } }
    const px = x.getImageData(0, 0, W, H).data, o = new Uint8Array(W * H); for (let i = 0; i < o.length; i++) o[i] = px[i * 4]; const t = new T.DataTexture(o, W, H, T.RedFormat); t.minFilter = t.magFilter = T.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; this.u.uAlt.value = t; this.altC = W;
  }
  /** Muestra los sectores cercanos. `todo` los levanta juntos, para el arranque o un salto de cámara. */
  cuadras(px, pz, todo) { const r = this.q.ver + 90, pide = this.q.deAUno; let mejor = null, dm = 1e9; for (const q of this.sect ?? []) { const d = Math.hypot(q.cx - px, q.cz - pz); if (!q.o && pide && !q.vacio && d < r + 60) { if (todo) this.alzar(q); else if (d < dm) { dm = d; mejor = q; } } if (!q.o) continue; if (pide && d > r + 260) { this.mapa.remove(q.o); q.o.geometry.dispose(); q.o = null; } else q.o.visible = d < r; } if (mejor) this.alzar(mejor); }
  fijar() { T.Group.prototype.updateMatrixWorld.call(this.mapa, true); }

  /** Un resplandor en cada luz prendida, para que el semáforo se lea de lejos y de día. */
  brillos(d) { const n = d.semaforos.length, g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 6), 3)); this.semE = new Uint8Array(n).fill(9); this.semD = d.semaforos;
    const p = this.bri = new T.Points(g, this.mBri ??= new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { alto: { value: 720 } }, vertexShader: 'attribute vec3 color; uniform float alto; varying vec3 c; varying float l; void main(){ c=color; vec4 p=modelViewMatrix*vec4(position,1.); l=length(p.xyz); gl_Position=projectionMatrix*p; gl_PointSize=clamp(projectionMatrix[1][1]*alto*.5*.95/max(-p.z,.1),5.,90.); }', fragmentShader: 'varying vec3 c; varying float l; void main(){ vec2 q=gl_PointCoord*2.-1.; float d=length(q); if(d>1.) discard; float n=smoothstep(.34,.24,d); gl_FragColor=vec4(c*(1.4+n*3.),(n+pow(1.-d,2.2)*.55*smoothstep(260.,120.,l))*smoothstep(7.,15.,l)); }' })); p.frustumCulled = false; p.renderOrder = 6; this.mapa.add(p); }
  prender(lamp) { const P = this.bri.geometry.attributes.position, C = this.bri.geometry.attributes.color, K = this.colK ??= [[1, .07, .04], [1, .62, .05], [.08, 1, .32]]; let si = false; for (let i = 0; i < this.semE.length; i++) { const s = lamp[i]; if (this.semE[i] === s) continue; this.semE[i] = s; si = true; const q = this.semD[i], a = q.ang + Math.PI, c = Math.cos(a), t = Math.sin(a), k = s === 0 ? 0 : s === 1 ? 1 : 2; [[.27, 5.45 - k * .33, 3.75], [.37, 3.38 - k * .33, 0]].forEach(([x, y, z], j) => { P.setXYZ(i * 2 + j, q.x + c * x - t * z, y, q.y + t * x + c * z); C.setXYZ(i * 2 + j, ...K[k]); }); } if (si) P.needsUpdate = C.needsUpdate = true; this.mBri.uniforms.alto.value = this.cv.height; }

  /** Une cuadriláteros (4 puntos, uv, normal) en una sola malla. */
  laminas(l, mt, sombra) { if (!l.length) return; const n = l.length, p = new Float32Array(n * 12), u = new Float32Array(n * 8), nn = new Float32Array(n * 12), ix = new Uint32Array(n * 6);
    l.forEach((q, i) => { p.set(q.p, i * 12); const [a, b, c, d] = q.uv; u.set([a, b, c, b, c, d, a, d], i * 8); for (let k = 0; k < 4; k++) nn.set(q.n, i * 12 + k * 3); ix.set([0, 1, 2, 0, 2, 3].map(k => k + i * 4), i * 6); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('uv', new T.BufferAttribute(u, 2)); g.setAttribute('normal', new T.BufferAttribute(nn, 3)); g.setIndex(new T.BufferAttribute(ix, 1)); const o = new T.Mesh(g, mt); o.castShadow = sombra; o.receiveShadow = true; this.mapa.add(o); return o; }

  /** Carteles de negocios, cruces de farmacia y afiches pegados en las paredes. */
  negocios(d) {
    const C = this.cartelesJ?.piezas; if (!C || !d.frentes) return; const de = t => C.filter(c => c.tipo === t), V = de('vertical'), H = de('horizontal'), A = de('afiche'), K = [...de('cruz'), ...de('colgante')];
    const R = (i, k) => { const s = Math.sin(i * 91.7 + k * 47.3) * 43758.5453; return s - Math.floor(s); }, luz = [], mate = [];
    d.frentes.forEach(([ax, az, bx, bz, h, st, seed], i) => { const l = Math.hypot(bx - ax, bz - az); if (l < 3.6) return; const tx = (bx - ax) / l, tz = (bz - az) / l, nx = -tz, nz = tx;
      const pone = (c, s, y0, f, tr) => { const w = c.ancho_m, H = c.alto_m, x = ax + tx * s, z = az + tz * s, dest = c.luminoso ? luz : mate;
        if (tr) for (const m of [1, -1]) { const a = m > 0 ? f + w : f, b = m > 0 ? f : f + w, e = .035 * m, X = v => x + nx * v + tx * e, Z = v => z + nz * v + tz * e; dest.push({ p: [X(a), y0, Z(a), X(b), y0, Z(b), X(b), y0 + H, Z(b), X(a), y0 + H, Z(a)], uv: c.uv, n: [tx * m, 0, tz * m] }); }
        else dest.push({ p: [x - tx * w / 2 + nx * f, y0, z - tz * w / 2 + nz * f, x + tx * w / 2 + nx * f, y0, z + tz * w / 2 + nz * f, x + tx * w / 2 + nx * f, y0 + H, z + tz * w / 2 + nz * f, x - tx * w / 2 + nx * f, y0 + H, z - tz * w / 2 + nz * f], uv: c.uv, n: [nx, 0, nz] }); };
      const r = R(seed, 1); if (h < 3.9 || st === 7) { if (r < .5) { const n = Math.min(4, l / 1.3 | 0), a = R(seed, 2) * (l - n * 1.2); for (let k = 0; k < n; k++) pone(A[(seed + k * 3) % A.length], a + .6 + k * 1.16, .55, .03); } return; }
      if (h > 7.5 && r < .15) pone(V[seed % V.length], .5 + R(seed, 3) * (l - 1), 3.7 + R(seed, 4) * .8, .22, true);
      if (l > 4.2 && r > .1 && r < .3) pone(H[(seed >> 2) % H.length], l / 2, 2.95, .2);
      if (r > .34 && r < .37) pone(K[seed % K.length], .6 + R(seed, 5) * (l - 1.2), 2.9, .15, true);
      if (r > .95) for (let k = 0; k < 2; k++) pone(A[(seed + k) % A.length], .8 + k * 1.15, .6, .03); });
    this.matCartelL ??= this.vestir(new T.MeshStandardMaterial({ map: this.tC, emissiveMap: this.tC, emissive: 0xffffff, emissiveIntensity: 0, roughness: .5, alphaTest: .4, side: T.DoubleSide }), { claves: 'cartel' });
    this.laminas(luz, this.matCartelL, true); this.laminas(mate, this.matCartel, true);
  }

  /** Tapas de cloaca, bacheo, grietas y manchas de aceite sobre el asfalto. */
  calcos(d) {
    const K = this.calcosJ?.piezas; if (!K || !this.tK || !d.ejes) return; const l = []; let s = 1; const az = () => { const v = Math.sin(s++ * 127.1) * 43758.5453; return v - Math.floor(v); };
    const reja = K.find(k => /reja|sumidero|rejilla/.test(k.nombre)), otros = K.filter(k => k !== reja), tapas = otros.filter(k => /cloaca|camara/.test(k.nombre)), resto = otros.filter(k => !/cloaca|camara/.test(k.nombre));
    const pone = (k, x, z, a, e = 1) => { const c = Math.cos(a), t = Math.sin(a), w = k.ancho_m / 2 * e, h = k.alto_m / 2 * e, y = .006, q = (u, v) => [x + c * u - t * v, y, z + t * u + c * v]; l.push({ p: [...q(-w, h), ...q(w, h), ...q(w, -h), ...q(-w, -h)], uv: k.uv, n: [0, 1, 0] }); };
    for (const e of d.ejes) { let u = 0, prox = 6 + az() * 8; for (let i = 0; i + 3 < e.p.length; i += 2) { const dx = e.p[i + 2] - e.p[i], dz = e.p[i + 3] - e.p[i + 1], L = Math.hypot(dx, dz); if (L < .01) continue; const a = Math.atan2(dz, dx); while (prox < u + L) { const t = (prox - u) / L, o = (az() - .5) * (e.w - 2.4), x = e.p[i] + dx * t - dz / L * o, z = e.p[i + 1] + dz * t + dx / L * o, r = az(); if (r < .3) pone(tapas[az() * tapas.length | 0], x, z, az() * 6.28); else { const k = resto[az() * resto.length | 0]; pone(k, x, z, a + (/parche|huella/.test(k.nombre) ? (az() - .5) * .08 : az() * 6.28), .8 + az() * .8); } prox += 3.5 + az() * 8; } u += L; } }
    manchas(d, K, pone); rieles(this, d); this.veredaC.ponerMapa(d, veredas(this, d));
    this.matCalco ??= this.vestir(new T.MeshStandardMaterial({ map: this.tK, transparent: true, depthWrite: false, roughness: .82, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -24, side: T.DoubleSide }), { claves: 'calco' });
    const o = this.laminas(l, this.matCalco, false); if (o) this.pisos.push(o);
  }

  poblar(d) {
    const nod = (g) => { const n = {}; g.traverse(o => { n[o.name] ??= o; }); return n; }; this.listos ??= (masEspecies(this.gArb), this.preparar(this.gArb, { alfa: true }), this.preparar(this.gMob), this.sinVestir(this.gHit), true); this.hitos ??= []; const A = nod(this.gArb), O = nod(this.gMob), Hh = nod(this.gHit);
    const mat = (x, y, z, a, s = 1, sy = s) => new M4().compose(new V3(x, y, z), new Q().setFromAxisAngle(ARR, -a), new V3(s, sy, s));
    const az = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
    const esp = ['jacaranda', 'platano', 'tipa', 'palmera', 'palo', 'ficus'], porE = esp.map(() => []), CC = this.veredaC.C; for (let i = 0; i < d.arboles.length; i += 4) { let e = Math.min(3, d.arboles[i + 2] | 0); if (e < 3 && e !== 1 && CC && CC.lejos(d.arboles[i], d.arboles[i + 1]) > 2.6) { const r = az(i, 8); if (r < .2) e = 4; else if (r < .32) e = 5; } const s = Math.max(.7, Math.min(1.25, d.arboles[i + 3] > 2.2 ? d.arboles[i + 3] / 9 : d.arboles[i + 3] || 1)) * (.9 + .2 * az(i, 1)); porE[e].push({ x: d.arboles[i], z: d.arboles[i + 1], m: mat(d.arboles[i], .1, d.arboles[i + 1], az(i, 2) * 6.28, s, s * (.92 + .16 * az(i, 3))) }); }
    this.mas = { arb: [] }; porE.forEach((l, e) => { if ((l.length || e < 3) && A[esp[e] + '_0']) this.mas.arb[e] = this.rodal([0, 1, 2].map(k => A[`${esp[e]}_${k}`]).filter(Boolean), this.q.ver > 600 ? [38, 120, 520] : [22, 70, 300], l, { mas: e < 3 }); });
    if (this.nivel !== 'baja') petalos(this, porE[0]); this.pastoC.ponerMapa(d);
    const suel = (nombre, l, r, o) => { if (O[nombre] && l.length) return this.rodal([O[nombre]], [r], l, o); };
    const fa = [[], []]; for (let i = 0; i < d.faroles.length; i += 4) fa[d.faroles[i + 3] === 2 ? 1 : 0].push({ x: d.faroles[i], z: d.faroles[i + 1], m: mat(d.faroles[i], .1, d.faroles[i + 1], d.faroles[i + 2]) });
    this.clima.faroles(d.faroles); this.mas.far = O.farol_avenida && this.rodal([O.farol_avenida], [330], fa[0], { mas: true }); this.farP = d.faroles; suel('farol_clasico', fa[1], 260);
    this.semR = suel('semaforo', d.semaforos.map((s, i) => ({ i, x: s.x, z: s.y, m: mat(s.x, .1, s.y, s.ang + Math.PI) })), 300); this.brillos(d);
    this.semR?.niv[0].forEach(m => { const k = /luz_roja/.test(m.nombre) ? 0 : /luz_amarilla/.test(m.nombre) ? 1 : /luz_verde/.test(m.nombre) ? 2 : -1; m.luz = k; if (k >= 0) { m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(m.max * 3), 3); m.material = this.matLente(); } });
    this.modelos = O;
    // Paradas del recorrido y carteles con el nombre de las calles.
    this.parR = null; this.calles = d.carteles; if (O.cartel_calle) this.carteleria(O.cartel_calle, d.carteles, mat);
    for (const h of d.hitos) { const n = Hh[h.modelo]; if (!n) continue; const g = new T.Group(); const F = this.fundidos ??= new Map(); if (!F.has(n)) { const q = piezas(n); F.set(n, { l: fusionar(q).map(p => { this.hitos.push(p.mt); return p; }), s: cuerpoDeSombra(q.filter(p => !(p.mt.alphaTest > 0))) }); } const f = F.get(n); for (const p of f.l) { const o = new T.Mesh(p.g, this.vestir(p.mt, { claves: 'hito', extra: s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_COLOR\n totalEmissiveRadiance*=vColor.rgb;\n#endif'); } })); o.castShadow = p.mt.alphaTest > 0; o.receiveShadow = true; g.add(o); } if (f.s) g.add(this.sombras.malla(f.s)); g.position.set(h.x, .1, h.y); g.rotation.y = -h.ang; this.mapa.add(g); }
  }

  carteleria(n, l, mat) {
    // Una lámina con todos los nombres distintos.
    const nombres = [...new Set(l.map(c => c.t))].slice(0, 256), cv = document.createElement('canvas'); cv.width = 2048; cv.height = 2048; const x = cv.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle';
    nombres.forEach((t, i) => { const X = i % 4 * 512, Y = (i >> 2) * 32; x.fillStyle = '#10212b'; x.fillRect(X, Y, 512, 32); x.strokeStyle = '#e8e8e4'; x.lineWidth = 2; x.strokeRect(X + 2, Y + 2, 508, 28); x.fillStyle = '#f4f4f0'; let s = 24; do x.font = `700 ${s--}px Archivo,sans-serif`; while (x.measureText(t).width > 490); x.fillText(t, X + 256, Y + 17); });
    const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8; const mt = this.vestir(new T.MeshStandardMaterial({ map: tx, roughness: .5, side: T.DoubleSide }), { claves: 'nombres' });
    const p = [], u = [], nn = []; for (const c of l) { const i = nombres.indexOf(c.t); if (i < 0) continue; const U = i % 4 / 4, V = 1 - (i >> 2) / 64, w = .62, h = .078, y = 2.75 + ((c.x * 7 | 0) & 1) * .22, dx = Math.cos(c.ang), dz = Math.sin(c.ang); for (const s of [1, -1]) { const ox = -dz * .012 * s, oz = dx * .012 * s, a = [c.x - dx * w * s + ox, y + h, c.y - dz * w * s + oz], b = [c.x + dx * w * s + ox, y + h, c.y + dz * w * s + oz], e = [b[0], y - h, b[2]], f = [a[0], y - h, a[2]]; p.push(...a, ...e, ...b, ...a, ...f, ...e); const e0 = [U, V], e1 = [U + .25, V], e2 = [U + .25, V - 1 / 64], e3 = [U, V - 1 / 64]; u.push(...e0, ...e2, ...e1, ...e0, ...e3, ...e2); for (let k = 0; k < 6; k++) nn.push(-dz * s, 0, dx * s); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); this.mapa.add(new T.Mesh(g, mt));
    this.mas.car = this.rodal([n], [150], l.map(c => ({ x: c.x, z: c.y, m: mat(c.x, .1, c.y, c.ang) })), { mas: true });
  }
  /** Suma a los árboles, faroles y carteles del mapa los de la ciudad de afuera que están cerca. */
  sumarCosas(l) {
    const M = this.mas; if (!M) return; const az = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); }, mat = (x, z, a, s = 1, sy = s) => new M4().compose(new V3(x, .1, z), new Q().setFromAxisAngle(ARR, -a), new V3(s, sy, s)), E = [[], [], []], F = [], C = [];
    for (const c of l) { c.arb ??= (() => { const o = [[], [], []], a = c.arboles; for (let i = 0; i < a.length; i += 4) { const k = a[i] * 3.1 + a[i + 1], s = a[i + 3]; o[a[i + 2]].push({ x: a[i], z: a[i + 1], m: mat(a[i], a[i + 1], az(k, 2) * 6.28, s * (.9 + .2 * az(k, 1)), s * (.88 + .24 * az(k, 3))) }); } return o; })(); c.far ??= Array.from({ length: c.faroles.length / 4 }, (_, i) => ({ x: c.faroles[i * 4], z: c.faroles[i * 4 + 1], m: mat(c.faroles[i * 4], c.faroles[i * 4 + 1], c.faroles[i * 4 + 2]) })); c.car ??= Array.from({ length: c.carteles.length / 3 }, (_, i) => ({ x: c.carteles[i * 3], z: c.carteles[i * 3 + 1], m: mat(c.carteles[i * 3], c.carteles[i * 3 + 1], c.carteles[i * 3 + 2]) })); c.arb.forEach((q, e) => E[e].push(...q)); F.push(...c.far); C.push(...c.car); }
    const pone = (R, q) => { if (R) R.items = q.length ? R.propios.concat(q) : R.propios; }; E.forEach((q, e) => pone(M.arb[e], q)); pone(M.far, F); pone(M.car, C); this.clima.faroles(l.length ? [this.farP, ...l.map(c => c.faroles)].flat() : this.farP); this.repartido = null;
  }

  /** Refugios de las paradas del recorrido elegido. */
  ponerRecorrido(r, hora, clima) {
    if (this.parG) { this.sombras.baja(this.parG); this.mapa.remove(this.parG); this.parG.traverse(o => { if (o.isMesh && !o.userData.cartel) o.geometry.dispose(); }); } this.parG = new T.Group(); this.mapa.add(this.parG); let O = null; this.gMob.traverse(o => { if (o.name === 'parada') O ??= o; }); const noche = HORAS[hora]?.noche ?? 0; this.clima.borrarHuellas();
    const postes = [], todas = []; this.refugios = r.paradas.filter(p => p.t !== 'poste').map(p => [p.x - Math.sin(p.a) * 1.7, p.y + Math.cos(p.a) * 1.7, p.a]); r.paradas.forEach((p, i) => { if (!O) return; if (p.t === 'poste') { postes.push(p); return; } const c = O.clone(true); const g = new T.Group(); c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); g.add(c); const nx = -Math.sin(p.a), nz = Math.cos(p.a); g.position.set(p.x + nx * 1.7, .14, p.y + nz * 1.7); g.rotation.y = -(p.a - Math.PI / 2);
      g.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; if (/cartel_parada/.test(o.material.name)) { const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; const x = cv.getContext('2d'); x.fillStyle = '#12386f'; x.fillRect(0, 0, 1024, 256); x.fillStyle = '#f7c21a'; x.fillRect(0, 206, 1024, 50); x.fillStyle = '#fff'; x.textAlign = 'center'; let s = 120; do x.font = `800 ${s -= 4}px Archivo,sans-serif`; while (x.measureText(p.n).width > 960); x.fillText(p.n, 512, 142); x.fillStyle = '#12386f'; x.font = '800 38px Archivo,sans-serif'; x.fillText('LÍNEA 1010', 512, 244); const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.flipY = false; o.material = this.vestir(new T.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .05 + noche * .85, roughness: .4 }), { claves: 'parada' }); o.material.userData.cartel = 1; } }); g.userData.p = 1; todas.push(g); });
    // Todas las paradas en pocas mallas; los carteles quedan sueltos porque cada uno dice otra cosa.
    const q = []; for (const g of todas) { const l = piezas(g, new M4()); q.push(...l.filter(p => !/cartel_parada/.test(p.nombre) && !p.mt.userData.cartel)); for (const p of l) if (p.mt.userData.cartel) { const o = new T.Mesh(p.g, p.mt); o.userData.cartel = 1; o.matrixAutoUpdate = false; o.matrix.copy(p.m); o.receiveShadow = true; this.parG.add(o); } }
    if (q.length) { for (const p of fusionar(q)) { const o = new T.Mesh(p.g, this.vestir(p.mt, { claves: 'gl' })); o.receiveShadow = true; this.parG.add(o); } this.parG.add(this.sombras.malla(cuerpoDeSombra(q))); }
    // Donde la vereda es angosta va un poste con el cartel.
    for (const p of postes) { const nx = -Math.sin(p.a), nz = Math.cos(p.a), o = new T.Mesh(this.escena.geo('poste'), this.escena.mt); o.position.set(p.x + nx * .45, .14, p.y + nz * .45); o.castShadow = true; this.parG.add(o); const gA = this.escena.grupo; this.escena.grupo = this.parG; const l = this.escena.letrero('', .95, .7, (x, w, h) => { x.fillStyle = '#12386f'; x.fillRect(0, 0, w, h); x.fillStyle = '#f7c21a'; x.fillRect(0, h * .68, w, h * .32); x.textAlign = 'center'; x.textBaseline = 'middle'; let s = 46; x.fillStyle = '#fff'; do x.font = `800 ${s -= 2}px Archivo,sans-serif`; while (x.measureText(p.n).width > w - 16); x.fillText(p.n, w / 2, h * .34); x.fillStyle = '#12386f'; x.font = '900 40px Archivo,sans-serif'; x.fillText('1010', w / 2, h * .85); }, p.x + nx * .95, 2.75, p.y + nz * .95, p.a + Math.PI, .1); l.userData.cartel = 1; this.escena.grupo = gA; }
    this.fijar(); this.luces(hora, clima);
  }

  // ── Cuadro ──
  /** Dibuja la escena dada vuelta respecto del piso, para verla en el asfalto mojado. */
  reflejar() {
    const c = this.cam, R = this.camR, r = this.r, D = this.tmpD ??= new V3(), Pl = this.tmpP ??= new T.Plane(), N = this.tmpN ??= new V3(), cp = this.tmpC ??= new T.Vector4(), q = this.tmpQ ??= new T.Vector4();
    this.rtR ??= new T.WebGLRenderTarget(Math.max(2, this.cv.width / this.q.reflejos | 0), Math.max(2, this.cv.height / this.q.reflejos | 0), { type: T.HalfFloatType });
    c.getWorldDirection(D); R.position.set(c.position.x, -c.position.y, c.position.z); R.up.set(c.up.x, -c.up.y, c.up.z); R.lookAt(R.position.x + D.x, R.position.y - D.y, R.position.z + D.z); R.near = c.near; R.far = c.far; R.updateMatrixWorld(); R.projectionMatrix.copy(c.projectionMatrix);
    this.u.uMatR.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(R.projectionMatrix).multiply(R.matrixWorldInverse);
    // Corta todo lo que queda abajo del piso.
    Pl.setFromNormalAndCoplanarPoint(N.set(0, 1, 0), this.tmpO ??= new V3(0, .02, 0)).applyMatrix4(R.matrixWorldInverse); cp.set(Pl.normal.x, Pl.normal.y, Pl.normal.z, Pl.constant); const p = R.projectionMatrix.elements;
    q.set((Math.sign(cp.x) + p[8]) / p[0], (Math.sign(cp.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]); cp.multiplyScalar(2 / cp.dot(q)); p[2] = cp.x; p[6] = cp.y; p[10] = cp.z + 1; p[14] = cp.w; R.projectionMatrixInverse.copy(R.projectionMatrix).invert();
    const fuera = [this.manchas.m, this.manchas.faros, this.lluvia.cu, this.lluvia.gotea, this.lluvia.rocio, ...this.pisos, this.flechas, this.zona, this.pin, this.clima.gotas, this.clima.salpica, this.clima.huellas, this.clima.haz, this.nb.interior, this.cabina.g, this.nb.colgantes, this.nb.flecos, this.nb.volante, ...(this.sect ?? []).filter(s => s.o && Math.hypot(s.cx - c.position.x, s.cz - c.position.z) > 420).map(s => s.o)].filter(o => o?.visible); fuera.forEach(o => o.visible = false);
    const au = r.shadowMap.autoUpdate, tm = r.toneMapping; r.shadowMap.autoUpdate = false; r.toneMapping = T.NoToneMapping; this.u.uReflejo.value = 0; this.u.tReflejo.value = this.tR; r.setRenderTarget(this.rtR); r.clear(); r.render(this.esc, R); r.setRenderTarget(null); r.shadowMap.autoUpdate = au; r.toneMapping = tm; fuera.forEach(o => o.visible = true);
    this.u.tReflejo.value = this.rtR.texture; this.u.uReflejo.value = 1;
  }

  cuadro(e, vista, dt) {
    const h = e.hud, r = this.r, noche = this.noche ?? 0; this.reloj += dt; this.cuadros++; this.u.uT.value = this.u.uReloj.value = this.reloj; r.info.reset();
    const b = this.bus; b.position.set(h[31], h[35], h[32]); b.rotation.set(h[38] + h[90] * .014, -h[34], h[36], 'YZX'); this.u.uBus.value.set(h[31], h[32], Math.cos(h[34]), Math.sin(h[34]));
    const N = this.nb, od = -h[92] / .5; for (const k of ['rueda_di', 'rueda_dd', 'rueda_ti', 'rueda_td']) if (N[k]) { N[k].rotation.order = 'YXZ'; N[k].rotation.z = od; if (k[7] === 'i' || k[7] === 'd') if (k.startsWith('rueda_d')) N[k].rotation.y = -h[37] * .5; }
    if (N.volante) { N.volante.userData.q0 ??= N.volante.quaternion.clone(); N.volante.quaternion.copy(N.volante.userData.q0).multiply((this.tmpG ??= new Q()).setFromAxisAngle(EJX, h[37] * 4.2)); }
    for (const [k, v] of [['aguja_velocidad', Math.min(Math.abs(h[5]) * 3.6 / 100, 1)], ['aguja_bronca', h[3] / 100]]) if (N[k]) { const n = N[k]; n.userData.q0 ??= n.quaternion.clone(); n.quaternion.copy(n.userData.q0).multiply((this.tmpG ??= new Q()).setFromAxisAngle(EJX, v * (this.barrido ?? 4.2))); }
    const p = h[90] * h[90] * (3 - 2 * h[90]); for (const [k, s] of [['puerta_da', 1], ['puerta_db', -1], ['puerta_ta', 1], ['puerta_tb', -1]]) if (N[k]) { N[k].userData.y0 ??= N[k].rotation.y; N[k].rotation.y = N[k].userData.y0 + s * p * 1.42 * (this.signoPuerta ?? 1); }
    if (N.colgantes) N.colgantes.rotation.x = h[91] * .5; if (N.flecos) N.flecos.rotation.x = h[91] * .12; if (this.techo) this.techo.visible = vista !== 2; this.somBus[0].userData.si = vista !== 2; this.somBus[1].userData.si = vista === 2;
    const emi = (n, c, v) => this.mb[n]?.forEach(m => { m.emissive.set(c); m.emissiveIntensity = v; }); emi('luz_freno', 0xff1206, h[94] ? 3.2 : noche * .7); emi('faro', 0xfff0d2, noche > .1 || this.u.uMojado.value ? 1.5 + noche * 2.5 : .15); emi('luz_interior', 0xfff2de, Math.max(.05, noche * 1.6)); emi('tablero_luces', 0xffa040, noche > .3 ? 1.4 : .4); emi('pantalla', 0x66ffa0, .8);
    const gi = Math.floor(this.reloj * 2.6) % 2; emi('luz_giro_izq', 0xff8a10, h[37] < -.45 && gi ? 3 : 0); emi('luz_giro_der', 0xff8a10, (h[37] > .45 || h[33]) && gi ? 3 : 0); this.luzInt.forEach(l => l.intensity = noche * 3.2);
    this.cabina.cuadro(h, vista, dt, this.manos !== false);
    // Cámara.
    const cam = this.cam; cam.position.set(h[22], h[24], h[23]); cam.up.set(...(vista === 0 ? [h[28], h[30], h[29]] : [0, 1, 0])); cam.lookAt(h[22] + h[25], h[24] + h[27], h[23] + h[26]); cam.fov = e.fov; cam.near = vista === 0 ? .06 : .25; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    this.mira.poner(cam); this.manchas.empezar(); this.lluvia.empezar(); this.manchas.poner(h[31], 0, h[32], h[34], 5.5, 1.22, .55, .82); this.autosEn(e.cars, h, noche, dt); if (e.salto) this.gente.olvidar?.(); this.escena.cuadro(h, e.mem.f, e.mem.u, e.mem.props, dt); { const [I, n] = this.escena.sumar(e.inst, e.n, h); this.gente.poner?.(I, n, h, dt); } this.chicos(e, h);
    this.cuadras(cam.position.x, cam.position.z, e.salto); this.ciudad?.cuadro(cam.position.x, cam.position.z, e.salto);
    // Un grupo por cuadro: así el trabajo se reparte y no hay un tirón cada tanto.
    if (e.salto || this.repartido !== this.rodales) { for (const R of this.rodales) this.repartir(R, cam.position.x, cam.position.z); this.repartido = this.rodales; } else if (this.rodales.length) this.repartir(this.rodales[this.cuadros % this.rodales.length], cam.position.x, cam.position.z);
    this.tamizar('imagen'); this.mostrar('imagen');
    if (e.lamp && this.semR) { const R = this.semR, c = this.colSem ??= [new T.Color(4.6, .05, .02), new T.Color(4.4, 1.9, .03), new T.Color(.03, 3., .75)], of = this.colOf ??= new T.Color(.02, .02, .02); this.prender(e.lamp); if (noche > .2 && this.q.rebote) { const c = this.cam.position, l = this.cercaS ??= []; l.length = 0; for (const i of R.cerca) { const q = R.items[i]; l.push([Math.hypot(q.x - h[31] - Math.cos(h[34]) * 9, q.z - h[32] - Math.sin(h[34]) * 9), q]); } l.sort((a, b) => a[0] - b[0]); for (let i = 0; i < 4; i++) { const v = this.u.uSem.value[i], q = l[i]; if (!q || q[0] > 60) { v.w = 0; continue; } const s = e.lamp[q[1].i], a = this.semD[q[1].i].ang + Math.PI; v.set(q[1].x + Math.cos(a) * 1.2, q[1].z + Math.sin(a) * 1.2, s === 0 ? 0 : s === 1 ? 1 : 2, Math.min(1, (60 - q[0]) / 15)); } } for (const m of R.niv[0]) { if (m.luz < 0) continue; for (let i = 0; i < R.cerca.length && i < m.max; i++) { const s = e.lamp[R.items[R.cerca[i]].i]; m.setColorAt(i, (m.luz === 0 ? s === 0 : m.luz === 1 ? s === 1 : s === 2) ? c[m.luz] : of); } m.instanceColor.needsUpdate = true; } }
    { const x = cam.position.x + h[25] * 45, z = cam.position.z + h[26] * 45, l = []; if (noche > .1 || this.u.uNoche.value > .1) { for (const q of this.sect ?? []) if (q.luces && Math.hypot(q.cx - x, q.cz - z) < 330) l.push(q.luces); for (const c of this.ciudad?.cerca ?? []) if (c.luces && c.d < 200) l.push(...c.luces); } this.vidrieras.cuadro(x, z, l); }
    // De afuera, lo que queda entre la cámara y el colectivo se vuelve hueco.
    this.u.uFoco.value.set(h[31], 2.4, h[32], vista === 1 && this.recorta !== false ? 1 : 0); this.ahuecar(cam.position, h[31], h[32]);
    if (vista === 0 && this.meshEsp && this.cuadros % this.q.espejo === 0) { const c = this.camEsp; this.u.uReflejo.value = 0; this.u.tReflejo.value = this.tR; c.position.set(h[140], h[142], h[141]); c.up.set(h[28], h[30], h[29]); c.lookAt(h[140] + h[143], h[142] + h[145], h[141] + h[144]); c.updateMatrixWorld(); this.meshEsp.visible = false; this.esc.updateMatrixWorld(); this.miraE.poner(c); this.tamizar('espejo'); this.mostrar('espejo'); this.contar(true); const tm = r.toneMapping, au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.toneMapping = T.NoToneMapping; r.setRenderTarget(this.rtEsp); r.clear(); r.render(this.esc, c); r.setRenderTarget(null); r.toneMapping = tm; r.shadowMap.autoUpdate = au; this.meshEsp.visible = true; this.mostrar('imagen'); this.contar(false); }
    // El ojo se acostumbra: abre en la calle angosta y cierra al salir a la avenida, en un par de segundos.
    if (this.acostumbra && this.cieloC) { const C = this.cieloC, px = (h[31] + Math.cos(h[34]) * 14 - C.x) / C.k | 0, pz = (h[32] + Math.sin(h[34]) * 14 - C.z) / C.k | 0, v = px >= 0 && pz >= 0 && px < C.w && pz < C.h ? C.d[pz * C.w + px] / 255 : .8, t = Math.min(1, Math.max(0, (v - .30) / .5)), q = 1 + (1.15 - 1.2 * t * t * (3 - 2 * t)) * (this.noche > .2 ? .45 : 1); this.ojo = this.ojo == null || e.salto ? q : this.ojo + (q - this.ojo) * Math.min(1, dt * .8); this.r.toneMappingExposure = this.expo * this.final.brillo * this.ojo; }
    // Moja rápido y seca despacio. Las gotas corren según la velocidad: quieto, para abajo; andando, para arriba y para atrás.
    if (this.meta) { const u = this.u, M = this.meta; if (u.uMojado.value !== M.moja) u.uMojado.value += Math.max(-dt * .025, Math.min(dt * .12, M.moja - u.uMojado.value)); if (u.uLluvia.value !== M.lluvia) u.uLluvia.value += Math.max(-dt * .15, Math.min(dt * .2, M.lluvia - u.uLluvia.value)); const v = Math.abs(h[5]), c = u.uCorre.value, f = v < 5 ? -.05 - .01 * v : Math.min(.55, (v - 5) * .05); c.z = f; c.x += f * dt; c.y -= Math.min(.8, v * .05) * dt; }
    const locales = () => [...(this.sect ?? []).filter(q => q.luces && Math.hypot(q.cx - h[31], q.cz - h[32]) < 300).map(q => q.luces), ...(this.ciudad?.cerca ?? []).filter(q => q.luces && q.d < 200).flatMap(q => q.luces)]; this.frentes.cuadro(cam.position.x, cam.position.z, noche, locales);
    this.pastoC.cuadro(cam.position.x, cam.position.z, cam.position.y); this.veredaC.cuadro(cam.position.x, cam.position.z); this.balcones.cuadro(cam.position.x, cam.position.z, () => [...(this.sect ?? []).filter(q => q.frentes && Math.hypot(q.cx - cam.position.x, q.cz - cam.position.z) < 260).map(q => q.frentes), ...(this.ciudad?.cerca ?? []).filter(q => q.frentes && q.d < 200).flatMap(q => q.frentes)]);
    this.lluvia.cuadro(h[31], h[32], locales, this.refugios, this.luzCambio);
    this.manchas.cerrar(noche, this.u.uMojado.value); this.clima.cuadro(h, this.cv.height); this.csm.update(); this.esc.updateMatrixWorld();
    // Las sombras de lejos se renuevan cuadro por medio, o cada tres en baja y media: cuestan mucho y casi no cambian.
    this.csm.lights.forEach((l, i) => { if (!i) return; l.shadow.autoUpdate = false; l.shadow.needsUpdate = e.salto || this.cuadros < 4 || (this.cuadros + i) % (this.q.gtao ? 2 : 3) === 0; });
    this.sombrear(); if (this.entorno) { if (e.salto) this.entorno.olvidar(); if (this.q.reflejos) this.entorno.cuadro(h); else this.u.uCuboP.value.w = 0; }
    if (this.q.reflejos && this.u.uMojado.value > .5) { this.tamizar('reflejo'); this.mostrar('reflejo'); this.reflejar(); this.mostrar('imagen'); } else this.u.uReflejo.value = 0;
    this.u.uFunde.value = 1; this.comp.render(dt); this.u.uFunde.value = 0; return cam;
  }

  /** Hace girar y doblar las ruedas en la placa: `giro` trae el ángulo recorrido y el volante de cada auto. */
  rodar(s) {
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 eje; attribute vec2 giro;
      vec3 ruedaN(vec3 n){ if(eje.w<.5) return n; float c=cos(giro.x/max(eje.y,.1)),s=-sin(giro.x/max(eje.y,.1)); n.xy=vec2(c*n.x-s*n.y,s*n.x+c*n.y); if(eje.w>1.5){ float a=cos(giro.y),b=-sin(giro.y); n.xz=vec2(a*n.x+b*n.z,-b*n.x+a*n.z); } return n; }`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal=ruedaN(objectNormal);').replace('#include <begin_vertex>', '#include <begin_vertex>\nif(eje.w>.5) transformed=eje.xyz+ruedaN(transformed-eje.xyz);');
  }
  autosEn(c, h, noche, dt = 0) {
    const X = this.tmpA ??= { m: new M4(), q: new Q(), p: new V3(), u: new V3(1, 1, 1) }, moja = this.u.uMojado.value, cx = this.cam.position.x, cz = this.cam.position.z, lejos = this.csm.maxFar + 30; this.rotulos.empezar(); for (const t of this.autos) { t.n = 0; for (const k of t) k.n = 0; }
    // Los autos de un choque, que no manejan: quedan cruzados y con las balizas prendidas.
    for (const [x, z, a, kind, color, roll] of this.escena?.autos ?? []) { if (Math.hypot(x - cx, z - cz) > 160) continue; const t = this.autos[kind], k = t.find(k => !k.lod) ?? t[0]; if (k.n >= 150) continue; X.m.compose(X.p.set(x, roll ? .25 : 0, z), X.q.setFromEuler((X.e ??= new T.Euler()).set(roll ?? 0, -a, 0, 'YXZ')), X.u); X.m.toArray(k.matriz.array, k.n * 16); if (t.sombra && t.n < 150) X.m.toArray(t.ms, t.n++ * 16); const b = Math.floor(this.reloj * 2.4) % 2 ? 4 : .05; k.luz.array.fill(b, k.n * 2, k.n * 2 + 2); (this.tmpK ??= new T.Color()).setHex(color).toArray(k.pin.array, k.n * 3); k.giro.array.fill(0, k.n * 2, k.n * 2 + 2); k.n++; }
    // Primero los que están a la vista, en la imagen o reflejados; los demás van atrás y solo los usa el espejo.
    const ord = this.ord ??= [], W = this.mira, moj = !!this.q.reflejos && moja > .5; ord.length = 0; let nv = 0; for (const ve of [true, false]) { for (let i = 0; i < c.n; i++) { const o = i * c.w; if (!c.u[o]) continue; const x = c.f[o + 2], z = c.f[o + 3], g = c.u[o + 1] === 7 ? 6.5 : 3.2; if ((W.ve(x, 1.2, z, g) || (moj && W.ve(x, -1.2, z, g))) === ve) ord.push(i); } if (ve) nv = ord.length; }
    for (let w = 0; w <= ord.length; w++) {
      if (w === nv) for (const t of this.autos) for (const k of t) k.nv = k.n; if (w === ord.length) break;
      const i = ord[w], o = i * c.w, st = c.u[o]; const t = this.autos[c.u[o + 1] % 8]; if (!t) continue; const x = c.f[o + 2], z = c.f[o + 3], d = Math.hypot(x - cx, z - cz), k = t.find(k => k.lod === (t.hayL && (d > 60 || w >= nv) ? 1 : 0)) ?? t[0]; if (k.n >= 150) continue;
      // La carrocería cabecea al frenar y se recuesta al doblar; las motos se meten en la curva.
      const Y = (this.cuerpo ??= Array.from({ length: 150 }, () => ({ v: 0, p: 0, r: 0 })))[i], v = c.f[o + 8], moto = c.u[o + 1] === 6, g = Math.min(1, dt * 7); if (dt > 0) { const ac = st === 1 ? Math.max(-9, Math.min(9, (v - Y.v) / dt)) : 0; Y.v = v; Y.p += (Math.max(-.030, Math.min(.018, ac * .0045)) - Y.p) * g * .6; Y.r += ((st === 1 ? c.f[o + 31] * Math.min(v, 9) * (moto ? .075 : -.0065) : 0) - Y.r) * g; }
      X.m.compose(X.p.set(x, 0, z), X.q.setFromEuler((X.e ??= new T.Euler()).set(Y.r, -c.f[o + 4], Y.p, 'YXZ')), X.u); if (k.gira) { k.giro.array[k.n * 2] = c.f[o + 13] % 1000; k.giro.array[k.n * 2 + 1] = c.f[o + 31] * .9; } X.m.toArray(k.matriz.array, k.n * 16); if (c.u[o + 1] === 7 && d < 130) this.rotulos.sumar(X.m, c.u[o + 11]); if (t.sombra && d < lejos) X.m.toArray(t.ms, t.n++ * 16);
      const est = st === 3, ch = st === 2 && Math.floor(this.reloj * 2.4) % 2, fr = c.f[o + 12] > .5, v1 = est ? .02 : fr || ch ? 3.2 : noche * .8 + .02, v2 = this.saluda?.i === i && this.reloj < this.saluda.t ? (Math.floor(this.reloj * 7) % 2 ? 9 : .1) : est ? .02 : noche > .1 || moja ? 2 + noche * 3 : .12, col = this.tmpK ??= new T.Color();
      k.luz.array[k.n * 2] = v1; k.luz.array[k.n * 2 + 1] = v2; col.setHex(c.u[o + 11]).toArray(k.pin.array, k.n * 3); k.n++; if (w < nv && d < 150) { this.manchas.auto(x, z, c.f[o + 4], c.u[o + 1]); if (moja > .3 && st === 1 && d < 60) this.lluvia.rueda(x, z, c.f[o + 4], Math.abs(v), c.u[o + 1] === 7 ? 3.4 : c.u[o + 1] === 6 ? .8 : 1.35); if (noche > .2 && st !== 3) this.manchas.faro(x, z, c.f[o + 4], fr || ch ? .5 : .12); }
    }
    this.rotulos.cerrar(noche);
    for (const t of this.autos) { for (const k of t) for (const a of [k.matriz, k.pin, k.luz, ...(k.gira ? [k.giro] : [])]) subir(a, k.n); } this.contar(false);
  }
  /** Cuántos autos y personas dibuja la pasada que viene: todos para el espejo, los que están a la vista para el resto. */
  contar(todos) { for (const t of this.autos) for (const k of t) { const n = todos ? k.n : k.nv; for (const m of k.m) { m.count = n; m.visible = n > 0; } } this.gente?.contar?.(todos);
  }

  chicos(e, h) {
    const { m, q, P, S, c } = this.tmpH ??= { m: new M4(), q: new Q(), P: new V3(), S: new V3(), c: new T.Color() }; let n = 0; const p = e.parts;
    for (let i = 0; i < p.n; i++) {
      const o = i * p.w, t = p.f[o]; if (t <= 0) continue; const k = t / p.f[o + 1], r0 = p.f[o + 8], chispa = r0 < .2, r = chispa ? r0 * 1.6 * k : r0 * (3.1 - 1.9 * k); P.set(p.f[o + 2], p.f[o + 4] + (chispa ? 0 : (1 - k) * .35), p.f[o + 3]);
      m.compose(P, this.cam.quaternion, S.setScalar(r)); this.partG.setMatrixAt(n, m); c.setHex(p.u[o + 9]).toArray(this.partC.array, n * 3); this.partV.setXYZW(n++, chispa ? 1 : Math.min(1, (1 - k) * 7) * k * .62, chispa ? 1 : 0, i * 2.4 + (1 - k) * .8, i * 7.3);
    } this.partG.count = n; this.partG.visible = n > 0; if (n) { subir(this.partG.instanceMatrix, n); subir(this.partC, n); subir(this.partV, n); }
    n = 0; for (let k = 0; k < 12; k++) { const o = 150 + k * 4; if (!h[o + 3]) continue; const s = 1 + .12 * Math.sin(this.reloj * 6 - k * .8); m.compose(P.set(h[o], .035, h[o + 1]), q.setFromAxisAngle(ARR, -h[o + 2]), S.set(s, 1, s)); this.flechas.setMatrixAt(n++, m); } this.flechas.count = n; this.flechas.instanceMatrix.needsUpdate = true;
    const s = e.parada; this.zona.visible = this.pin.visible = !!s; if (s) { this.zona.position.set(s.x, .03, s.y); this.zona.rotation.y = -s.a; this.zona.material.color.set(h[33] ? this.guia?.listo ?? 0x3fe07a : 0xffc41f); this.pin.position.set(s.x - Math.sin(s.a) * .6, 4.6 + Math.sin(this.reloj * 3) * .2, s.y + Math.cos(s.a) * .6); this.pin.rotation.y = this.reloj * 2; this.pin.material.color.copy(this.zona.material.color); }
  }
}
