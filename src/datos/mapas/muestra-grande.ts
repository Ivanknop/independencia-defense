import { camino, type Mapa } from './mapa';

export const mapaDeMuestraGrande: Mapa = {
  fondo: 'assets/mapas/muestra-grande-fondo.webp',
  tamano: { ancho: 1920, alto: 1080 },
  decorado: [],
  ingresos: ['oeste', 'sur'],
  salidas: ['este'],
  nodos: {
    oeste: { x: -40, y: 180 },
    llano: { x: 400, y: 180 },
    cruce: { x: 700, y: 480 },
    loma: { x: 1100, y: 480 },
    bajada: { x: 1400, y: 760 },
    este: { x: 1960, y: 760 },
    sur: { x: 500, y: 1120 },
    recodo: { x: 500, y: 800 },
  },
  tramos: [...camino('oeste', 'llano', 'cruce', 'loma', 'bajada', 'este'), ...camino('sur', 'recodo', 'cruce')],
  puestos: [
    { x: 200, y: 70 },
    { x: 900, y: 370 },
    { x: 900, y: 590 },
    { x: 1250, y: 480 },
    { x: 1700, y: 650 },
    { x: 1700, y: 870 },
    { x: 620, y: 870 },
  ],
  puestosDeCanon: [2, 4],
  muros: [
    { x: 1000, y: 480 },
    { x: 1550, y: 760 },
  ],
  azoteas: [],
  retaguardia: [
    { x: 1300, y: 150 },
    { x: 1420, y: 150 },
  ],
};
