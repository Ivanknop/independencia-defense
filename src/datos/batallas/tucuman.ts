import type { Oleada, Tanda } from '../../sim/mision';
import { mapaDeTucuman } from '../mapas/tucuman';
import { placas } from '../textos/placas';
import type { Nivel } from './nivel';
import { cartasDeTucuman } from './tucuman-cartas';

const linea = (ingreso: string, cantidad: number, segundosEntreUnidades: number): Tanda => ({
  unidad: 'linea_realista',
  cantidad,
  segundosEntreUnidades,
  ingreso,
});

const oleadas: readonly Oleada[] = [
  [linea('oC', 22, 1.5)],
  [linea('oC', 17, 1.6), linea('oN', 17, 1.6)],
  [linea('oN', 23, 1.4), linea('oS', 23, 1.4)],
  [linea('oC', 20, 1.4), linea('oS', 20, 1.4), linea('nN', 18, 1.5)],
  [linea('oN', 24, 1.2), linea('oC', 23, 1.2), linea('oS', 23, 1.2)],
  [linea('oN', 24, 1), linea('oC', 24, 1), linea('oS', 22, 1), linea('nN', 20, 1.1)],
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
  vecesVidaEnemigo: 2.2,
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
