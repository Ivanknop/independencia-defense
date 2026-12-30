import { mapaDeTacuari } from '../mapas/tacuari';
import { antesDeOleada } from './cartas-comunes';
import type { Carta } from './nivel';
import { BOTON_ESPECIAL } from '../../ui/posiciones';

const AL_COSTADO = { x: 20, y: 100 } as const;

export const cartasDeTacuari: readonly Carta[] = [
  {
    id: 'resistir',
    senalaInterfaz: true,
    tanda: 1,
    desde: antesDeOleada(1),
    ...AL_COSTADO,
    zonas: [{ forma: 'rectangulo', x: 440, y: 6, ancho: 226, alto: 60 }],
  },
  {
    id: 'muro',
    tanda: 1,
    desde: antesDeOleada(1),
    cumplida: (m) => m.muros.length > 0,
    ...AL_COSTADO,
    zonas: mapaDeTacuari.muros.map(({ x, y }) => ({ forma: 'elipse', x, y, radioX: 50, radioY: 50 })),
  },
  {
    id: 'tambor',
    senalaInterfaz: true,
    tanda: 2,
    desde: (m) => m.estado === 'en-curso' && m.alientosUsados === 0 && m.tropas.some((t) => t.frenaA !== null),
    cumplida: (m) => m.alientosUsados > 0,
    ...AL_COSTADO,
    zonas: [{ forma: 'elipse', x: BOTON_ESPECIAL.x, y: BOTON_ESPECIAL.y, radioX: 60, radioY: 58 }],
  },
];
