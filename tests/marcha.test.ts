import { describe, expect, it } from 'vitest';
import { CUADROS_MARCHA, PX_POR_CICLO_DE_MARCHA } from '../src/datos/sprites';
import { cuadroDeMarcha, Rumbo } from '../src/escenas/marcha';

describe('cuadro de marcha', () => {
  it('completa un ciclo, en orden, cada PX_POR_CICLO recorridos', () => {
    const paso = PX_POR_CICLO_DE_MARCHA.patricio / CUADROS_MARCHA;
    const cuadros = Array.from({ length: 9 }, (_, i) => cuadroDeMarcha((i + 0.5) * paso, 0, 'patricio'));
    expect(cuadros).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 0]);
  });

  it('ocho soldados seguidos arrancan en ocho cuadros distintos', () => {
    expect(new Set([1, 2, 3, 4, 5, 6, 7, 8].map((id) => cuadroDeMarcha(0, id, 'linea_realista'))).size).toBe(8);
  });
});

describe('rumbo', () => {
  it('no cambia de dirección más de una vez cada 150 ms', () => {
    const rumbo = new Rumbo('sur');
    expect(rumbo.girar('este', 0)).toBe('este');
    expect(rumbo.girar('norte', 100)).toBe('este');
    expect(rumbo.girar('norte', 150)).toBe('norte');
    expect(rumbo.girar(null, 900)).toBe('norte');
  });
});
