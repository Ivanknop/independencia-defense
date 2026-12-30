import { mapaDeTucuman } from '../mapas/tucuman';
import { antesDeOleada } from './cartas-comunes';
import type { Carta } from './nivel';

const AL_CENTRO = { x: 320, y: 240, zonas: [] } as const;
const { puestos, retaguardia } = mapaDeTucuman;

export const cartasDeTucuman: readonly Carta[] = [
  {
    id: 'jinetes',
    tanda: 1,
    desde: antesDeOleada(1),
    x: 620,
    y: 440,
    zonas: [{ forma: 'elipse', ...puestos[3]!, radioX: 62, radioY: 58 }],
  },
  {
    id: 'estancia',
    tanda: 1,
    desde: antesDeOleada(1),
    cumplida: (m) => m.productores.length > 0,
    x: 460,
    y: 240,
    zonas: retaguardia.map((p) => ({ forma: 'elipse', ...p, radioX: 60, radioY: 56 })),
  },
  { id: 'viento', tanda: 1, desde: antesDeOleada(1), ...AL_CENTRO },
  { id: 'langostas', tanda: 1, desde: antesDeOleada(2), ...AL_CENTRO },
];
