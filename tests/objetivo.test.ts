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
      vencioElTiempo: false, salvados: 0, enCamino: 0,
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

describe('resistir', () => {
  const avance = (cambios: Partial<Situacion>) =>
    evaluar(
      { tipo: 'resistir', segundosPorOleada: 45 },
      { filtrados: 0, limiteFiltrados: 5, quedanEnemigos: true, quedanOleadas: true, vencioElTiempo: false, salvados: 0, enCamino: 0, ...cambios },
    );

  it('manda el tiempo, no los enemigos que queden', () => {
    expect(avance({})).toBe('sigue');
    expect(avance({ quedanEnemigos: false })).toBe('sigue');
    expect(avance({ vencioElTiempo: true })).toBe('oleada-superada');
    expect(avance({ vencioElTiempo: true, quedanOleadas: false })).toBe('victoria');
    expect(avance({ filtrados: 6, vencioElTiempo: true, quedanOleadas: false })).toBe('derrota');
  });
});
