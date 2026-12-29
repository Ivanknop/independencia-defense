import type { Mision } from '../../sim/mision';
import type { Carta, Zona } from './nivel';

const antesDeOleada = (n: number) => (m: Mision) => m.estado === 'entre-oleadas' && m.oleada === n - 1;
const MS_DE_OBRA = 1100;
const MS_HASTA_QUE_EL_RECURSO_LLEGA = 2000;
const RECURSOS: Zona = { forma: 'rectangulo', x: 186, y: 5, ancho: 250, alto: 64 };
const JUNTO_A_LA_BARRA = { x: 110, y: 200 } as const;
const ABAJO = { x: 330, y: 480 } as const;

export const cartasDeGalvez: readonly Carta[] = [
  {
    id: 'recursos',
    tanda: 1,
    desde: antesDeOleada(1),
    ...JUNTO_A_LA_BARRA,
    zonas: [RECURSOS],
    flechas: [{ x: 311, y: 134, angulo: -90 }],
  },
  {
    id: 'barraca',
    tanda: 1,
    desde: antesDeOleada(1),
    cumplida: (m) => m.pabellones.length > 0,
    ...ABAJO,
    zonas: [{ forma: 'rectangulo', x: 754, y: 196, ancho: 112, alto: 108 }],
    flechas: [{ x: 684, y: 250, angulo: 0 }],
  },
  {
    id: 'produccion',
    tanda: 1,
    desde: antesDeOleada(1),
    cumplida: (m) => m.productores.length > 0,
    demora: MS_DE_OBRA,
    ...ABAJO,
    zonas: [190, 490, 610].map((y) => ({ forma: 'rectangulo', x: 1124, y: y - 48, ancho: 112, alto: 96 })),
    flechas: [
      { x: 1054, y: 190, angulo: 0 },
      { x: 1054, y: 550, angulo: 0 },
    ],
  },
  {
    id: 'entrega',
    tanda: 2,
    desde: (m) => antesDeOleada(2)(m) && m.productores.length > 0,
    demora: MS_HASTA_QUE_EL_RECURSO_LLEGA,
    ...JUNTO_A_LA_BARRA,
    zonas: [RECURSOS],
    flechas: [{ x: 311, y: 134, angulo: -90 }],
  },
  {
    id: 'vado',
    tanda: 2,
    desde: antesDeOleada(2),
    x: 330,
    y: 180,
    zonas: [{ forma: 'elipse', x: 620, y: 592, radioX: 130, radioY: 72 }],
    flechas: [{ x: 425, y: 592, angulo: 0 }],
  },
  {
    id: 'sinArmas',
    tanda: 3,
    desde: (m) => m.estado === 'en-curso' && m.pabellones.some((p) => p.sinRecursos),
    ...JUNTO_A_LA_BARRA,
    zonas: [{ forma: 'rectangulo', x: 316, y: 5, ancho: 120, alto: 64 }],
    flechas: [{ x: 376, y: 134, angulo: -90 }],
  },
];
