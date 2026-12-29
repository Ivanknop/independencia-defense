export const spritePorUnidad = {
  infanteria: 'patricio',
  linea_realista: 'linea_realista',
  miliciano: 'miliciano',
  linea_britanica: 'linea_britanica',
} as const satisfies Record<string, string>;

export type Unidad = keyof typeof spritePorUnidad;
export type IdSprite = (typeof spritePorUnidad)[Unidad];

export const esUnidad = (nombre: string): nombre is Unidad => nombre in spritePorUnidad;

export const sprites: readonly IdSprite[] = [...new Set(Object.values(spritePorUnidad))];

export type VistaPropia = 'sur' | 'este' | 'norte';

export const vistasConMarcha: Partial<Record<IdSprite, readonly VistaPropia[]>> = {
  patricio: ['sur', 'este', 'norte'],
  linea_realista: ['sur', 'este', 'norte'],
  linea_britanica: ['sur', 'este', 'norte'],
  miliciano: ['sur', 'este', 'norte'],
};

/** Al sumar `ataque-este.png`, `ataque-sur.png` o `ataque-norte.png` a una unidad, se anota acá. */
export const vistasConAtaque: Partial<Record<IdSprite, readonly VistaPropia[]>> = {};

export const CUADROS_MARCHA = 8;

export const PX_POR_CICLO_DE_MARCHA: Record<IdSprite, number> = {
  patricio: 28,
  linea_realista: 28,
  linea_britanica: 28,
  miliciano: 28,
};
