import { camino, type Mapa } from './mapa';

export const mapaDeExodo: Mapa = {
  fondo: 'assets/mapas/exodo-fondo.webp',
  decorado: [
    { imagen: 'llegada-atras', x: 1190, base: 517, profundidad: 517 },
    { imagen: 'llegada-adelante', x: 1182, base: 622, profundidad: 622 },
  ],
  ingresos: ['atras', 'flancoS', 'flancoN'],
  salidas: ['salida'],
  nodos: {
    atras: { x: -40, y: 170 },
    quebrada: { x: 260, y: 170 },
    valleN: { x: 260, y: 360 },
    valle: { x: 260, y: 560 },
    flancoS: { x: 260, y: 760 },
    vuelta: { x: 580, y: 560 },
    medio: { x: 580, y: 360 },
    alto: { x: 580, y: 170 },
    flancoN: { x: 580, y: -40 },
    lomaN: { x: 860, y: 170 },
    loma: { x: 860, y: 360 },
    bajada: { x: 860, y: 560 },
    salida: { x: 1320, y: 560 },
  },
  tramos: [
    ...camino('atras', 'quebrada', 'valleN', 'valle', 'vuelta', 'medio', 'alto', 'lomaN', 'loma', 'bajada', 'salida'),
    ...camino('flancoS', 'valle'),
    ...camino('valleN', 'medio', 'loma'),
    ...camino('flancoN', 'alto'),
  ],
  puestos: [
    { x: 120, y: 290 },
    { x: 420, y: 265 },
    { x: 420, y: 460 },
    { x: 720, y: 265 },
    { x: 720, y: 460 },
    { x: 980, y: 440 },
    { x: 980, y: 240 },
  ],
  puestosDeCanon: [3, 5],
  muros: [
    { x: 260, y: 460 },
    { x: 420, y: 360 },
    { x: 580, y: 460 },
    { x: 720, y: 360 },
    { x: 950, y: 560 },
  ],
  azoteas: [],
  retaguardia: [
    { x: 1218, y: 240 },
    { x: 1218, y: 370 },
  ],
};
