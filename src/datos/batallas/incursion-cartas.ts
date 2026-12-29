import { alcanza, type Mision } from '../../sim/mision';
import { antesDeOleada, MS_DE_OBRA } from './cartas-comunes';
import type { Carta, Zona } from './nivel';

const PUESTO_DEL_PORTON = 8;
const PORTON: Zona = { forma: 'rectangulo', x: 962, y: 216, ancho: 112, alto: 108 };
const JUNTO_AL_PORTON = { x: 180, y: 240, zonas: [PORTON], flechas: [{ x: 892, y: 270, angulo: 0 }] } as const;

const delPorton = (m: Mision) => m.pabellones.find((p) => p.puesto === PUESTO_DEL_PORTON);

function puedeConvertir(m: Mision): boolean {
  const pabellon = delPorton(m);
  const conversion = pabellon && m.conversionDe(pabellon);
  return !!conversion && alcanza(m.recursos, conversion.costo);
}

function puedeMejorar(m: Mision): boolean {
  const pabellon = delPorton(m);
  const costo = pabellon && m.costoMejora(pabellon);
  return !!costo && alcanza(m.recursos, costo);
}

export const cartasDeIncursion: readonly Carta[] = [
  {
    id: 'porton',
    tanda: 1,
    desde: antesDeOleada(1),
    cumplida: (m) => delPorton(m) !== undefined,
    ...JUNTO_AL_PORTON,
  },
  {
    id: 'conversion',
    tanda: 2,
    desde: (m) => antesDeOleada(1)(m) && puedeConvertir(m),
    cumplida: (m) => m.pabellones.some((p) => p.tipo === 'patricios'),
    demora: MS_DE_OBRA,
    ...JUNTO_AL_PORTON,
  },
  {
    id: 'calles',
    tanda: 3,
    desde: antesDeOleada(2),
    x: 180,
    y: 240,
    zonas: [164, 266, 460, 562].map((y) => ({ forma: 'rectangulo', x: 1144, y: y - 48, ancho: 112, alto: 96 })),
    flechas: [
      { x: 1074, y: 215, angulo: 0 },
      { x: 1074, y: 511, angulo: 0 },
    ],
  },
  {
    id: 'mejora',
    tanda: 4,
    desde: (m) => m.estado === 'entre-oleadas' && m.oleada >= 2 && puedeMejorar(m),
    cumplida: (m) => m.pabellones.some((p) => p.nivel > 1),
    ...JUNTO_AL_PORTON,
  },
];
