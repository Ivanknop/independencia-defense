import { describe, expect, it } from 'vitest';
import { exodo } from '../src/datos/batallas/exodo';
import type { Orden } from '../src/sim/mision';
import { aserradero, armeria, canon, cuartel, defensaBuenaDelExodo, jugar, mejorar, muro } from './jugador';

const SEMILLAS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const victorias = (plan: readonly Orden[]) => SEMILLAS.filter((s) => jugar(exodo, plan, s).estado === 'victoria').length;

describe('Éxodo: el camino de los ríos', { timeout: 120_000 }, () => {
  it('se gana escalonando la defensa a lo largo del camino', () => {
    expect(victorias(defensaBuenaDelExodo)).toBeGreaterThanOrEqual(9);
  });

  it.each([
    ['solo el comienzo', [...cuartel(0), aserradero(0), ...cuartel(2), armeria(1), canon(1), ...cuartel(3), mejorar(2)]],
    ['solo el final', [...cuartel(9), aserradero(0), ...cuartel(10), armeria(1), canon(8), mejorar(9), mejorar(10)]],
    ['solo muros', exodo.muros!.map((_, i) => muro(i))],
    ['sin construir', []],
  ] as const)('%s no alcanza', (_nombre, plan) => {
    expect(victorias(plan)).toBeLessThanOrEqual(1);
  });
});
