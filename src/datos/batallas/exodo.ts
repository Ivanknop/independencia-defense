import type { DefMarcha, Oleada, Tanda } from '../../sim/mision';
import { caminoDeLaCaravana, mapaDeExodo } from '../mapas/exodo';
import { placas } from '../textos/placas';
import { cartasDeExodo } from './exodo-cartas';
import type { Nivel } from './nivel';

const [ATRAS, MONTE, SIERRA, LOMA] = mapaDeExodo.ingresos as [string, string, string, string];
const CARRETAS = 10;
const SEGUNDOS_ENTRE_CARRETAS = 4;

const caravana: DefMarcha = {
  unidad: 'carreta',
  grupos: Array.from({ length: CARRETAS }, (_, i) => ({ ingreso: ATRAS, cantidad: 1, alSegundo: i * SEGUNDOS_ENTRE_CARRETAS })),
  ruta: caminoDeLaCaravana,
};

const linea = (ingreso: string, cantidad: number, segundosEntreUnidades: number): Tanda => ({
  unidad: 'linea_realista',
  cantidad,
  segundosEntreUnidades,
  ingreso,
});

const oleadas: readonly Oleada[] = [
  [linea(MONTE, 8, 1.8)],
  [linea(MONTE, 10, 1.8)],
  [linea(ATRAS, 10, 1.8), linea(SIERRA, 10, 1.6)],
  [linea(ATRAS, 12, 1.6), linea(SIERRA, 10, 1.6), linea(LOMA, 6, 1.8)],
  [linea(ATRAS, 14, 1.4), linea(LOMA, 12, 1.6)],
  [linea(ATRAS, 16, 1.2), linea(LOMA, 10, 1.6)],
];

export const exodo: Nivel = {
  id: 'exodo',
  ...mapaDeExodo,
  objetivo: { tipo: 'escoltar', minimo: 6, segundosPorOleada: 28 },
  limiteFiltrados: Infinity,
  marcha: caravana,
  tierraArrasada: true,
  pabellones: ['milicianos'],
  conversiones: ['patricios'],
  produccion: ['aserradero', 'armeria'],
  vecesVidaEnemigo: 2.4,
  oleadas,
  recursos: ['madera', 'armas'],
  ajustes: {
    segundosHastaOleada: 5,
    recursos: { caudales: 0, madera: 360, armas: 260, vestuario: 0 },
  },
  cartas: cartasDeExodo,
  placaPrevia: placas.antesDelExodo,
  placa: placas.exodo,
};
