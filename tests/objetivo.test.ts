import { describe, expect, it } from 'vitest';
import { incursion } from '../src/datos/batallas/incursion';
import { catalogo } from '../src/datos/catalogo';
import { Mision } from '../src/sim/mision';
import { evaluar, OBJETIVO_COMUN, type Situacion } from '../src/sim/objetivo';
import { jugarPartidas } from './partidas-fijas';

describe('misma semilla y mismas órdenes', () => {
  it('dan la misma batalla, paso a paso', () => {
    expect(jugarPartidas()).toEqual(jugarPartidas());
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
