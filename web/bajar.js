// Baja un archivo binario. Los de `datos/` están comprimidos con gzip para que el juego pese menos.
export async function bajar(url) {
  const gz = url.startsWith('datos/'), r = await fetch(gz ? url + '.gz' : url);
  if (!r.ok) throw new Error(url + ' ' + r.status);
  const b = await r.arrayBuffer(), c = new Uint8Array(b, 0, 2);
  // Algunos servidores ya lo descomprimen solos.
  if (c[0] !== 0x1f || c[1] !== 0x8b) return b;
  return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
