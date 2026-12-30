import { BOTON_ESPECIAL } from '../../ui/posiciones';
import { antesDeOleada } from './cartas-comunes';
import type { Carta } from './nivel';

const AL_CENTRO = { x: 320, y: 240 } as const;

export const cartasDeLasPiedras: readonly Carta[] = [
  {
    id: 'columna',
    senalaInterfaz: true,
    tanda: 1,
    desde: antesDeOleada(2),
    ...AL_CENTRO,
    zonas: [{ forma: 'elipse', x: BOTON_ESPECIAL.x, y: BOTON_ESPECIAL.y, radioX: 60, radioY: 58 }],
  },
  { id: 'desercion', tanda: 2, desde: antesDeOleada(3), ...AL_CENTRO, zonas: [] },
];
