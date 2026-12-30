import { describe, expect, it } from 'vitest';
import { exodo } from '../src/datos/batallas/exodo';
import { huaqui } from '../src/datos/batallas/huaqui';
import { lasPiedras } from '../src/datos/batallas/las-piedras';
import { tucuman } from '../src/datos/batallas/tucuman';
import { CAMARA } from '../src/datos/camara';
import type { Orden } from '../src/sim/mision';
import { aPantalla, esMasGrandeQueLaPantalla, marcoDe, mostrarJuntoA, union, vistaInicial } from '../src/escenas/encuadre';
import { CARTA, loQueTapaLaCarta } from '../src/ui/posiciones';
import { cajaDe } from '../src/ui/zonas';
import { defensaBuenaDeHuaqui, defensaBuenaDeLasPiedras, defensaBuenaDelExodo, defensaBuenaDeTucuman, jugar } from './jugador';

const niveles = [lasPiedras, huaqui, exodo, tucuman].map((n) => [n.id, n] as const);

const buenos: Record<string, Orden[]> = {
  'las-piedras': defensaBuenaDeLasPiedras,
  huaqui: defensaBuenaDeHuaqui,
  exodo: defensaBuenaDelExodo,
  tucuman: defensaBuenaDeTucuman,
};

describe.each([
  ['Éxodo', exodo, 2520],
  ['Tucumán', tucuman, 1920],
] as const)('%s: mapa más grande que la pantalla', (_, nivel, ancho) => {
  it('arranca de cerca mirando al primer ingreso', () => {
    const marco = marcoDe(nivel, { ancho: 1280, alto: 720 });
    expect(marco.mapa).toEqual({ ancho, alto: 1080 });
    const vista = vistaInicial(marco, nivel.nodos[nivel.ingresos[0]!]!);
    const primero = aPantalla(vista, nivel.nodos[nivel.tramos.find((t) => t.desde === nivel.ingresos[0])!.hasta]!);
    expect([vista.x, vista.zoom]).toEqual([0, 1]);
    expect(primero.x > 0 && primero.y > 97 && primero.y < 652).toBe(true);
  });
});

describe.each(niveles)('%s', (id, nivel) => {
  it.each([1, 2, 3])('sin construir se pierde, y con un buen plan se gana (semilla %i)', { timeout: 30_000 }, (semilla) => {
    expect(jugar(nivel, [], semilla).estado).toBe('derrota');
    expect(jugar(nivel, buenos[id]!, semilla).estado).toBe('victoria');
  });

  it('misma semilla y mismas órdenes, mismo final', { timeout: 30_000 }, () => {
    const [a, b] = [1, 2].map(() => jugar(nivel, buenos[id]!, 7));
    expect(JSON.stringify([a!.paso, a!.recursos, a!.tropas])).toBe(JSON.stringify([b!.paso, b!.recursos, b!.tropas]));
  });

  it('cada placa lleva su fuente', () => {
    for (const placa of [nivel.placa, nivel.placaPrevia]) expect(placa?.fuente?.length).toBeGreaterThan(0);
  });

  it('solo Tucumán lleva corral y estancia, y solo Las Piedras la columna', () => {
    expect([nivel.pabellones.includes('jinetes'), nivel.produccion.includes('estancia')]).toEqual([id === 'tucuman', id === 'tucuman']);
    expect(nivel.columna !== undefined).toBe(id === 'las-piedras');
  });

  it('las cartas entran en la pantalla y no tapan lo que iluminan', () => {
    const marco = marcoDe(nivel, { ancho: 1280, alto: 720 });
    let vista = vistaInicial(marco, nivel.nodos[nivel.ingresos[0]!]!);
    for (const carta of nivel.cartas!) {
      const { x, y, zonas } = carta;
      expect(x + CARTA.ancho <= 1280 && y + CARTA.alto <= 720).toBe(true);
      if (zonas.length > 0 && esMasGrandeQueLaPantalla(marco)) {
        vista = mostrarJuntoA(marco, vista, union(zonas.map(cajaDe)), loQueTapaLaCarta(carta));
      }
      for (const zona of zonas.map(cajaDe)) {
        const c = { ...aPantalla(vista, zona), ancho: zona.ancho * vista.zoom, alto: zona.alto * vista.zoom };
        const centro = { x: c.x + c.ancho / 2, y: c.y + c.alto / 2 };
        if (esMasGrandeQueLaPantalla(marco)) expect(centro.y).toBeGreaterThan(CAMARA.franjaDeArriba);
        expect(centro.x > 0 && centro.x < 1280 && centro.y > 0 && centro.y < 720).toBe(true);
        const separadas = c.x >= x + CARTA.ancho || c.x + c.ancho <= x || c.y >= y + CARTA.alto || c.y + c.alto <= y;
        expect(separadas).toBe(true);
      }
    }
  });
});
