import { antesDeOleada } from './cartas-comunes';
import type { Carta } from './nivel';

const SEGUNDA_OLEADA = 2;

export const cartasDeSuipacha: readonly Carta[] = [
  {
    id: 'canon',
    tanda: 1,
    desde: antesDeOleada(1),
    cumplida: (m) => m.canones.length > 0,
    x: 320,
    y: 400,
    zonas: [{ forma: 'rectangulo', x: 414, y: 211, ancho: 352, alto: 108 }],
    flechas: [{ x: 344, y: 265, angulo: 0 }],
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
