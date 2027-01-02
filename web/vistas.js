// Qué se dibuja en cada pasada. La escena se dibuja varias veces por cuadro (la imagen, el espejo, el reflejo del piso
// y las sombras) y antes las cuatro mandaban todos los árboles, autos y postes, estuvieran a la vista o no.
import * as T from './three.js';
import { subir } from './fusion.js';
const M = new T.Matrix4();

/** Lo que entra en una cámara: seis planos guardados seguidos, para preguntar rápido por muchas esferas. */
export class Mira {
  constructor() { this.p = new Float64Array(24); this.f = new T.Frustum(); }
  poner(cam) { this.f.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); this.f.planes.forEach((q, i) => { this.p[i * 4] = q.normal.x; this.p[i * 4 + 1] = q.normal.y; this.p[i * 4 + 2] = q.normal.z; this.p[i * 4 + 3] = q.constant; }); return this; }
  ve(x, y, z, r) { const p = this.p; for (let i = 0; i < 24; i += 4) if (p[i] * x + p[i + 1] * y + p[i + 2] * z + p[i + 3] < -r) return false; return true; }
}

/** Centro y radio de una cosa repartida, en el mundo. Se calcula una vez; si se mueve, hay que borrar `c`. */
export const esfera = (it, e) => { if (it.c && it.cx === it.x && it.cz === it.z) return it.c; const m = it.m.elements, s = Math.max(Math.hypot(m[0], m[1], m[2]), Math.hypot(m[4], m[5], m[6])), y = e.y; it.cx = it.x; it.cz = it.z; return it.c = [m[4] * y + m[12], m[5] * y + m[13], m[6] * y + m[14], e.r * s]; };

/** Una lista de copias en la placa. Solo vuelve a subir si cambió quién está adentro. */
export class Lista {
  constructor(max) { this.max = max; this.at = new T.InstancedBufferAttribute(new Float32Array(max * 16), 16); this.at.setUsage(T.DynamicDrawUsage); this.quien = new Int32Array(max).fill(-1); this.n = 0; this.v = 0; this.cambio = true; }
  empezar() { this.v = 0; }
  sumar(i, it) { const v = this.v; if (v >= this.max) return; if (this.quien[v] !== i || this.cambio) { this.quien[v] = i; it.m.toArray(this.at.array, v * 16); this.toco = true; } this.v++; }
  cerrar() { if (this.toco) subir(this.at, this.v); this.n = this.v; this.toco = this.cambio = false; }
}

/** Las sombras de un grupo de cosas iguales: una lista por cascada, así la de cerca no dibuja lo de toda la avenida.
 *  `piezas` son pares [geometría, material]; sin material usa uno liso. */
export class Sombrario {
  constructor(mot, piezas, max, padre) {
    this.listas = mot.csm.lights.map(() => new Lista(max)); this.m = [];
    mot.csm.lights.forEach((luz, i) => { const L = this.listas[i]; for (const [g, mt] of piezas) { const m = mot.sombras.muchas(g, L.at, max); if (mt) m.material = mt; m.onBeforeShadow = (r, o, c, cs) => { m.count = cs === luz.shadow.camera ? L.n : 0; }; m.onAfterShadow = () => { m.count = 1; }; m.count = 1; padre.add(m); this.m.push(m); } });
  }
}

/** Mete todo un auto en una sola malla: cada punto recuerda de qué material era (`pieza`: clase, rugosidad, metal).
 *  Clases: 0 con textura, 1 color liso, 2 pintura, 3 luz de freno, 4 faro. Las cubiertas van aparte, tienen su propia textura. */
export const CLASE = m => /^pintura$/.test(m.name) ? 2 : /^luz_freno/.test(m.name) ? 3 : /^faro/.test(m.name) ? 4 : m.map ? 0 : 1;
export function unSoloCuerpo(mt) {
  mt.vertexColors = true; mt.color.setRGB(1, 1, 1); mt.roughness = mt.metalness = 1; mt.emissiveMap = null; mt.emissive.setRGB(0, 0, 0);
  return s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 pieza,pin; attribute vec2 luz; varying vec3 vPieza,vPin; varying vec2 vLuz;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvPieza=pieza; vPin=pin; vLuz=luz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPieza,vPin; varying vec2 vLuz;')
      .replace('#include <map_fragment>', 'bool conTex=vPieza.x<.5||vPieza.x>2.5;\nif(conTex){\n#include <map_fragment>\n}').replace('#include <color_fragment>', '#include <color_fragment>\nif(vPieza.x>1.5&&vPieza.x<2.5) diffuseColor.rgb*=vPin;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif(vPieza.y>=0.) roughnessFactor=vPieza.y;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif(vPieza.y>=0.) metalnessFactor=vPieza.z;')
      .replace('#include <emissivemap_fragment>', 'if(vPieza.x>2.5) totalEmissiveRadiance=diffuseColor.rgb*(vPieza.x<3.5?vec3(1.,.0070,.0024)*vLuz.x:vec3(1.,.8714,.6308)*vLuz.y);');
  };
}
