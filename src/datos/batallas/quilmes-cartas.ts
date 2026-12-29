import type { Mision } from '../../sim/mision';
import type { Punto } from '../../sim/tipos';
import type { Carta } from './nivel';

const alPreparar = (m: Mision) => m.estado === 'preparacion';

export const cartasDeQuilmes = (puestos: readonly Punto[]): readonly Carta[] => [
  {
    id: 'desembarco',
    tanda: 1,
    desde: alPreparar,
    x: 560,
    y: 236,
    zonas: [{ forma: 'elipse', x: 150, y: 475, radioX: 135, radioY: 120 }],
    flechas: [{ x: 345, y: 500, angulo: 180 }],
  },
  {
    id: 'camino',
    tanda: 1,
    desde: alPreparar,
    x: 530,
    y: 480,
    zonas: [{ forma: 'elipse', x: 1210, y: 300, radioX: 54, radioY: 54 }],
    recorrido: true,
  },
  {
    id: 'tropas',
    tanda: 1,
    desde: alPreparar,
    cumplida: (m) => m.grupos.length > 0,
    x: 330,
    y: 480,
    zonas: puestos.map(({ x, y }, puesto) => ({
      forma: 'elipse',
      x,
      y,
      radioX: 64,
      radioY: 60,
      sigueMientras: (m) => m.estado === 'preparacion' && m.gruposPorColocar > 0 && !m.grupos.includes(puesto),
    })),
  },
];
