import type { Nivel } from './nivel';
import { cartasDeQuilmes } from './quilmes-cartas';

const puestos = [
  { x: 575, y: 350 },
  { x: 585, y: 120 },
  { x: 815, y: 330 },
  { x: 1080, y: 420 },
];

export const quilmes: Nivel = {
  id: 'quilmes',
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
  lluvia: true,
  agua: { desdeX: 130, hastaX: 215 },
  ingreso: 'desembarco',
  llegada: 'salida',
  limiteFiltrados: 6,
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
    { desde: 'desembarco', hasta: 'playa', peso: 1 },
    { desde: 'playa', hasta: 'pajonal', peso: 1 },
    { desde: 'pajonal', hasta: 'lomada', peso: 1 },
    { desde: 'lomada', hasta: 'banado', peso: 1 },
    { desde: 'banado', hasta: 'pie', peso: 1 },
    { desde: 'pie', hasta: 'barranca', peso: 1 },
    { desde: 'barranca', hasta: 'camino', peso: 1 },
    { desde: 'camino', hasta: 'salida', peso: 1 },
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
  pabellones: [],
  produccion: [],
  tropaPrestada: { tipo: 'miliciano', grupos: 3, soldadosPorGrupo: 4 },
  oleadas: [
    [
      { unidad: 'linea_britanica', cantidad: 6, segundosEntreUnidades: 2.5 },
      { unidad: 'linea_britanica', cantidad: 12, segundosEntreUnidades: 0.8 },
    ],
  ],
  recursos: [],
  cartas: cartasDeQuilmes(puestos),
  siguiente: 'galvez',
  ajustes: {
    segundosHastaOleada: 3,
    recursos: { caudales: 0, madera: 0, armas: 0, vestuario: 0 },
  },
};
