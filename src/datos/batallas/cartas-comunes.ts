import type { Mision } from '../../sim/mision';

export const MS_DE_OBRA = 1100;
export const antesDeOleada = (n: number) => (m: Mision) => m.estado === 'entre-oleadas' && m.oleada === n - 1;
