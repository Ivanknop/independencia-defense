import { describe, expect, it } from 'vitest';
import { lasPiedras } from '../src/datos/batallas/las-piedras';
import type { Mision, Orden } from '../src/sim/mision';
import { distancia } from '../src/sim/tipos';
import { armeria, aserradero, canon, convertir, cuartel, jugar, mejorar, rancho } from './jugador';

const SEMILLAS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const FUGAS = [
  { x: 330, y: 530 },
  { x: 735, y: 600 },
];

const defensaBuena: Orden[] = [
  canon(0),
  rancho(4),
  aserradero(0),
  convertir(4),
  armeria(1),
  aserradero(2),
  mejorar(4),
  ...cuartel(6),
  canon(2),
  mejorar(2),
  canon(1),
];

const defensaMedia: Orden[] = [
  ...cuartel(3),
  aserradero(0),
  armeria(1),
  mejorar(3),
  rancho(5),
  aserradero(2),
  convertir(5),
  canon(1),
  ...cuartel(0),
  mejorar(0),
  ...cuartel(2),
  mejorar(2),
  ...cuartel(4),
];

function cortarLaRetirada(m: Mision): void {
  if (m.rechazoDeColumna) return;
  const a = FUGAS.find((fuga) => m.enemigos.filter((e) => distancia(e, fuga) < 120).length >= 3);
  if (a) m.ordenar({ tipo: 'mandar-columna', a });
}

const victorias = (plan: readonly Orden[], enCadaPaso?: (m: Mision) => void) =>
  SEMILLAS.filter((semilla) => jugar(lasPiedras, plan, semilla, enCadaPaso).estado === 'victoria').length;

describe('dificultad de Las Piedras', () => {
  it('sin construir, o solo con la columna, se pierde siempre', { timeout: 60_000 }, () => {
    expect([victorias([]), victorias([], cortarLaRetirada)]).toEqual([0, 0]);
  });

  it('la defensa buena gana sin la columna', { timeout: 60_000 }, () => {
    expect(victorias(defensaBuena)).toBeGreaterThanOrEqual(9);
  });

  it('la defensa media pierde sin la columna y gana con ella', { timeout: 60_000 }, () => {
    expect(victorias(defensaMedia)).toBeLessThanOrEqual(3);
    expect(victorias(defensaMedia, cortarLaRetirada)).toBeGreaterThanOrEqual(7);
  });
});
