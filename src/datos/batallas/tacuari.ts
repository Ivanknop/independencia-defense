import type { Oleada, Tanda } from '../../sim/mision';
import { mapaDeTacuari } from '../mapas/tacuari';
import { placas } from '../textos/placas';
import type { Nivel } from './nivel';
import { cartasDeTacuari } from './tacuari-cartas';

const SEGUNDOS_POR_OLEADA = 45;
const POR_GRUPO = 4;

const milicia = (ingreso: string, grupos: number, segundosEntreUnidades: number): Tanda[] =>
  grupos > 0 ? [{ unidad: 'miliciano_paraguayo', cantidad: grupos * POR_GRUPO, segundosEntreUnidades, ingreso }] : [];

const [PASO, BOTES, PICADA] = mapaDeTacuari.ingresos as readonly [string, string, string];

const oleada = (paso: number, botes: number, picada: number, segundos: number): Oleada => [
  ...milicia(PASO, paso, segundos),
  ...milicia(BOTES, botes, segundos),
  ...milicia(PICADA, picada, segundos),
];

export const tacuari: Nivel = {
  id: 'tacuari',
  ...mapaDeTacuari,
  objetivo: { tipo: 'resistir', segundosPorOleada: SEGUNDOS_POR_OLEADA },
  limiteFiltrados: 18,
  pabellones: ['milicianos'],
  conversiones: ['patricios'],
  produccion: ['aserradero', 'armeria'],
  fortificable: true,
  heroe: 'tambor',
  vecesVidaEnemigo: 3.3,
  /** El paso y los botes distraen. El grueso llega por la picada, desde la tercera. */
  oleadas: [
    oleada(6, 0, 0, 1.2),
    oleada(4, 4, 0, 1.4),
    oleada(3, 2, 5, 1.4),
    oleada(3, 3, 6, 1.4),
    oleada(3, 3, 8, 1.2),
  ],
  recursos: ['madera', 'armas'],
  ajustes: {
    segundosHastaOleada: 3,
    recursos: { caudales: 0, madera: 200, armas: 140, vestuario: 0 },
  },
  cartas: cartasDeTacuari,
  placaPrevia: placas.antesDeTacuari,
  placa: placas.tacuari,
};
