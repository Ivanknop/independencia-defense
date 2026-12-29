import { camino, curva, type Mapa } from './mapa';

/** Tramos de unos 30 px, para probar que nada dependa de tramos largos. */
const sinuoso = curva(
  'sinuoso',
  Array.from({ length: 17 }, (_, i) => ({ x: -40 + i * 30, y: Math.round(540 + 45 * Math.sin(i / 2)) })),
);
const arco = curva(
  'arco',
  Array.from({ length: 12 }, (_, i) => {
    const angulo = -Math.PI / 2 + (i / 11) * (Math.PI / 2);
    return { x: Math.round(720 + 300 * Math.cos(angulo)), y: Math.round(600 + 250 * Math.sin(angulo)) };
  }),
);

/** No es una batalla: junta diagonales, curvas, tres ingresos y dos salidas. */
export const mapaDeMuestra: Mapa = {
  fondo: 'assets/mapas/muestra-caminos-fondo.png',
  decorado: [],
  ingresos: ['noroeste', 'sinuoso0', 'arriba'],
  salidas: ['este', 'abajo'],
  nodos: {
    noroeste: { x: -40, y: 130 },
    cruce: { x: 420, y: 330 },
    arriba: { x: 760, y: -40 },
    este: { x: 1320, y: 200 },
    abajo: { x: 1100, y: 760 },
    ...sinuoso.nodos,
    ...arco.nodos,
  },
  tramos: [
    ...camino('noroeste', 'cruce', 'arco0'),
    ...camino(...sinuoso.nombres, 'cruce'),
    ...camino('arriba', 'arco0', 'este'),
    ...camino(...arco.nombres, 'abajo'),
  ],
  puestos: [
    { x: 250, y: 400 },
    { x: 560, y: 220 },
    { x: 700, y: 470 },
    { x: 1080, y: 420 },
  ],
  puestosDeCanon: [2, 3],
  muros: [],
  azoteas: [],
  retaguardia: [{ x: 1200, y: 480 }],
};
