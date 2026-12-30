import type { Oleada, Tanda } from '../../sim/mision';
import { mapaDeTucuman, PRIMER_PASO } from '../mapas/tucuman';
import { placas } from '../textos/placas';
import type { Nivel } from './nivel';
import { cartasDeTucuman } from './tucuman-cartas';

const linea = (cantidad: number, segundosEntreUnidades: number, evitaNodo: string): Tanda => ({
  unidad: 'linea_realista',
  cantidad,
  segundosEntreUnidades,
  evitaNodo,
});
const deFrente = (cantidad: number, segundos: number) => linea(cantidad, segundos, PRIMER_PASO.rodeo);
const porElPuente = (cantidad: number, segundos: number) => linea(cantidad, segundos, PRIMER_PASO.camino);

const oleadas: readonly Oleada[] = [
  [deFrente(22, 1.5)],
  [porElPuente(34, 1.2)],
  [porElPuente(34, 1), deFrente(14, 1.2)],
  [deFrente(20, 1), porElPuente(38, 0.9)],
  [porElPuente(46, 0.8), deFrente(24, 0.9)],
  [porElPuente(30, 0.7), deFrente(26, 0.7), porElPuente(34, 0.6)],
];

export const tucuman: Nivel = {
  id: 'tucuman',
  ...mapaDeTucuman,
  objetivo: { tipo: 'no-dejar-pasar' },
  limiteFiltrados: 20,
  pabellones: ['milicianos', 'jinetes'],
  conversiones: ['patricios'],
  produccion: ['estancia', 'aserradero', 'armeria'],
  fortificable: true,
  sucesos: ['viento', 'langostas', 'viento', 'langostas', 'viento', 'langostas'],
  vecesVidaEnemigo: 2.1,
  oleadas,
  recursos: ['caudales', 'madera', 'armas'],
  ajustes: {
    segundosHastaOleada: 3,
    recursos: { caudales: 200, madera: 400, armas: 300, vestuario: 0 },
  },
  cartas: cartasDeTucuman,
  placaPrevia: placas.antesDeTucuman,
  placa: placas.tucuman,
};
