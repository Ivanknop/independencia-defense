export interface Punto {
  readonly x: number;
  readonly y: number;
}

export type TipoEntrenable = 'infanteria' | 'cazadores';
export type TipoTropa = TipoEntrenable | 'miliciano';
export type TipoProduccion = 'estancia' | 'aserradero' | 'armeria' | 'tienda';
export type Recurso = 'caudales' | 'madera' | 'armas' | 'vestuario';
export type Recursos = Record<Recurso, number>;

interface DefCombatiente {
  readonly vida: number;
  readonly dano: number;
  readonly segundosEntreAtaques: number;
  readonly alcance: number;
  readonly velocidad: number;
}

export interface DefTropa extends DefCombatiente {
  readonly radioBloqueo: number | null;
}

export type DefEnemigo = DefCombatiente;

export interface DefPabellon {
  readonly costo: Partial<Recursos>;
  readonly costoSoldado: Partial<Recursos>;
  readonly dotacion: number;
  readonly segundosEntrenamiento: number;
}

export interface DefProduccion {
  readonly costo: Partial<Recursos>;
  readonly recurso: Recurso;
  readonly cantidadPorNivel: readonly number[];
  readonly cantidadPorOleada?: readonly number[];
}

export interface Reglas {
  readonly variacionDano: number;
  readonly desvioMaximo: number;
  readonly separacionInfantes: Punto;
  readonly separacionCazadores: number;
  readonly separacionFormaciones: number;
  readonly puertaDesdePuesto: Punto;
  readonly segundosEntreEntregas: number;
  readonly mejora: {
    readonly vecesCosto: readonly number[];
    readonly aumentoVida: number;
    readonly aumentoDano: number;
    readonly soldadosExtra: number;
  };
  readonly fraccionDevuelta: number;
  readonly fraccionReparacion: number;
  readonly ayudaVecinos: Partial<Recursos>;
  readonly margenesCalle: { readonly lado: number; readonly arriba: number; readonly abajo: number };
}

export interface Catalogo {
  readonly tropas: Readonly<Record<TipoTropa, DefTropa>>;
  readonly enemigos: Readonly<Record<string, DefEnemigo>>;
  readonly pabellones: Readonly<Record<TipoEntrenable, DefPabellon>>;
  readonly produccion: Readonly<Record<TipoProduccion, DefProduccion>>;
  readonly reglas: Reglas;
}

export function distancia(a: Punto, b: Punto): number {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}
