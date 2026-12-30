import { antesDeOleada } from './cartas-comunes';
import type { Carta } from './nivel';

const SEGUNDA_OLEADA = 2;
const puestosDeCanon = [
  [618, 508],
  [880, 612],
  [392, 612],
] as const;

export const cartasDeSuipacha: readonly Carta[] = [
  {
    id: 'canon',
    tanda: 1,
    desde: antesDeOleada(1),
    cumplida: (m) => m.canones.length > 0,
    x: 392,
    y: 200,
    zonas: puestosDeCanon.map(([x, y]) => ({ forma: 'rectangulo', x: x - 54, y: y - 54, ancho: 108, alto: 108 })),
  },
  {
    id: 'retirada',
    tanda: 2,
    desde: (m) =>
      m.oleada === SEGUNDA_OLEADA && !m.retiradaUsada && m.pabellones.some((p) => m.puedeFingirRetirada(p)),
    x: 320,
    y: 240,
    zonas: [],
  },
];
