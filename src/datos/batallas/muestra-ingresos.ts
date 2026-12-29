import type { Nivel } from './nivel';

/** No es una batalla: es el mapa para ver y probar varios ingresos y salidas. */
export const muestraIngresos: Nivel = {
  id: 'muestra-ingresos',
  fondo: 'assets/mapas/muestra-ingresos-fondo.png',
  decorado: [],
  ingreso: 'oesteNorte',
  otrosIngresos: ['oesteSur', 'arriba'],
  llegada: 'salidaNorte',
  otrasSalidas: ['salidaSur'],
  objetivo: { tipo: 'no-dejar-pasar' },
  limiteFiltrados: 15,
  nodos: {
    oesteNorte: { x: -40, y: 260 },
    oesteSur: { x: -40, y: 540 },
    arriba: { x: 560, y: -40 },
    cruceNorte: { x: 560, y: 260 },
    cruceSur: { x: 560, y: 540 },
    salidaNorte: { x: 1320, y: 260 },
    salidaSur: { x: 1320, y: 540 },
  },
  tramos: [
    { desde: 'oesteNorte', hasta: 'cruceNorte', peso: 1 },
    { desde: 'oesteSur', hasta: 'cruceSur', peso: 1 },
    { desde: 'arriba', hasta: 'cruceNorte', peso: 1 },
    { desde: 'cruceNorte', hasta: 'cruceSur', peso: 1 },
    { desde: 'cruceNorte', hasta: 'salidaNorte', peso: 1 },
    { desde: 'cruceSur', hasta: 'salidaSur', peso: 1 },
  ],
  puestos: [
    { x: 360, y: 400 },
    { x: 760, y: 400 },
  ],
  puestosDeCanon: [1],
  reuniones: [
    { x: 360, y: 540 },
    { x: 760, y: 260 },
  ],
  muros: [],
  azoteas: [],
  retaguardia: [{ x: 1200, y: 400 }],
  pabellones: ['milicianos'],
  produccion: ['aserradero'],
  oleadas: [
    [
      { unidad: 'linea_realista', cantidad: 4, segundosEntreUnidades: 1.5 },
      { unidad: 'linea_realista', cantidad: 6, segundosEntreUnidades: 1, ingreso: 'oesteSur' },
      { unidad: 'linea_realista', cantidad: 3, segundosEntreUnidades: 2, ingreso: 'arriba' },
    ],
    [{ unidad: 'linea_realista', cantidad: 8, segundosEntreUnidades: 1, ingreso: 'arriba' }],
  ],
  recursos: ['madera', 'armas'],
  ajustes: { segundosHastaOleada: 3, recursos: { caudales: 0, madera: 150, armas: 120, vestuario: 0 } },
};
