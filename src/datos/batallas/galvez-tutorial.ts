import type { Mision } from '../../sim/mision';
import type { PasoTutorial } from './nivel';

const antesDeOleada = (n: number) => (m: Mision) => m.estado === 'entre-oleadas' && m.oleada === n - 1;
const MS_HASTA_QUE_EL_RECURSO_LLEGA = 1500;

export const tutorial: readonly PasoTutorial[] = [
  {
    id: 'recursos',
    desde: antesDeOleada(1),
    luz: { x: 186, y: 5, ancho: 250, alto: 64 },
    tarjeta: 'abajo',
  },
  {
    id: 'barraca',
    desde: antesDeOleada(1),
    cumplido: (m) => m.pabellones.length > 0,
    luz: { x: 756, y: 198, ancho: 108, alto: 108 },
    tarjeta: 'abajo',
  },
  {
    id: 'produccion',
    desde: antesDeOleada(1),
    cumplido: (m) => m.productores.length > 0,
    luz: { x: 1126, y: 138, ancho: 108, alto: 528 },
    tarjeta: 'abajo',
  },
  {
    id: 'entrega',
    desde: (m) => antesDeOleada(2)(m) && m.productores.length > 0,
    demora: MS_HASTA_QUE_EL_RECURSO_LLEGA,
    luz: { x: 186, y: 5, ancho: 250, alto: 64 },
    tarjeta: 'abajo',
  },
  {
    id: 'vado',
    desde: antesDeOleada(2),
    luz: { x: 520, y: 530, ancho: 220, alto: 124 },
    tarjeta: 'arriba',
  },
  {
    id: 'sinArmas',
    desde: (m) => m.estado === 'en-curso' && m.pabellones.some((p) => p.sinRecursos),
    luz: { x: 316, y: 5, ancho: 120, alto: 64 },
    tarjeta: 'abajo',
  },
];
