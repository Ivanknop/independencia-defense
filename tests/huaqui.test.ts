import { describe, expect, it } from 'vitest';
import { huaqui } from '../src/datos/batallas/huaqui';
import type { Orden } from '../src/sim/mision';
import { canon, cuartel, defensaBuenaDeHuaqui, jugar, muro } from './jugador';

const SEMILLAS = Array.from({ length: 16 }, (_, i) => i + 1);
const LAGO = 4;
const PAMPA = 5;
const BOCA_DE_LA_QUEBRADA = 0;

const victorias = (plan: readonly Orden[]) => SEMILLAS.filter((s) => jugar(huaqui, plan, s).estado === 'victoria').length;

describe('Huaqui: dos valles unidos por una quebrada', { timeout: 60_000 }, () => {
  it('se gana cubriendo los dos valles y la quebrada', () => {
    expect(victorias(defensaBuenaDeHuaqui)).toBeGreaterThanOrEqual(15);
  });

  it('cubriendo solo la pampa se gana menos de la mitad', () => {
    expect(victorias([...cuartel(PAMPA), ...cuartel(2), muro(3)])).toBeLessThan(SEMILLAS.length / 2);
  });

  it.each([
    ['solo el lago', [...cuartel(LAGO), ...cuartel(BOCA_DE_LA_QUEBRADA), muro(0), muro(1)]],
    ['solo muros', huaqui.muros!.map((_, i) => muro(i))],
    ['solo cañones', [canon(0), canon(1), canon(2)]],
    ['sin construir', []],
  ] as const)('%s se pierde siempre', (_nombre, plan) => {
    expect(victorias(plan)).toBe(0);
  });

  it('los que se retiran salen por Huaqui y por Jesús de Machaca', () => {
    const usadas = new Set<string>();
    jugar(huaqui, defensaBuenaDeHuaqui, 1811, (m) => {
      for (const { tramo } of m.protegidos) if (huaqui.salidas!.includes(tramo.hasta)) usadas.add(tramo.hasta);
    });
    expect([...usadas].sort()).toEqual([...huaqui.salidas!].sort());
  });
});
