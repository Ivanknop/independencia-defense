import type { Ajustes, DefMision } from '../src/sim/mision';
import { mapaFijo } from './mapa-fijo';

export const nivelConCorral: DefMision = {
  ...mapaFijo,
  limiteFiltrados: 1000,
  pabellones: ['milicianos', 'jinetes'],
  conversiones: ['patricios'],
  produccion: ['estancia', 'aserradero', 'armeria'],
  vecesVidaEnemigo: 2,
  oleadas: [26, 36, 46].map((cantidad) => [{ unidad: 'linea_realista', cantidad, segundosEntreUnidades: 1 }]),
};

export const ajustesHolgados: Ajustes = {
  segundosHastaOleada: 3,
  recursos: { caudales: 9000, madera: 9000, armas: 9000, vestuario: 0 },
};
