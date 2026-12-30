export interface Punto {
  readonly x: number;
  readonly y: number;
}

export type TipoEntrenable = 'milicianos' | 'patricios' | 'jinetes';
export type TipoTropa = 'miliciano' | 'patricio' | 'jinete';
export type TipoProduccion = 'estancia' | 'aserradero' | 'armeria' | 'tienda';
export type Recurso = 'caudales' | 'madera' | 'armas' | 'vestuario';
export type Recursos = Record<Recurso, number>;

export type Arma = 'lanza' | 'fusil';

export interface DefArma {
  readonly alcance: number;
  readonly disparo: {
    readonly alcance: number;
    readonly segundosApuntar: number;
    readonly segundosRecarga: number;
    readonly vecesDano: number;
  } | null;
}

interface DefCombatiente {
  readonly arma: Arma;
  readonly vida: number;
  readonly dano: number;
  readonly segundosEntreAtaques: number;
  readonly velocidad: number;
}

export interface DefTropa extends DefCombatiente {
  readonly radioBloqueo: number;
  /** A caballo no bloquea: carga desde su ancla, golpea y vuelve. */
  readonly montada?: true;
}

export type DefEnemigo = DefCombatiente;

export interface DefPabellon {
  readonly tropa: TipoTropa;
  readonly conversion?: { readonly a: TipoEntrenable; readonly costo: Partial<Recursos> };
  readonly costo: Partial<Recursos>;
  readonly costoSoldado: Partial<Recursos>;
  readonly dotacion: number;
  readonly segundosEntrenamiento: number;
  /** Sin dato, el de las reglas. */
  readonly radioAnclaPorNivel?: readonly number[];
}

export interface DefProduccion {
  readonly costo: Partial<Recursos>;
  readonly recurso: Recurso;
  readonly cantidadPorNivel: readonly number[];
  readonly cantidadPorOleada?: readonly number[];
}

export interface DefArtilleria {
  readonly costo: Partial<Recursos>;
  readonly alcanceMinimo: number;
  readonly alcancePorNivel: readonly number[];
  readonly radioDano: number;
  /** Cuánto puede apartarse de la horizontal, a izquierda o a derecha. */
  readonly gradosDeTiro: number;
  /** Con un enemigo suelto a esta distancia, los artilleros dejan de tirar. */
  readonly distanciaHostigado: number;
  readonly dano: number;
  readonly segundosRecargaPorNivel: readonly number[];
  readonly resistencia: number;
}

export interface DefMuro {
  /** Lo que cuesta levantarlo y cada mejora. */
  readonly costoPorNivel: readonly Partial<Recursos>[];
  readonly vidaPorNivel: readonly number[];
  /** Qué parte de su daño le hace un arma de mano. */
  readonly vecesDano: number;
  /** Con un enemigo a esta distancia no se puede reparar. */
  readonly distanciaAtacado: number;
  /** Ante el muro se amontonan en filas; solo las primeras llegan a golpearlo. */
  readonly fila: {
    readonly enemigos: number;
    readonly distancia: number;
    readonly separacion: number;
    readonly queGolpean: number;
  };
}

export interface DefCaballeria {
  /** Hasta dónde sale a buscar enemigos, por la calle. */
  readonly alcance: number;
  /** Desde esta distancia el primer golpe vale `vecesDano`. */
  readonly pxDeCarga: number;
  readonly vecesDano: number;
  readonly segundosEntreCargas: number;
  /** Lo más que un enemigo puede retenerlo. */
  readonly segundosFrenado: number;
  readonly probabilidadDeFreno: Readonly<Record<Arma, number>>;
  readonly vecesDanoDeLanza: number;
}

export type IdProtegido = 'retirado' | 'carreta';

/** Propios que cruzan el mapa sin pelear. */
export interface DefProtegido {
  readonly vida: number;
  readonly velocidad: number;
  /** Con un enemigo suelto a esta distancia no avanza. */
  readonly distanciaQueDetiene?: number;
}

export type IdSuceso = 'viento' | 'langostas';

export interface DefSuceso {
  /** Desde que sale la oleada. */
  readonly demora: number;
  readonly segundos: number;
  readonly vecesAlcanceDelFusil?: number;
  /** Los enemigos caminan más lento y no atacan. */
  readonly vecesVelocidadEnemiga?: number;
}

export type IdHeroe = 'tambor';

/** Un personaje que alienta a toda la tropa por un rato, pocas veces por batalla. No pelea ni recibe daño. */
export interface DefHeroe {
  readonly usos: number;
  readonly segundos: number;
  readonly vecesDano: number;
  /** Cuántas veces más aguanta la tropa mientras dura. */
  readonly vecesVida: number;
}

export interface Reglas {
  readonly variacionDano: number;
  readonly desvioMaximo: number;
  readonly separacionInfantes: Punto;
  readonly alcancePersecucion: number;
  readonly vecesRitmoPropio: number;
  readonly radioAnclaPorNivel: readonly number[];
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
  readonly desvioMaximoAbajo: number;
  readonly segundosRetiradaFingida: number;
  readonly desercion: { readonly parteDeVida: number; readonly probabilidad: number; readonly vidaAlPasarse: number };
  /** Un edificio propio que se quema al irse: retiene a los enemigos que estén cerca. */
  readonly incendio: { readonly segundos: number; readonly radio: number };
}

export interface Catalogo {
  readonly armas: Readonly<Record<Arma, DefArma>>;
  readonly tropas: Readonly<Record<TipoTropa, DefTropa>>;
  readonly enemigos: Readonly<Record<string, DefEnemigo>>;
  readonly pabellones: Readonly<Record<TipoEntrenable, DefPabellon>>;
  readonly produccion: Readonly<Record<TipoProduccion, DefProduccion>>;
  readonly artilleria: DefArtilleria;
  readonly muro: DefMuro;
  readonly heroes: Readonly<Record<IdHeroe, DefHeroe>>;
  readonly caballeria: DefCaballeria;
  readonly protegidos: Readonly<Record<IdProtegido, DefProtegido>>;
  readonly sucesos: Readonly<Record<IdSuceso, DefSuceso>>;
  readonly reglas: Reglas;
}

export function distancia(a: Punto, b: Punto): number {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}
