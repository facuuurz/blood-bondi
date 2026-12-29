// Expande gente.bin (malla + huesos + claves) a texturas de animacion por vertice (VAT). Ver GENTE.md.
// Sin dependencias: anda en el navegador, en un worker y en Node.
export function expandirLod(json, buffer, persona, lod, componentes = 3) {
  const p = typeof persona === 'number' ? json.personas[persona] : json.personas.find(q => q.nombre === persona)
  const l = p.lods[lod], V = l.vertices, F = json.cuadros, H = p.huesos, C = componentes
  const lo = json.caja.min, hi = json.caja.max, sx = hi[0] - lo[0], sy = hi[1] - lo[1], sz = hi[2] - lo[2]
  const rot = new Int16Array(buffer, p.rot, F * H * 4), tra = new Int16Array(buffer, p.tras, F * H * 3)
  const p0 = new Int16Array(buffer, l.pos, V * 3), n0 = new Int8Array(buffer, l.nor, V * 2)
  const hu = new Uint8Array(buffer, l.hueso, V * 4), pe = new Uint8Array(buffer, l.peso, V * 4)
  const uv = new Uint16Array(buffer, l.uv, V * 2), indices = new Uint16Array(buffer, l.indices, l.triangulos * 3)
  const R = new Float32Array(V * 3), N = new Float32Array(V * 3), w = new Float32Array(V * 4)
  for (let v = 0; v < V; v++) {
    R[v * 3] = lo[0] + (p0[v * 3] + 32768) / 65535 * sx
    R[v * 3 + 1] = lo[1] + (p0[v * 3 + 1] + 32768) / 65535 * sy
    R[v * 3 + 2] = lo[2] + (p0[v * 3 + 2] + 32768) / 65535 * sz
    let x = n0[v * 2] / 127, y = n0[v * 2 + 1] / 127, z = 1 - Math.abs(x) - Math.abs(y)
    if (z < 0) { const a = x; x = (1 - Math.abs(y)) * (a >= 0 ? 1 : -1); y = (1 - Math.abs(a)) * (y >= 0 ? 1 : -1) }
    const m = Math.hypot(x, y, z); N[v * 3] = x / m; N[v * 3 + 1] = y / m; N[v * 3 + 2] = z / m
    for (let k = 0; k < 4; k++) w[v * 4 + k] = pe[v * 4 + k] / 255
  }
  const pos = new Int16Array(V * F * C), nor = new Int8Array(V * F * 2), M = new Float32Array(H * 12), eT = p.escalaT / 32767
  const q16 = t => t <= 0 ? -32768 : t >= 1 ? 32767 : Math.round(t * 65535 - 32768)
  for (let f = 0; f < F; f++) {
    for (let h = 0; h < H; h++) {
      const i = (f * H + h) * 4, j = (f * H + h) * 3, o = h * 12
      let x = rot[i], y = rot[i + 1], z = rot[i + 2], s = rot[i + 3]; const m = 1 / Math.hypot(x, y, z, s); x *= m; y *= m; z *= m; s *= m
      M[o] = 1 - 2 * (y * y + z * z); M[o + 1] = 2 * (x * y - z * s); M[o + 2] = 2 * (x * z + y * s); M[o + 3] = tra[j] * eT
      M[o + 4] = 2 * (x * y + z * s); M[o + 5] = 1 - 2 * (x * x + z * z); M[o + 6] = 2 * (y * z - x * s); M[o + 7] = tra[j + 1] * eT
      M[o + 8] = 2 * (x * z - y * s); M[o + 9] = 2 * (y * z + x * s); M[o + 10] = 1 - 2 * (x * x + y * y); M[o + 11] = tra[j + 2] * eT
    }
    for (let v = 0; v < V; v++) {
      const x = R[v * 3], y = R[v * 3 + 1], z = R[v * 3 + 2], a = N[v * 3], b = N[v * 3 + 1], c = N[v * 3 + 2]
      let X = 0, Y = 0, Z = 0, A = 0, B = 0, D = 0
      for (let k = 0; k < 4; k++) {
        const g = w[v * 4 + k]; if (g === 0) continue
        const o = hu[v * 4 + k] * 12
        X += g * (M[o] * x + M[o + 1] * y + M[o + 2] * z + M[o + 3]); A += g * (M[o] * a + M[o + 1] * b + M[o + 2] * c)
        Y += g * (M[o + 4] * x + M[o + 5] * y + M[o + 6] * z + M[o + 7]); B += g * (M[o + 4] * a + M[o + 5] * b + M[o + 6] * c)
        Z += g * (M[o + 8] * x + M[o + 9] * y + M[o + 10] * z + M[o + 11]); D += g * (M[o + 8] * a + M[o + 9] * b + M[o + 10] * c)
      }
      const i = (f * V + v) * C, j = (f * V + v) * 2
      pos[i] = q16((X - lo[0]) / sx); pos[i + 1] = q16((Y - lo[1]) / sy); pos[i + 2] = q16((Z - lo[2]) / sz); if (C === 4) pos[i + 3] = 32767
      const s = 1 / (Math.abs(A) + Math.abs(B) + Math.abs(D) + 1e-9); A *= s; B *= s
      if (D < 0) { const t = A; A = (1 - Math.abs(B)) * (t >= 0 ? 1 : -1); B = (1 - Math.abs(t)) * (B >= 0 ? 1 : -1) }
      nor[j] = Math.round(A * 127); nor[j + 1] = Math.round(B * 127)
    }
  }
  return { vertices: V, triangulos: l.triangulos, cuadros: F, pos, nor, uv, indices }
}
