import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { formas, posesDeAtaque, sprites, type IdSprite } from '../src/datos/sprites';
import { leerOpacidad } from './png';

function pies(archivo: string, celda: number, cuadro = 0): number {
  const { ancho, alto, opaco } = leerOpacidad(archivo);
  expect([alto, ancho % celda]).toEqual([celda, 0]);
  for (let y = alto - 1; y >= 0; y--) {
    for (let x = cuadro * celda; x < (cuadro + 1) * celda; x++) if (opaco(x, y)) return y;
  }
  return -1;
}

describe('hojas de marcha', () => {
  const aPie = sprites.filter((id) => id !== 'jinete_criollo');
  const hojas = aPie.flatMap((id) => formas[id].marcha.vistas.map((vista) => ({ id, vista })));

  it.each(hojas)('$id $vista trae todos los cuadros', ({ id, vista }) => {
    const archivo = `public/assets/sprites/${id}/marcha-${vista}`;
    const { frames } = JSON.parse(readFileSync(`${archivo}.json`, 'utf8')) as { frames: object };
    const nombres = Array.from({ length: formas[id].marcha.cuadros }, (_, i) => `marcha-${vista}-${i}`);
    expect(Object.keys(frames)).toEqual(nombres);
    expect(existsSync(`${archivo}.png`)).toBe(true);
  });

  it.each(hojas)('$id $vista apoya los pies a la misma altura en cada cuadro', ({ id, vista }) => {
    const archivo = `public/assets/sprites/${id}/marcha-${vista}.png`;
    for (let i = 0; i < formas[id].marcha.cuadros; i++) expect(pies(archivo, 84, i)).toBe(71);
  });

  it.each(aPie.flatMap((id) => ['sur', 'este', 'norte'].map((vista) => ({ id, vista }))))(
    '$id quieto, vista $vista, apoya los pies a la misma altura',
    ({ id, vista }) => expect(pies(`public/assets/sprites/${id}/${vista}.png`, 64)).toBe(61),
  );
});

describe('poses de ataque', () => {
  const poses = Object.entries(posesDeAtaque).flatMap(([id, vistas]) =>
    Object.entries(vistas).map(([vista, pose]) => ({ id, vista, pose })),
  );
  const PIERNAS = { desde: 48, hasta: 61 };

  it.each(poses)('$id $vista apoya los pies y centra el cuerpo como la imagen quieta', ({ id, vista, pose }) => {
    const { ancho, alto, opaco } = leerOpacidad(`public/assets/sprites/${id}/ataque-${vista}.png`);
    const { lado, pies: suelo } = formas[id as IdSprite].quieto;
    expect([ancho, alto]).toEqual([96, lado]);
    const columnas = Array.from({ length: ancho }, (_, x) => x);
    const conPixel = (desde: number, hasta: number) =>
      columnas.filter((x) => {
        for (let y = desde; y <= hasta; y++) if (opaco(x, y)) return true;
        return false;
      });
    expect(conPixel(suelo, suelo).length).toBeGreaterThan(0);
    expect(conPixel(suelo + 1, lado - 1)).toEqual([]);
    if (id === 'jinete_criollo') return;
    const piernas = conPixel(PIERNAS.desde, PIERNAS.hasta);
    expect(Math.abs((piernas[0]! + piernas.at(-1)!) / 2 - pose.centroDelCuerpo)).toBeLessThanOrEqual(1);
  });

  it.each(poses)('$id $vista tiene el arma donde dicen los datos', ({ id, vista, pose }) => {
    const { opaco } = leerOpacidad(`public/assets/sprites/${id}/ataque-${vista}.png`);
    const { x, y } = pose.punta;
    const cerca = [-3, -2, -1, 0, 1, 2, 3].some((dx) => [-3, -2, -1, 0, 1, 2, 3].some((dy) => opaco(x + dx, y + dy)));
    expect(cerca).toBe(true);
  });
});
