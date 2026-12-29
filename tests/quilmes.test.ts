import { describe, expect, it } from 'vitest';
import { quilmes } from '../src/datos/batallas/quilmes';
import { incursion } from '../src/datos/batallas/incursion';
import { catalogo } from '../src/datos/catalogo';
import { Mision, type EventoMision, type Orden } from '../src/sim/mision';

const crear = (semilla = 1806) => new Mision(quilmes, catalogo, quilmes.ajustes, semilla);
const ordenar = (m: Mision, ...ordenes: Orden[]) => ordenes.map((o) => m.ordenar(o)).at(-1);
const colocar = (m: Mision, ...puestos: number[]) =>
  ordenar(m, ...puestos.map((puesto) => ({ tipo: 'colocar', puesto }) as const));
const rechazo = (motivo: string) => ({ ok: false, motivo });

describe('tropa prestada', () => {
  it('cada grupo aparece completo y formado, sin costo', () => {
    const m = crear();
    expect(colocar(m, 0)).toEqual({ ok: true });
    expect(m.tropas).toHaveLength(4);
    expect(m.tropas.every((t) => t.formado && t.tipo === 'miliciano')).toBe(true);
    expect(m.gruposPorColocar).toBe(2);
  });

  it('rechaza un puesto ocupado, uno que no existe y un cuarto grupo', () => {
    const m = crear();
    colocar(m, 0);
    expect(colocar(m, 0)).toEqual(rechazo('puesto-ocupado'));
    expect(colocar(m, 4)).toEqual(rechazo('puesto-inexistente'));
    colocar(m, 1, 2);
    expect(colocar(m, 3)).toEqual(rechazo('sin-grupos'));
    expect(m.tropas).toHaveLength(12);
  });

  it('un grupo se mueve a un puesto libre antes de empezar', () => {
    const m = crear();
    colocar(m, 0, 1);
    expect(ordenar(m, { tipo: 'mover', desde: 0, hasta: 1 })).toEqual(rechazo('puesto-ocupado'));
    expect(ordenar(m, { tipo: 'mover', desde: 2, hasta: 3 })).toEqual(rechazo('puesto-vacio'));
    expect(ordenar(m, { tipo: 'mover', desde: 0, hasta: 3 })).toEqual({ ok: true });
    expect([...m.grupos].sort()).toEqual([1, 3]);
    expect(m.tropas.filter((t) => t.puesto === 3)).toHaveLength(4);
    expect(m.tropas).toHaveLength(8);
  });

  it('el reloj no corre hasta empezar, y empezar exige los tres grupos', () => {
    const m = crear();
    colocar(m, 0, 1);
    expect(ordenar(m, { tipo: 'empezar' })).toEqual(rechazo('faltan-grupos'));
    expect([m.avanzar(), m.paso, m.estado]).toEqual([[], 0, 'preparacion']);
    colocar(m, 2);
    expect(ordenar(m, { tipo: 'empezar' })).toEqual({ ok: true });
    m.avanzar();
    expect([m.paso, m.estado]).toEqual([1, 'en-curso']);
    expect(ordenar(m, { tipo: 'mover', desde: 0, hasta: 3 })).toEqual(rechazo('ya-empezo'));
  });

  it('las bajas no se reponen', () => {
    const m = crear();
    colocar(m, 0, 1, 2);
    ordenar(m, { tipo: 'empezar' });
    m.tropas[0]!.vida = 0;
    for (let i = 0; i < 20 * 15; i++) m.avanzar();
    expect(m.tropas.length).toBeLessThanOrEqual(11);
    expect(m.tropas.length + m.bajasPropias).toBe(12);
  });
});

describe('qué se puede hacer en cada nivel', () => {
  it('en Quilmes no hay barracas ni producción', () => {
    const m = crear();
    expect(ordenar(m, { tipo: 'construir', puesto: 0, pabellon: 'infanteria' })).toEqual(rechazo('no-disponible'));
    expect(ordenar(m, { tipo: 'producir', lote: 0, edificio: 'armeria' })).toEqual(rechazo('no-disponible'));
  });

  it('en incursion no hay tropa prestada', () => {
    const m = new Mision(incursion, catalogo, incursion.ajustes, 1);
    expect(m.estado).toBe('entre-oleadas');
    expect(colocar(m, 0)).toEqual(rechazo('no-disponible'));
  });
});

describe('oleada en tandas', () => {
  it('es una sola oleada y cada tanda sale con su propio ritmo', () => {
    const m = crear();
    colocar(m, 0, 1, 2);
    ordenar(m, { tipo: 'empezar' });
    const salidas: number[] = [];
    const vistos = new Set<number>();
    const total = quilmes.oleadas.flat().reduce((suma, t) => suma + t.cantidad, 0);
    const eventos: EventoMision[] = [];
    while (salidas.length < total) {
      eventos.push(...m.avanzar());
      for (const e of m.enemigos) if (!vistos.has(e.id)) salidas.push(m.paso);
      for (const e of m.enemigos) vistos.add(e.id);
    }
    expect(m.oleada).toBe(1);
    expect(eventos.some((e) => e.tipo === 'fin')).toBe(false);
    const esperas = salidas.slice(1).map((paso, i) => (paso - salidas[i]!) / 20);
    const [calma, seguidos] = quilmes.oleadas[0]!;
    expect(esperas).toHaveLength(total - 1);
    esperas.forEach((espera, i) => {
      const { segundosEntreUnidades } = i < calma!.cantidad - 1 ? calma! : seguidos!;
      expect(Math.abs(espera - segundosEntreUnidades)).toBeLessThanOrEqual(0.05);
    });
  });
});
