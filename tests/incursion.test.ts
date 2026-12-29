import { describe, expect, it } from 'vitest';
import { incursion as m } from '../src/datos/batallas/incursion';

const salidas = (nodo: string) => m.tramos.filter((t) => t.desde === nodo);

function rutas(nodo: string, previos: string[] = []): string[][] {
  if (previos.includes(nodo)) throw new Error(`Ciclo en ${nodo}`);
  const camino = [...previos, nodo];
  const siguientes = salidas(nodo);
  return siguientes.length === 0 ? [camino] : siguientes.flatMap((t) => rutas(t.hasta, camino));
}

function largo(ruta: string[]): number {
  return ruta.slice(1).reduce((total, nombre, i) => {
    const a = m.nodos[ruta[i]!]!;
    const b = m.nodos[nombre]!;
    return total + Math.hypot(b.x - a.x, b.y - a.y);
  }, 0);
}

describe('mision incursion', () => {
  it('tiene un solo ingreso y una sola llegada', () => {
    const nombres = Object.keys(m.nodos);
    expect(nombres.filter((n) => !m.tramos.some((t) => t.hasta === n))).toEqual(m.ingresos);
    expect(nombres.filter((n) => salidas(n).length === 0)).toEqual(m.salidas);
  });

  it('todas las rutas terminan en el porton y son parejas (menos de 5 % de diferencia)', () => {
    const todas = rutas(m.ingresos[0]!);
    expect(todas).toHaveLength(4);
    expect(todas.every((r) => r.at(-1) === m.salidas[0])).toBe(true);
    const largos = todas.map(largo);
    expect(Math.max(...largos) / Math.min(...largos)).toBeLessThan(1.05);
  });

  it('trae enemigos suficientes para poder perder', () => {
    const total = m.oleadas.flat().reduce((suma, o) => suma + o.cantidad, 0);
    expect(total).toBeGreaterThan(m.limiteFiltrados);
  });
});

