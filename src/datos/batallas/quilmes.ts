import type { Nivel } from './nivel';

export const quilmes: Nivel = {
  id: 'quilmes',
  fondo: 'assets/mapas/quilmes-fondo.png',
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
  puestos: [
    { x: 575, y: 350 },
    { x: 585, y: 120 },
    { x: 815, y: 330 },
    { x: 1080, y: 420 },
  ],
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
  tropaPrestada: { tipo: 'milicianos', grupos: 3, soldadosPorGrupo: 4 },
  oleadas: [
    [
      { unidad: 'infante_britanico', cantidad: 6, segundosEntreUnidades: 2.5 },
      { unidad: 'infante_britanico', cantidad: 12, segundosEntreUnidades: 1 },
    ],
  ],
  ajustes: {
    segundosHastaPrimeraOleada: 3,
    segundosEntreOleadas: 0,
    recursos: { caudales: 0, madera: 0, armas: 0, vestuario: 0 },
  },
};
