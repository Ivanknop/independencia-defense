import type { Ajustes } from '../sim/mision';
import type { Oleada } from './batallas/incursion';

export const ajustes: Ajustes = {
  segundosHastaPrimeraOleada: 15,
  segundosEntreOleadas: 8,
  recursos: { caudales: 300, madera: 160, armas: 120, vestuario: 100 },
};

export const PIES_BAJO_CAMINO = 24;

export const oleadasCortas: readonly Oleada[] = [
  { unidad: 'linea_realista', cantidad: 4, segundosEntreUnidades: 1.5 },
  { unidad: 'linea_realista', cantidad: 6, segundosEntreUnidades: 1.2 },
];
