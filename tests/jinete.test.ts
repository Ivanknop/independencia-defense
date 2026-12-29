import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { formas, sprites, type IdSprite } from '../src/datos/sprites';
import { cuadroDeMarcha } from '../src/escenas/marcha';
import { leerOpacidad } from './png';

const JINETE: IdSprite = 'jinete_criollo';
const { quieto, marcha } = formas[JINETE];

function ultimaFila(archivo: string, lado: number, cuadro = 0): number {
  const { alto, opaco } = leerOpacidad(archivo);
  for (let y = alto - 1; y >= 0; y--) {
    for (let x = cuadro * lado; x < (cuadro + 1) * lado; x++) if (opaco(x, y)) return y;
  }
  return -1;
}

describe('jinete criollo', () => {
  it('todavía no se carga en ningún nivel', () => expect(sprites).not.toContain(JINETE));

  it.each(marcha.vistas)('vista %s: los cuadros son los que dicen los datos', (vista) => {
    const base = `public/assets/sprites/${JINETE}`;
    const { ancho, alto } = leerOpacidad(`${base}/marcha-${vista}.png`);
    expect([ancho, alto]).toEqual([marcha.lado * marcha.cuadros, marcha.lado]);
    const { frames } = JSON.parse(readFileSync(`${base}/marcha-${vista}.json`, 'utf8')) as { frames: object };
    expect(Object.keys(frames)).toEqual(Array.from({ length: marcha.cuadros }, (_, i) => `marcha-${vista}-${i}`));
    expect(ultimaFila(`${base}/${vista}.png`, quieto.lado)).toBe(quieto.pies);
    const apoyos = Array.from({ length: marcha.cuadros }, (_, i) => ultimaFila(`${base}/marcha-${vista}.png`, marcha.lado, i));
    expect(Math.max(...apoyos)).toBe(marcha.pies);
  });

  it('da el ciclo de cuatro cuadros en sus propios px', () => {
    const paso = marcha.pxPorCiclo / marcha.cuadros;
    expect([0, 1, 2, 3, 4].map((i) => cuadroDeMarcha((i + 0.5) * paso, 0, JINETE))).toEqual([0, 1, 2, 3, 0]);
  });
});
