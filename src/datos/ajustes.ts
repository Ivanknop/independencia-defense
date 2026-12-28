import type { Ajustes } from '../sim/mision';
import type { Oleada } from './batallas/incursion';

/** Ritmo y recursos iniciales de la misión incursion. Hipótesis de balance. */
export const ajustes: Ajustes = {
  esperaInicial: 15,
  esperaEntreOleadas: 8,
  recursos: { caudales: 300, madera: 160, armas: 120, vestuario: 100 },
};

/** Distancia vertical entre el camino y los pies del soldado. */
export const PIES_BAJO_CAMINO = 24;

/** Pocos enemigos, para llegar rápido al final: `?oleadas=corta`. */
export const oleadasCortas: readonly Oleada[] = [
  { unidad: 'linea_realista', cantidad: 4, segundosEntreUnidades: 1.5 },
  { unidad: 'linea_realista', cantidad: 6, segundosEntreUnidades: 1.2 },
];
