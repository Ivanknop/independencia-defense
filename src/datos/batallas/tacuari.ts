import type { Oleada, Tanda } from '../../sim/mision';
import { mapaDeTacuari } from '../mapas/tacuari';
import { placas } from '../textos/placas';
import type { Nivel } from './nivel';
import { cartasDeTacuari } from './tacuari-cartas';

const SEGUNDOS_POR_OLEADA = 45;
const LANCEROS_POR_FUSILERO = 3;

/** Grupos de cuatro: tres con lanza y uno con fusil. */
const milicia = (ingreso: string, grupos: number, segundosEntreUnidades: number): Tanda[] =>
  Array.from({ length: grupos }).flatMap(() => [
    { unidad: 'miliciano_paraguayo', cantidad: LANCEROS_POR_FUSILERO, segundosEntreUnidades, ingreso },
    { unidad: 'fusilero_paraguayo', cantidad: 1, segundosEntreUnidades, ingreso },
  ]);

const oleada = (norte: number, oeste: number, sur: number, segundos: number): Oleada => [
  ...milicia('norte', norte, segundos),
  ...milicia('oeste', oeste, segundos),
  ...milicia('sur', sur, segundos),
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
  vecesVidaEnemigo: 3.1,
  oleadas: [
    oleada(0, 6, 0, 1.2),
    oleada(4, 4, 0, 1.4),
    oleada(3, 4, 3, 1.4),
    oleada(4, 4, 4, 1.4),
    oleada(5, 4, 5, 1.2),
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
