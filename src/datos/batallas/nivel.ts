import type { Ajustes, DefMision } from '../../sim/mision';
import type { Punto } from '../../sim/tipos';

export interface Nivel extends DefMision {
  readonly id: string;
  readonly fondo: string;
  readonly muros: readonly Punto[];
  readonly azoteas: readonly Punto[];
  readonly ajustes: Ajustes;
}
