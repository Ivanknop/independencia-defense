import { antesDeOleada } from './cartas-comunes';
import type { Carta } from './nivel';

const SEGUNDA_OLEADA = 2;
const puestosDeCanon = [
  [760, 240],
  [760, 475],
  [1020, 460],
] as const;

export const cartasDeSuipacha: readonly Carta[] = [
  {
    id: 'canon',
    tanda: 1,
    desde: antesDeOleada(1),
    cumplida: (m) => m.canones.length > 0,
    x: 30,
    y: 420,
    zonas: puestosDeCanon.map(([x, y]) => ({ forma: 'rectangulo', x: x - 54, y: y - 54, ancho: 108, alto: 108 })),
    flechas: [{ x: 634, y: 240, angulo: 0 }],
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
