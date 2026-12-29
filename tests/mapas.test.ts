import { describe, expect, it } from 'vitest';
import { catalogo } from '../src/datos/catalogo';
import { ANCHO_CAMINO, type Mapa } from '../src/datos/mapas/mapa';
import { mapas } from '../src/datos/mapas/mapas';
import { puntoEnTramo, Recorrido } from '../src/sim/recorrido';
import { distancia, type Punto } from '../src/sim/tipos';

const LADO_PUESTO = 80;
const RADIO_ANCLA = catalogo.reglas.radioAnclaPorNivel[0]!;

/** Qué tan metido está el camino en el cuadrado del puesto: 0 si apenas se tocan. */
function pisada({ nodos, tramos }: Mapa, puesto: Punto): number {
  let menor = Infinity;
  for (const { desde, hasta } of tramos) {
    const [a, b] = [nodos[desde]!, nodos[hasta]!];
    const pasos = Math.ceil(distancia(a, b) / 2);
    for (let i = 0; i <= pasos; i++) {
      const fuera = (eje: 'x' | 'y') => Math.max(0, Math.abs(a[eje] + ((b[eje] - a[eje]) * i) / pasos - puesto[eje]) - LADO_PUESTO / 2);
      menor = Math.min(menor, Math.hypot(fuera('x'), fuera('y')));
    }
  }
  return ANCHO_CAMINO / 2 - menor;
}

describe.each(Object.entries(mapas))('mapa %s', (_, mapa) => {
  const recorrido = new Recorrido(mapa);

  it('ningún puesto ni lote pisa un camino', () => {
    expect([...mapa.puestos, ...mapa.retaguardia].filter((p) => pisada(mapa, p) > 0)).toEqual([]);
  });

  it('ningún puesto pisa a otro', () => {
    const lugares = [...mapa.puestos, ...mapa.retaguardia];
    const pisados = lugares.filter((a, i) =>
      lugares.slice(i + 1).some((b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) < LADO_PUESTO),
    );
    expect(pisados).toEqual([]);
  });

  it('desde cada ingreso, vaya por donde vaya, se llega a una salida', () => {
    const metas = new Set(mapa.salidas);
    expect(mapa.salidas.filter((s) => !mapa.nodos[s])).toEqual([]);
    for (const ingreso of mapa.ingresos) {
      for (const nodo of recorrido.alcanzables(ingreso, metas)) {
        expect([...recorrido.alcanzables(nodo, metas)].some((n) => metas.has(n)), nodo).toBe(true);
      }
    }
  });

  it('todo puesto alcanza camino, y su punto de reunión también', () => {
    mapa.puestos.forEach((puesto, i) => {
      const { tramo, avance } = recorrido.ubicarMasCercano(mapa.reuniones?.[i] ?? puesto);
      expect(distancia(puesto, puntoEnTramo(tramo, avance))).toBeLessThanOrEqual(RADIO_ANCLA);
    });
    expect(mapa.reuniones?.length ?? mapa.puestos.length).toBe(mapa.puestos.length);
  });

  it('los muros están sobre un camino, y los cañones en puestos que existen', () => {
    for (const muro of mapa.muros) {
      const { tramo, avance } = recorrido.ubicarMasCercano(muro);
      expect(distancia(muro, puntoEnTramo(tramo, avance))).toBeLessThan(5);
    }
    for (const i of mapa.puestosDeCanon ?? []) expect(mapa.puestos[i]).toBeDefined();
  });
});
