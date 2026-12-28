import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CUADROS_MARCHA, marchas, sprites } from '../src/datos/sprites';
import { leerOpacidad } from './png';

/** Fila del píxel más bajo dentro de una celda. */
function pies(archivo: string, celda: number, cuadro = 0): number {
  const { ancho, alto, opaco } = leerOpacidad(archivo);
  expect([alto, ancho % celda]).toEqual([celda, 0]);
  for (let y = alto - 1; y >= 0; y--) {
    for (let x = cuadro * celda; x < (cuadro + 1) * celda; x++) if (opaco(x, y)) return y;
  }
  return -1;
}

describe('hojas de marcha', () => {
  const hojas = Object.entries(marchas).flatMap(([id, vistas]) => vistas.map((vista) => ({ id, vista })));

  it.each(hojas)('$id $vista trae todos los cuadros', ({ id, vista }) => {
    const archivo = `public/assets/sprites/${id}/marcha-${vista}`;
    const { frames } = JSON.parse(readFileSync(`${archivo}.json`, 'utf8')) as { frames: object };
    const nombres = Array.from({ length: CUADROS_MARCHA }, (_, i) => `marcha-${vista}-${i}`);
    expect(Object.keys(frames)).toEqual(nombres);
    expect(existsSync(`${archivo}.png`)).toBe(true);
  });

  // Con el mismo lienzo y la misma fila de apoyo, todas las unidades comparten escala y piso
  it.each(hojas)('$id $vista apoya los pies a la misma altura en cada cuadro', ({ id, vista }) => {
    const archivo = `public/assets/sprites/${id}/marcha-${vista}.png`;
    for (let i = 0; i < CUADROS_MARCHA; i++) expect(pies(archivo, 84, i)).toBe(71);
  });

  it.each(sprites.flatMap((id) => ['sur', 'este', 'norte'].map((vista) => ({ id, vista }))))(
    '$id quieto, vista $vista, apoya los pies a la misma altura',
    ({ id, vista }) => expect(pies(`public/assets/sprites/${id}/${vista}.png`, 64)).toBe(61),
  );
});
