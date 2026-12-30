import { mapaDeHuaqui } from '../mapas/huaqui';
import { antesDeOleada } from './cartas-comunes';
import type { Carta } from './nivel';

export const cartasDeHuaqui: readonly Carta[] = [
  {
    id: 'salvar',
    tanda: 1,
    desde: antesDeOleada(1),
    x: 320,
    y: 240,
    zonas: [170, 360, 560].map((y) => ({ forma: 'elipse', x: 70, y, radioX: 100, radioY: 56 })),
  },
  {
    id: 'obraAntes',
    tanda: 1,
    desde: antesDeOleada(1),
    x: 600,
    y: 440,
    zonas: mapaDeHuaqui.puestos.slice(0, 2).map((p) => ({ forma: 'elipse', ...p, radioX: 60, radioY: 56 })),
  },
];
