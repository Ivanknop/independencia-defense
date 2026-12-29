import type { Ajustes, DefMision } from '../../sim/mision';
import type { Punto, Recurso } from '../../sim/tipos';

export interface Decorado {
  readonly imagen: string;
  readonly x: number;
  readonly base: number;
  readonly profundidad: number;
  readonly espejado?: true;
  readonly mecido?: true;
}

export interface Nivel extends DefMision {
  readonly id: string;
  readonly fondo: string;
  readonly decorado: readonly Decorado[];
  readonly lluvia?: true;
  readonly agua?: { readonly desdeX: number; readonly hastaX: number };
  readonly muros: readonly Punto[];
  readonly azoteas: readonly Punto[];
  readonly recursos: readonly Recurso[];
  readonly ajustes: Ajustes;
}
