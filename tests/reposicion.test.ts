import { describe, expect, it } from 'vitest';
import { ajustes } from '../src/datos/ajustes';
import { incursion } from '../src/datos/batallas/incursion';
import { catalogo } from '../src/datos/catalogo';
import { Mision } from '../src/sim/mision';

const { milicianos } = catalogo.pabellones;

function empezar(armas: number): Mision {
  const una = [{ unidad: 'linea_britanica', cantidad: 1, segundosEntreUnidades: 1 }];
  const recursos = { caudales: 0, madera: 9000, armas, vestuario: 0 };
  const m = new Mision({ ...incursion, vecesVidaEnemigo: 1, oleadas: [una, una] }, catalogo, { ...ajustes, recursos }, 1806);
  expect(m.ordenar({ tipo: 'construir', puesto: 0, pabellon: 'milicianos' })).toEqual({ ok: true });
  return m;
}

function hasta(m: Mision, listo: () => boolean): void {
  for (let i = 0; i < 20 * 120 && !listo(); i++) m.avanzar();
  expect(listo()).toBe(true);
}

describe('al superar una oleada', () => {
  it('se curan los sobrevivientes y se completan los batallones, sin gastar armas', () => {
    const m = empezar(milicianos.dotacion * milicianos.costoSoldado.armas!);
    hasta(m, () => m.tropas.length === milicianos.dotacion && m.tropas.every((t) => t.formado));
    expect(m.recursos.armas).toBe(0);
    m.ordenar({ tipo: 'seguir' });
    m.tropas.splice(2);
    const [sobreviviente] = m.tropas;
    sobreviviente!.vida = 100;
    hasta(m, () => m.estado === 'entre-oleadas');
    expect(m.tropas).toContain(sobreviviente);
    expect(m.tropas).toHaveLength(milicianos.dotacion);
    expect(m.tropas.every((t) => t.vida === t.vidaMaxima)).toBe(true);
    expect(new Set(m.tropas.map((t) => t.lugarEnFormacion)).size).toBe(milicianos.dotacion);
    expect(m.recursos.armas).toBe(0);
  });

  it('devuelve las armas del que se estaba formando', () => {
    const m = empezar(9000);
    hasta(m, () => m.tropas.length === milicianos.dotacion);
    m.ordenar({ tipo: 'seguir' });
    hasta(m, () => m.enemigos.length === 1);
    m.tropas.pop();
    const { armas } = m.recursos;
    m.enemigos[0]!.vida = 0;
    m.avanzar();
    expect(m.estado).toBe('entre-oleadas');
    expect(m.tropas).toHaveLength(milicianos.dotacion);
    expect(m.recursos.armas).toBe(armas);
  });

  it('durante el combate, el reemplazo sigue costando armas', () => {
    const m = empezar(9000);
    hasta(m, () => m.tropas.length === milicianos.dotacion);
    m.ordenar({ tipo: 'seguir' });
    m.tropas.pop();
    const { armas } = m.recursos;
    hasta(m, () => m.tropas.length === milicianos.dotacion);
    expect(m.estado).toBe('en-curso');
    expect(armas - m.recursos.armas).toBe(milicianos.costoSoldado.armas);
  });
});

it('la tropa propia golpea más seguido que lo que dice su ficha, y el enemigo no', () => {
  const m = empezar(9000);
  m.ordenar({ tipo: 'seguir' });
  const golpes = new Map<number, number[]>();
  while (m.estado === 'en-curso') {
    for (const e of m.avanzar()) if (e.tipo === 'golpe') golpes.set(e.id, [...(golpes.get(e.id) ?? []), m.paso]);
    for (const u of [...m.tropas, ...m.enemigos]) if (golpes.get(u.id)?.length !== 3) u.vida = u.vidaMaxima;
    if ([...golpes.values()].filter((g) => g.length >= 3).length >= 2) break;
  }
  const { vecesRitmoPropio } = catalogo.reglas;
  expect(vecesRitmoPropio).toBeGreaterThan(1);
  const entreGolpes = (id: number) => golpes.get(id)![2]! - golpes.get(id)![1]!;
  const enemigo = m.enemigos[0]!;
  const propio = [...golpes.keys()].find((id) => id !== enemigo.id)!;
  expect(entreGolpes(propio)).toBe(Math.round((catalogo.tropas.miliciano.segundosEntreAtaques / vecesRitmoPropio) * 20));
  expect(entreGolpes(enemigo.id)).toBe(catalogo.enemigos.linea_britanica!.segundosEntreAtaques * 20);
});
