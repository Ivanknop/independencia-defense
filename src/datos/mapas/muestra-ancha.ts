import { camino, type Mapa } from './mapa';

export const rutaDeMuestra = ['atras', 'pampa', 'vado', 'monte', 'cuesta', 'llegada'] as const;

export const mapaDeMuestraAncha: Mapa = {
  fondo: 'assets/mapas/muestra-ancha-fondo.webp',
  tamano: { ancho: 2520, alto: 1080 },
  decorado: [],
  ingresos: ['atras', 'norte', 'sur'],
  salidas: ['llegada'],
  nodos: {
    atras: { x: -40, y: 300 },
    pampa: { x: 500, y: 300 },
    vado: { x: 900, y: 650 },
    monte: { x: 1500, y: 650 },
    cuesta: { x: 1900, y: 350 },
    llegada: { x: 2560, y: 350 },
    norte: { x: 1200, y: -40 },
    filo: { x: 1200, y: 300 },
    sur: { x: 700, y: 1120 },
    recodo: { x: 700, y: 850 },
  },
  tramos: [...camino(...rutaDeMuestra), ...camino('norte', 'filo', 'monte'), ...camino('sur', 'recodo', 'vado')],
  puestos: [
    { x: 250, y: 190 },
    { x: 700, y: 330 },
    { x: 1000, y: 540 },
    { x: 1200, y: 770 },
    { x: 1700, y: 640 },
    { x: 2200, y: 240 },
    { x: 2200, y: 460 },
  ],
  puestosDeCanon: [2, 5],
  muros: [
    { x: 300, y: 300 },
    { x: 1300, y: 650 },
    { x: 2100, y: 350 },
  ],
  azoteas: [],
  retaguardia: [
    { x: 1950, y: 800 },
    { x: 2070, y: 800 },
  ],
};
