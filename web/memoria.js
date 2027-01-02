// Cómo está armada la memoria que comparten la página y Blood. El orden es el de `G` en base.blood.
// Cada renglón: nombre, cantidad de elementos y palabras de 32 bits por elemento.
export const MAPA = [['nodes', 24000, 5], ['edges', 38000, 10], ['epts', 100000, 3], ['out0', 24001, 1], ['outs', 76000, 1], ['segs', 200000, 5], ['posts', 30000, 3], ['cell0', 120001, 1], ['items', 700000, 1], ['curb0', 20001, 1], ['cpts', 140000, 3], ['slots', 12000, 4], ['lights', 4000, 2], ['route', 4000, 3], ['halts', 16, 4], ['crosses', 120, 3], ['houses', 20000, 8], ['corners', 220000, 3], ['roofs', 700000, 1], ['skins', 48, 8], ['cseg', 110000, 5], ['ccell', 180001, 1], ['citems', 600000, 1], ['glow', 24000, 1], ['fronts', 24000, 1]];
export const OF = {};
{ let p = 64; MAPA.forEach(([n, c, w], i) => { OF[n] = { p, w, i, c }; p += c * w; }); for (const [n, c] of [['hud', 256], ['inst', 1900], ['cars', 150 * 32], ['parts', 160 * 10], ['lamp', 4000], ['props', 6000 * 12], ['obst', 48 * 3], ['shut', 8], ['ask', 16]]) { OF[n] = { p }; p += c; } OF.v = { p }; }
// Modos de juego: cuánto pesa cada macana, cuánto tiempo hay y cuántos autos andan.
export const MODOS = {
  recorrido: { bronca: 1, tiempo: 1, transito: 46 },
  pico: { bronca: 1.35, tiempo: .86, transito: 64 },
  paseo: { bronca: .5, tiempo: 1, transito: 30, libre: true },
};
