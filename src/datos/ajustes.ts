import type { Ajustes, Oleada } from '../sim/mision';

export const ajustes: Ajustes = {
  segundosHastaOleada: 3,
  recursos: { caudales: 0, madera: 180, armas: 140, vestuario: 0 },
};

export const PIES_BAJO_CAMINO = 24;

export const oleadasCortas: readonly Oleada[] = [
  [{ unidad: 'linea_britanica', cantidad: 4, segundosEntreUnidades: 1.5 }],
  [{ unidad: 'linea_britanica', cantidad: 6, segundosEntreUnidades: 1.2 }],
];
