// Lo que refleja el colectivo: la calle de verdad, en un cubo chico que se va renovando de a una cara por cuadro.
// Los autos de al lado usan el mismo cubo. Lo que está lejos usa la calle inventada de `calleEn`, en motor.js.
import * as T from './three.js';
const ORDEN = [0, 4, 1, 5, 2, 0, 4, 1, 5, 3];   // Los costados, el doble de seguido que el cielo y el piso.

export class Entorno {
  constructor(mot, lado) {
    this.mot = mot; this.rt = new T.WebGLCubeRenderTarget(lado, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); this.cam = new T.CubeCamera(.4, 230, this.rt);
    this.cam.coordinateSystem = mot.r.coordinateSystem; this.cam.updateCoordinateSystem(); this.nada = new T.WebGLCubeRenderTarget(1); this.k = 0; this.listas = 0; mot.u.uCubo.value = this.nada.texture;
  }
  /** Vuelve a empezar: la próxima vez dibuja las seis caras juntas. */
  olvidar() { this.listas = 0; }
  cuadro(h) {
    const M = this.mot, r = M.r, u = M.u, c = this.cam; u.uCubo.value = this.nada.texture; u.uCuboP.value.w = 0; c.position.set(h[31], 2.1, h[32]); c.updateMatrixWorld(true);
    const deja = new Set([M.mapa, M.ciudad?.g, M.domo, ...M.autos.flatMap(t => t.flatMap(k => k.m))]), fuera = M.esc.children.filter(o => o.visible && o !== M.bus && !deja.has(o) && !o.isLight && o.type !== 'Object3D');
    // Del colectivo se esconden las mallas y no el grupo: adentro tiene luces, y si cambia la cantidad de luces se rearma cada material.
    if (!this.bus) { this.bus = []; M.bus.traverse(o => { if (o.isMesh || o.isPoints) this.bus.push(o); }); } for (const o of this.bus) if (o.visible) fuera.push(o); fuera.forEach(o => o.visible = false);
    const tm = r.toneMapping, au = r.shadowMap.autoUpdate; r.toneMapping = T.NoToneMapping; r.shadowMap.autoUpdate = false; u.uReflejo.value = 0; u.tReflejo.value = M.tR; const foco = u.uFoco.value.w; u.uFoco.value.w = 0;
    const caras = this.listas ? [ORDEN[this.k++ % ORDEN.length]] : [0, 1, 2, 3, 4, 5]; M.contar(true);
    for (const f of caras) { const q = c.children[f]; M.miraE.poner(q); M.tamizar('espejo'); M.mostrar('espejo'); r.setRenderTarget(this.rt, f); r.clear(); r.render(M.esc, q); }
    r.setRenderTarget(null); M.mostrar('imagen'); M.contar(false); r.toneMapping = tm; r.shadowMap.autoUpdate = au; u.uFoco.value.w = foco; fuera.forEach(o => o.visible = true); this.listas = 1;
    u.uCubo.value = this.rt.texture; u.uCuboP.value.set(h[31], 2.1, h[32], 1);
  }
}
