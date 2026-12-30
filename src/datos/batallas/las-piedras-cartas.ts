import { mapaDeLasPiedras } from '../mapas/las-piedras';
import { antesDeOleada } from './cartas-comunes';
import type { Carta } from './nivel';

const { puestos, retaguardia } = mapaDeLasPiedras;

export const cartasDeLasPiedras: readonly Carta[] = [
  {
    id: 'jinetes',
    tanda: 1,
    desde: antesDeOleada(1),
    x: 600,
    y: 440,
    zonas: [{ forma: 'elipse', ...puestos[4]!, radioX: 62, radioY: 58 }],
  },
  {
    id: 'estancia',
    tanda: 1,
    desde: antesDeOleada(1),
    cumplida: (m) => m.productores.length > 0,
    x: 480,
    y: 440,
    zonas: retaguardia.map((p) => ({ forma: 'elipse', ...p, radioX: 60, radioY: 56 })),
  },
  { id: 'desercion', tanda: 2, desde: antesDeOleada(3), x: 320, y: 240, zonas: [] },
];
