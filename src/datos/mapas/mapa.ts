import type { DefMapa } from '../../sim/mision';
import type { DefTramo } from '../../sim/recorrido';
import type { Punto } from '../../sim/tipos';

export interface Decorado {
  readonly imagen: string;
  readonly x: number;
  readonly base: number;
  readonly profundidad: number;
  readonly espejado?: true;
  readonly mecido?: true;
}

/** Todo lo que depende del dibujo del terreno. Rehacer un mapa es cambiar su archivo y su imagen. */
export interface Mapa extends DefMapa {
  readonly fondo: string;
  readonly decorado: readonly Decorado[];
  readonly agua?: { readonly desdeX: number; readonly hastaX: number };
  readonly muros: readonly Punto[];
  readonly azoteas: readonly Punto[];
  /** Dónde se para el héroe del nivel, fuera de los caminos. */
  readonly lugarDelHeroe?: Punto;
}

export const ANCHO_CAMINO = 80;

/** Los tramos que unen esos nodos, en orden. */
export const camino = (...nodos: readonly string[]): DefTramo[] =>
  nodos.slice(1).map((hasta, i) => ({ desde: nodos[i]!, hasta }));

/** Nodos numerados para un camino curvo: `nombre0`, `nombre1`… */
export function curva(nombre: string, puntos: readonly Punto[]): { nodos: Record<string, Punto>; nombres: string[] } {
  const nombres = puntos.map((_, i) => `${nombre}${i}`);
  return { nodos: Object.fromEntries(puntos.map((p, i) => [nombres[i]!, p])), nombres };
}
