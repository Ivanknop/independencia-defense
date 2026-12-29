import type { Ajustes, DefMision, Mision } from '../../sim/mision';
import type { Objetivo } from '../../sim/objetivo';
import type { Punto, Recurso } from '../../sim/tipos';
import type { VentajaDeExpedicion } from '../interludios/mayo';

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

export type Forma =
  | ({ readonly forma: 'rectangulo' } & Rectangulo)
  | {
      readonly forma: 'elipse';
      readonly x: number;
      readonly y: number;
      readonly radioX: number;
      readonly radioY: number;
    };

export type Zona = Forma & { readonly sigueMientras?: (m: Mision) => boolean };

export type IdCarta =
  | 'desembarco'
  | 'camino'
  | 'tropas'
  | 'recursos'
  | 'rancho'
  | 'produccion'
  | 'entrega'
  | 'vado'
  | 'sinArmas'
  | 'porton'
  | 'conversion'
  | 'calles'
  | 'mejora'
  | 'canon'
  | 'retirada';

export interface Carta extends Punto {
  readonly id: IdCarta;
  readonly tanda: number;
  readonly desde: (m: Mision) => boolean;
  readonly cumplida?: (m: Mision) => boolean;
  readonly demora?: number;
  readonly zonas: readonly Zona[];
  readonly flechas?: readonly (Punto & { readonly angulo: number })[];
  readonly recorrido?: true;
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

export interface PlacaPrevia extends Placa {
  readonly titulo: string;
  readonly detalle: string;
}

export interface Nivel extends DefMision {
  readonly id: string;
  readonly objetivo: Objetivo;
  readonly fondo: string;
  readonly decorado: readonly Decorado[];
  readonly lluvia?: true;
  readonly agua?: { readonly desdeX: number; readonly hastaX: number };
  readonly muros: readonly Punto[];
  readonly azoteas: readonly Punto[];
  readonly recursos: readonly Recurso[];
  readonly ajustes: Ajustes;
  /** Lo que se eligió en el interludio con este `id`. */
  readonly ventajas?: { readonly id: string; readonly decision: readonly VentajaDeExpedicion[] };
  readonly cartas?: readonly Carta[];
  readonly quema?: DefQuema;
  readonly placa?: Placa;
  readonly placaPrevia?: PlacaPrevia;
  readonly siguiente?: string;
}
