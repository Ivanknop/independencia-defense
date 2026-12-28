import type { TipoProduccion, TipoTropa } from '../sim/tipos';

/** La artillería ya tiene edificio, pero todavía no se puede construir: le falta el soldado. */
export type TipoPabellon = TipoTropa | 'artilleria';
export type TipoEdificio = TipoPabellon | TipoProduccion;

/** Imagen de cada edificio. Para cambiar una, alcanza con tocar esta lista. Se dibujan sin estirar. */
export const imagenesEdificios: Record<TipoEdificio, string> = {
  infanteria: 'assets/mapas/incursion/pabellon-infanteria.png',
  cazadores: 'assets/mapas/incursion/pabellon-cazadores.png',
  artilleria: 'assets/mapas/incursion/pabellon-artilleria.png',
  estancia: 'assets/mapas/incursion/estancia.png',
  aserradero: 'assets/mapas/incursion/aserradero.png',
  armeria: 'assets/mapas/incursion/armeria.png',
  tienda: 'assets/mapas/incursion/tienda.png',
};

/** Distancia desde el centro del lote hasta la base del edificio. */
export const BASE_EDIFICIO = {
  'lote-tropa': 40,
  'lote-produccion': 42,
} as const;

export const BANDERIN = {
  imagen: 'assets/mapas/incursion/banderin.png',
  separacion: 26,
  /** Cuánto sobresale por encima del techo. */
  asoma: 14,
} as const;

/** Dónde empieza el techo en cada imagen, y cuánto más abajo van los banderines después del primero. */
export const techosPabellones: Record<TipoPabellon, { bordeIzquierdo: number; bajada: number }> = {
  infanteria: { bordeIzquierdo: 7, bajada: 0 },
  // El primero va sobre el mangrullo; el resto, sobre la paja
  cazadores: { bordeIzquierdo: 13, bajada: 28 },
  artilleria: { bordeIzquierdo: 6, bajada: 0 },
};

/** Recorte de la imagen de artillería con el cañón, para el menú. */
export const RECORTE_CANON = { x: 17, y: 34, ancho: 46, alto: 48 } as const;
