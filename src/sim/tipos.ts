/** Definiciones que la simulación recibe desde src/datos. Tiempos en segundos, distancias en unidades del lienzo. */

export interface Punto {
  readonly x: number;
  readonly y: number;
}

export type TipoTropa = 'infanteria' | 'cazadores';
export type TipoProduccion = 'estancia' | 'aserradero' | 'armeria' | 'tienda';
export type Recurso = 'caudales' | 'madera' | 'armas' | 'vestuario';
export type Recursos = Record<Recurso, number>;

interface DefCombatiente {
  readonly vida: number;
  readonly dano: number;
  /** Tiempo entre golpes o disparos. */
  readonly recarga: number;
  /** Distancia a la que puede golpear o disparar. */
  readonly alcance: number;
  /** Unidades por segundo. */
  readonly velocidad: number;
}

export interface DefTropa extends DefCombatiente {
  /** Si bloquea, sale al cruce de un enemigo a esta distancia de su lugar. Si es null, tira sin bloquear. */
  readonly bloqueo: number | null;
}

export type DefEnemigo = DefCombatiente;

export interface DefPabellon {
  readonly costo: Partial<Recursos>;
  readonly costoSoldado: Partial<Recursos>;
  readonly dotacion: number;
  readonly entrenamiento: number;
}

export interface DefProduccion {
  readonly costo: Partial<Recursos>;
  readonly recurso: Recurso;
  /** Cuánto rinde cada entrega, por nivel. */
  readonly cantidad: readonly number[];
}

export interface Reglas {
  /** El daño varía al azar hasta esta fracción, hacia arriba o hacia abajo. */
  readonly variacionDano: number;
  /** Cuánto se aparta como máximo cada enemigo del centro del camino. */
  readonly desplazamiento: number;
  /** Separación entre los infantes: x a lo largo de la calle, y a lo ancho. */
  readonly formacionInfanteria: Punto;
  /** Separación entre cazadores. Forman contra el borde de la calle, del lado de su puesto. */
  readonly formacionCazadores: number;
  /** Distancia mínima entre dos formaciones: separa a las que comparten punto de reunión. */
  readonly separacionFormaciones: number;
  /** Puerta del pabellón, medida desde su puesto. */
  readonly puerta: Punto;
  /** Segundos entre una entrega y otra de cada edificio de producción. */
  readonly segundosEntreEntregas: number;
  readonly mejora: {
    /** Costo de pasar al nivel 2, al 3...: veces el costo de construir. */
    readonly costos: readonly number[];
    /** Fracción de vida y de daño de la tropa que suma cada nivel. */
    readonly vida: number;
    readonly dano: number;
    /** Soldados que suma cada nivel. */
    readonly dotacion: number;
  };
  /** Fracción de lo gastado que vuelve al vender un edificio. */
  readonly devolucion: number;
  /** Cuánto puede apartarse alguien del centro de la calle sin pisar los muros. */
  readonly bordes: { readonly lado: number; readonly arriba: number; readonly abajo: number };
}

export interface Catalogo {
  readonly tropas: Readonly<Record<TipoTropa, DefTropa>>;
  readonly enemigos: Readonly<Record<string, DefEnemigo>>;
  readonly pabellones: Readonly<Record<TipoTropa, DefPabellon>>;
  readonly produccion: Readonly<Record<TipoProduccion, DefProduccion>>;
  readonly reglas: Reglas;
}

export function distancia(a: Punto, b: Punto): number {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}
