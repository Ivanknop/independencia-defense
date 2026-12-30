import { describe, expect, it } from 'vitest';
import { exodo } from '../src/datos/batallas/exodo';
import { huaqui } from '../src/datos/batallas/huaqui';
import { lasPiedras } from '../src/datos/batallas/las-piedras';
import { tucuman } from '../src/datos/batallas/tucuman';
import type { Orden } from '../src/sim/mision';
import { CARTA } from '../src/ui/posiciones';
import { cajaDe } from '../src/ui/zonas';
import { armeria, aserradero, canon, convertir, corral, cuartel, jugar, mejorar, moverTropa, muro, rancho } from './jugador';

const niveles = [lasPiedras, huaqui, exodo, tucuman].map((n) => [n.id, n] as const);

const buenos: Record<string, Orden[]> = {
  'las-piedras': [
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
  ],
  huaqui: [rancho(0), moverTropa(0, 300, 200), convertir(0), ...cuartel(6), muro(1), muro(2)],
  exodo: [
    rancho(2),
    moverTropa(2, 330, 560),
    aserradero(0),
    convertir(2),
    rancho(4),
    moverTropa(4, 800, 360),
    armeria(1),
    convertir(4),
    ...cuartel(0),
    canon(5),
    mejorar(2),
    mejorar(4),
  ],
  tucuman: [
    ...cuartel(6),
    aserradero(0),
    ...cuartel(7),
    armeria(1),
    corral(3),
    corral(1),
    canon(5),
    ...cuartel(4),
    mejorar(6),
    mejorar(7),
  ],
};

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
    for (const { x, y, zonas } of nivel.cartas!) {
      expect(x + CARTA.ancho <= 1280 && y + CARTA.alto <= 720).toBe(true);
      for (const c of zonas.map(cajaDe)) {
        const separadas = c.x >= x + CARTA.ancho || c.x + c.ancho <= x || c.y >= y + CARTA.alto || c.y + c.alto <= y;
        expect(separadas).toBe(true);
      }
    }
  });
});
