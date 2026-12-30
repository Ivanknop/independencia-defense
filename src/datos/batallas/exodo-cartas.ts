import { antesDeOleada } from './cartas-comunes';
import type { Carta } from './nivel';

export const cartasDeExodo: readonly Carta[] = [
  {
    id: 'caravana',
    tanda: 1,
    desde: antesDeOleada(1),
    x: 620,
    y: 440,
    zonas: [{ forma: 'elipse', x: 90, y: 170, radioX: 120, radioY: 60 }],
  },
  {
    id: 'quemar',
    tanda: 2,
    desde: (m) => [...m.pabellones, ...m.canones].some(({ puesto }) => m.quedoAtras(puesto)),
    x: 620,
    y: 440,
    zonas: [],
  },
];
