import { describe, expect, it } from 'vitest';
import { crearAzar } from '../src/sim/azar';

const tirar = (semilla: number) => Array.from({ length: 100 }, crearAzar(semilla));

describe('crearAzar', () => {
  it('repite la secuencia con la misma semilla', () => {
    expect(tirar(1806)).toEqual(tirar(1806));
  });

  it('cambia la secuencia con otra semilla', () => {
    expect(tirar(1806)).not.toEqual(tirar(1807));
  });

  it('se mantiene entre 0 y 1', () => {
    expect(tirar(1806).every((n) => n >= 0 && n < 1)).toBe(true);
  });
});
