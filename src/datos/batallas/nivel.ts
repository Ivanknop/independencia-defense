import type { Ajustes, DefMision, Mision } from '../../sim/mision';
import type { Punto, Recurso } from '../../sim/tipos';

export interface Decorado {
  readonly imagen: string;
  readonly x: number;
  readonly base: number;
  readonly profundidad: number;
  readonly espejado?: true;
  readonly mecido?: true;
}

export interface Rectangulo {
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
}

export type IdPasoTutorial = 'recursos' | 'barraca' | 'produccion' | 'entrega' | 'vado' | 'sinArmas';

export interface PasoTutorial {
  readonly id: IdPasoTutorial;
  readonly desde: (m: Mision) => boolean;
  readonly cumplido?: (m: Mision) => boolean;
  readonly demora?: number;
  readonly luz: Rectangulo;
  readonly tarjeta: 'arriba' | 'abajo';
}

export interface DefQuema {
  readonly quemado: { readonly imagen: string; readonly x: number; readonly y: number };
  readonly fuego: Rectangulo;
  readonly caminoY: number;
}

export interface Placa {
  readonly texto: string;
  readonly fuente: readonly string[] | null;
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
  readonly tutorial?: readonly PasoTutorial[];
  readonly quema?: DefQuema;
  readonly placa?: Placa;
  readonly siguiente?: string;
}
