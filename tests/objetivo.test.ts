import { describe, expect, it } from 'vitest';
import { incursion } from '../src/datos/batallas/incursion';
import { catalogo } from '../src/datos/catalogo';
import { Mision } from '../src/sim/mision';
import { evaluar, OBJETIVO_COMUN, type Situacion } from '../src/sim/objetivo';
import grabadas from './partidas-grabadas.json';
import { jugarPartidas } from './partidas-grabadas';

describe('partidas grabadas', () => {
  it('los tres niveles se juegan paso a paso igual que antes de que el objetivo fuera un dato', () => {
    expect(jugarPartidas()).toEqual(grabadas);
  }, 60_000);
});

describe('no dejar pasar', () => {
  const avance = (cambios: Partial<Situacion>) =>
    evaluar(OBJETIVO_COMUN, {
      filtrados: 0,
      limiteFiltrados: 5,
      quedanEnemigos: false,
      quedanOleadas: false,
      ...cambios,
    });

  it('se pierde al superar el límite, no al igualarlo, y aunque queden enemigos', () => {
    expect(avance({ filtrados: 5 })).toBe('victoria');
    expect(avance({ filtrados: 6 })).toBe('derrota');
    expect(avance({ filtrados: 6, quedanEnemigos: true, quedanOleadas: true })).toBe('derrota');
  });

  it('la oleada termina sin enemigos, y la última da la victoria', () => {
    expect(avance({ quedanEnemigos: true })).toBe('sigue');
    expect(avance({ quedanOleadas: true })).toBe('oleada-superada');
    expect(avance({})).toBe('victoria');
  });

  it('rige también en una misión que no declara objetivo', () => {
    const m = new Mision(
      { ...incursion, objetivo: undefined, limiteFiltrados: 0 },
      catalogo,
      incursion.ajustes,
      1806,
    );
    m.ordenar({ tipo: 'seguir' });
    while (m.estado === 'en-curso') m.avanzar();
    expect([m.estado, m.filtrados]).toEqual(['derrota', 1]);
  });
});
