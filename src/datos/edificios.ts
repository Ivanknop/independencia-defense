import type { TipoEntrenable, TipoProduccion } from '../sim/tipos';

export type TipoPabellon = TipoEntrenable | 'artilleria';
export type TipoEdificio = TipoPabellon | TipoProduccion;

export const imagenesEdificios: Record<Exclude<TipoEdificio, 'artilleria'>, string> = {
  milicianos: 'assets/mapas/incursion/pabellon-milicianos.png',
  patricios: 'assets/mapas/incursion/pabellon-infanteria.png',
  jinetes: 'assets/mapas/incursion/corral.png',
  estancia: 'assets/mapas/incursion/estancia.png',
  aserradero: 'assets/mapas/incursion/aserradero.png',
  armeria: 'assets/mapas/incursion/armeria.png',
  tienda: 'assets/mapas/incursion/tienda.png',
};

export const BASE_EDIFICIO = {
  'lote-tropa': 40,
  'lote-produccion': 42,
} as const;

export const BANDERIN = {
  imagen: 'assets/mapas/incursion/banderin.png',
  separacion: 26,
  asoma: 14,
} as const;

export const techosPabellones: Record<TipoPabellon, { bordeIzquierdo: number; bajada: number }> = {
  milicianos: { bordeIzquierdo: 13, bajada: 28 },
  patricios: { bordeIzquierdo: 7, bajada: 0 },
  jinetes: { bordeIzquierdo: 24, bajada: 0 },
  artilleria: { bordeIzquierdo: 6, bajada: 0 },
};

/** Mirando a la derecha. `lado` y `pies`, en píxeles de la imagen; lo demás, en el lienzo y desde los pies del cañón. */
export const EMPLAZAMIENTO = {
  lado: { ancho: 96, alto: 64 },
  pies: 61,
  dibujo: { ancho: 78, alto: 44 },
  base: 30,
  boca: { x: 38, y: -39 },
  artilleros: [
    { pose: 'artillero', x: 14, y: -14 },
    { pose: 'artillero-mecha', x: -40, y: 6 },
  ],
  msDisparo: 170,
} as const;
