import type { DefMarcha, Oleada, Tanda } from '../../sim/mision';
import { mapaDeExodo } from '../mapas/exodo';
import { placas } from '../textos/placas';
import { cartasDeExodo } from './exodo-cartas';
import type { Nivel } from './nivel';

const CARRETAS = 10;
const SEGUNDOS_ENTRE_CARRETAS = 4;

const caravana: DefMarcha = {
  unidad: 'carreta',
  grupos: Array.from({ length: CARRETAS }, (_, i) => ({ ingreso: 'atras', cantidad: 1, alSegundo: i * SEGUNDOS_ENTRE_CARRETAS })),
  ruta: ['atras', 'quebrada', 'valleN', 'valle', 'vuelta', 'medio', 'loma', 'bajada', 'salida'],
};

const linea = (ingreso: string, cantidad: number, segundosEntreUnidades: number): Tanda => ({
  unidad: 'linea_realista',
  cantidad,
  segundosEntreUnidades,
  ingreso,
});

const oleadas: readonly Oleada[] = [
  [linea('flancoS', 6, 2)],
  [linea('flancoS', 8, 2), linea('flancoN', 6, 2)],
  [linea('atras', 10, 1.8), linea('flancoN', 10, 1.8)],
  [linea('atras', 12, 1.6), linea('flancoS', 6, 2), linea('flancoN', 10, 1.8)],
  [linea('atras', 14, 1.4), linea('flancoS', 8, 2), linea('flancoN', 12, 1.6)],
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
    recursos: { caudales: 0, madera: 240, armas: 180, vestuario: 0 },
  },
  cartas: cartasDeExodo,
  placaPrevia: placas.antesDelExodo,
  placa: placas.exodo,
};
