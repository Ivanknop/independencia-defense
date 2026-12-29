import type { Mapa } from './mapa';

const puestos = [
  { x: 575, y: 350 },
  { x: 585, y: 120 },
  { x: 815, y: 330 },
  { x: 1080, y: 420 },
];

export const mapaDeQuilmes: Mapa = {
  fondo: 'assets/mapas/quilmes-fondo.png',
  decorado: [
    { imagen: 'bote', x: 28, base: 330, profundidad: 330, mecido: true },
    { imagen: 'bote', x: 70, base: 430, profundidad: 430, mecido: true },
    { imagen: 'bote', x: 22, base: 585, profundidad: 585, mecido: true },
    { imagen: 'bote-varado', x: 238, base: 395, profundidad: 395 },
    { imagen: 'bote-varado', x: 262, base: 622, profundidad: 622, espejado: true },
    { imagen: 'rancho', x: 1130, base: 215, profundidad: 215 },
    { imagen: 'talas', x: 985, base: 210, profundidad: 210 },
    { imagen: 'talas', x: 1150, base: 610, profundidad: 610 },
    { imagen: 'talas', x: 985, base: 655, profundidad: 655, espejado: true },
    { imagen: 'canon', x: 940, base: 228, profundidad: 228 },
    { imagen: 'canon', x: 938, base: 575, profundidad: 575 },
  ],
  agua: { desdeX: 130, hastaX: 215 },
  ingresos: ['desembarco'],
  salidas: ['salida'],
  nodos: {
    desembarco: { x: 130, y: 500 },
    playa: { x: 300, y: 500 },
    pajonal: { x: 470, y: 500 },
    lomada: { x: 470, y: 230 },
    banado: { x: 700, y: 230 },
    pie: { x: 700, y: 440 },
    barranca: { x: 960, y: 440 },
    camino: { x: 960, y: 300 },
    salida: { x: 1320, y: 300 },
  },
  tramos: [
    { desde: 'desembarco', hasta: 'playa' },
    { desde: 'playa', hasta: 'pajonal' },
    { desde: 'pajonal', hasta: 'lomada' },
    { desde: 'lomada', hasta: 'banado' },
    { desde: 'banado', hasta: 'pie' },
    { desde: 'pie', hasta: 'barranca' },
    { desde: 'barranca', hasta: 'camino' },
    { desde: 'camino', hasta: 'salida' },
  ],
  puestos,
  reuniones: [
    { x: 470, y: 350 },
    { x: 585, y: 230 },
    { x: 815, y: 440 },
    { x: 960, y: 370 },
  ],
  muros: [],
  azoteas: [],
  retaguardia: [],
};
