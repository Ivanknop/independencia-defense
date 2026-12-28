/** Carpeta de cada unidad en public/assets/sprites. Sin sprite (null), se dibuja la figura provisoria. */
export const spritePorUnidad = {
  infanteria: 'patricio',
  cazadores: null,
  linea_realista: 'linea_realista',
} as const satisfies Record<string, string | null>;

export type Unidad = keyof typeof spritePorUnidad;
export type IdSprite = NonNullable<(typeof spritePorUnidad)[Unidad]>;

export const esUnidad = (nombre: string): nombre is Unidad => nombre in spritePorUnidad;

export const sprites: readonly IdSprite[] = Object.values(spritePorUnidad).filter((s) => s !== null);

/** Vistas con archivo propio. El oeste es el este espejado. */
export type VistaPropia = 'sur' | 'este' | 'norte';

/** Marchas ya animadas: `marcha-<vista>.png` y su JSON. Donde falta, se usa la vista quieta. */
export const marchas: Partial<Record<IdSprite, readonly VistaPropia[]>> = {
  patricio: ['sur', 'este', 'norte'],
  linea_realista: ['sur', 'este', 'norte'],
};

export const CUADROS_MARCHA = 8;

/** Distancia que recorre un soldado en un ciclo completo de marcha. Más chico, pasos más rápidos. */
export const PX_POR_CICLO: Record<IdSprite, number> = { patricio: 28, linea_realista: 28 };
