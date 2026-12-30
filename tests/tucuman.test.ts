import { describe, expect, it } from 'vitest';
import { tucuman } from '../src/datos/batallas/tucuman';
import { PRIMER_PASO } from '../src/datos/mapas/tucuman';
import type { Orden } from '../src/sim/mision';
import { armeria, aserradero, canon, cuartel, defensaBuenaDeTucuman, jugar, mejorar, muro } from './jugador';

const SEMILLAS = [1, 2, 3, 4];
const victorias = (plan: readonly Orden[]) => SEMILLAS.filter((s) => jugar(tucuman, plan, s).estado === 'victoria').length;

describe('Tucumán: el rodeo', { timeout: 240_000 }, () => {
  it('se gana cerrando la horqueta con reserva en la ciudad', () => {
    expect(victorias(defensaBuenaDeTucuman)).toBeGreaterThanOrEqual(3);
  });

  it.each([
    ['solo el camino real', [...cuartel(3), aserradero(0), ...cuartel(4), armeria(1), canon(2), mejorar(3), mejorar(4)]],
    ['solo el puente', [...cuartel(8), aserradero(0), ...cuartel(6), armeria(1), ...cuartel(7), canon(9), mejorar(8)]],
    ['sin construir', []],
  ] as const)('%s se pierde siempre', (_nombre, plan) => {
    expect(victorias(plan)).toBe(0);
  });

  it('la vanguardia viene de frente y el grueso da el rodeo por el puente', () => {
    const [vanguardia, grueso] = tucuman.oleadas;
    expect(vanguardia!.every((t) => t.evitaNodo === PRIMER_PASO.rodeo)).toBe(true);
    expect(grueso!.every((t) => t.evitaNodo === PRIMER_PASO.camino)).toBe(true);
  });

  it('el primer muro del rodeo no deja a los enemigos parados', () => {
    const porElRodeo = { ...tucuman, oleadas: tucuman.oleadas.slice(1, 2) };
    const m = jugar(porElRodeo, [muro(0)], 1, ({ paso }) => {
      if (paso > 12_000) throw new Error('la partida no termina');
    });
    expect(m.estado).toBe('derrota');
  });
});
