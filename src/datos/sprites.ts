export const spritePorUnidad = {
  patricio: 'patricio',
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

export interface PoseDeAtaque {
  readonly centroDelCuerpo: number;
  readonly punta: { readonly x: number; readonly y: number };
}

/** En píxeles de `ataque-<vista>.png`. Una unidad sin poses ataca con la imagen quieta. */
export const posesDeAtaque: Partial<Record<IdSprite, Record<VistaPropia, PoseDeAtaque>>> = {
  patricio: {
    este: { centroDelCuerpo: 48, punta: { x: 83, y: 21 } },
    sur: { centroDelCuerpo: 48, punta: { x: 68, y: 31 } },
    norte: { centroDelCuerpo: 48, punta: { x: 23, y: 20 } },
  },
  linea_realista: {
    este: { centroDelCuerpo: 48, punta: { x: 80, y: 23 } },
    sur: { centroDelCuerpo: 44, punta: { x: 61, y: 41 } },
    norte: { centroDelCuerpo: 48, punta: { x: 24, y: 21 } },
  },
  linea_britanica: {
    este: { centroDelCuerpo: 48, punta: { x: 79, y: 17 } },
    sur: { centroDelCuerpo: 48, punta: { x: 61, y: 24 } },
    norte: { centroDelCuerpo: 48, punta: { x: 22, y: 17 } },
  },
  miliciano: {
    este: { centroDelCuerpo: 48, punta: { x: 85, y: 23 } },
    sur: { centroDelCuerpo: 40, punta: { x: 59, y: 43 } },
    norte: { centroDelCuerpo: 48, punta: { x: 21, y: 23 } },
  },
};

export const CUADROS_MARCHA = 8;

export const PX_POR_CICLO_DE_MARCHA: Record<IdSprite, number> = {
  patricio: 28,
  linea_realista: 28,
  linea_britanica: 28,
  miliciano: 28,
};
