import type { DefMarcha, Oleada } from '../../sim/mision';
import { mapaDeHuaqui } from '../mapas/huaqui';
import { placas } from '../textos/placas';
import { cartasDeHuaqui } from './huaqui-cartas';
import type { Nivel } from './nivel';

const HOMBRES_POR_GRUPO = 4;
const SEGUNDOS_ENTRE_GRUPOS = 7;
const [LAGO, PAMPA] = mapaDeHuaqui.ingresos as [string, string];
const INGRESOS = [LAGO, PAMPA, LAGO, PAMPA, LAGO, PAMPA, LAGO, PAMPA, LAGO, PAMPA];

const retirada: DefMarcha = {
  unidad: 'retirado',
  grupos: INGRESOS.map((ingreso, i) => ({ ingreso, cantidad: HOMBRES_POR_GRUPO, alSegundo: i * SEGUNDOS_ENTRE_GRUPOS })),
};

const persecucion: Oleada = [
  { unidad: 'linea_realista', cantidad: 42, segundosEntreUnidades: 1.6, ingreso: LAGO },
  { unidad: 'linea_realista', cantidad: 36, segundosEntreUnidades: 1.8, ingreso: PAMPA },
];

export const huaqui: Nivel = {
  id: 'huaqui',
  ...mapaDeHuaqui,
  objetivo: { tipo: 'salvar', minimo: 20 },
  limiteFiltrados: Infinity,
  marcha: retirada,
  obraSoloAntes: true,
  fortificable: true,
  pabellones: ['milicianos'],
  conversiones: ['patricios'],
  produccion: ['aserradero', 'armeria'],
  vecesVidaEnemigo: 2.9,
  oleadas: [persecucion],
  recursos: ['madera', 'armas'],
  ajustes: {
    segundosHastaOleada: 5,
    recursos: { caudales: 0, madera: 290, armas: 320, vestuario: 0 },
  },
  cartas: cartasDeHuaqui,
  placaPrevia: placas.antesDeHuaqui,
  placa: placas.huaqui,
};
