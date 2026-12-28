import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

/** Lee un PNG RGBA de 8 bits, como los sprites, y devuelve la opacidad de cada píxel. */
export function leerOpacidad(archivo: string): { ancho: number; alto: number; opaco: (x: number, y: number) => boolean } {
  const datos = readFileSync(archivo);
  const ancho = datos.readUInt32BE(16);
  const alto = datos.readUInt32BE(20);
  if (datos[24] !== 8 || datos[25] !== 6) throw new Error(`${archivo} no es RGBA de 8 bits.`);
  const trozos: Buffer[] = [];
  for (let p = 8; p < datos.length; ) {
    const largo = datos.readUInt32BE(p);
    if (datos.toString('latin1', p + 4, p + 8) === 'IDAT') trozos.push(datos.subarray(p + 8, p + 8 + largo));
    p += largo + 12;
  }
  const crudo = inflateSync(Buffer.concat(trozos));
  const fila = ancho * 4;
  const px = new Uint8Array(fila * alto);
  for (let y = 0; y < alto; y++) {
    const filtro = crudo[y * (fila + 1)]!;
    for (let i = 0; i < fila; i++) {
      const a = i > 3 ? px[y * fila + i - 4]! : 0;
      const b = y > 0 ? px[(y - 1) * fila + i]! : 0;
      const c = i > 3 && y > 0 ? px[(y - 1) * fila + i - 4]! : 0;
      const q = a + b - c;
      const [da, db, dc] = [Math.abs(q - a), Math.abs(q - b), Math.abs(q - c)];
      const paeth = da <= db && da <= dc ? a : db <= dc ? b : c;
      const suma = [0, a, b, (a + b) >> 1, paeth][filtro]!;
      px[y * fila + i] = crudo[y * (fila + 1) + 1 + i]! + suma;
    }
  }
  return { ancho, alto, opaco: (x, y) => px[y * fila + x * 4 + 3]! > 0 };
}
