export interface CartaInterludio {
  readonly titulo: string;
  readonly texto: string;
  readonly fuente: readonly string[] | null;
}

export interface OpcionDecision {
  readonly id: string;
  readonly texto: string;
}

export interface Interludio {
  readonly id: string;
  readonly fondo: string;
  readonly cartas: readonly CartaInterludio[];
  readonly decision?: readonly OpcionDecision[];
}
