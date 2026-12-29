import type { Ajustes, Oleada } from '../sim/mision';

export const ajustes: Ajustes = {
  segundosHastaOleada: 3,
  recursos: { caudales: 0, madera: 160, armas: 60, vestuario: 0 },
};

export const PIES_BAJO_CAMINO = 24;

export const oleadasCortas: readonly Oleada[] = [
  [{ unidad: 'linea_realista', cantidad: 4, segundosEntreUnidades: 1.5 }],
  [{ unidad: 'linea_realista', cantidad: 6, segundosEntreUnidades: 1.2 }],
];
