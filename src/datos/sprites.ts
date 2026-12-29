export const spritePorUnidad = {
  patricio: 'patricio',
  linea_realista: 'linea_realista',
  miliciano: 'miliciano',
  linea_britanica: 'linea_britanica',
  jinete_criollo: 'jinete_criollo',
  miliciano_paraguayo: 'miliciano_paraguayo',
  fusilero_paraguayo: 'fusilero_paraguayo',
} as const satisfies Record<string, string>;

export type Unidad = keyof typeof spritePorUnidad;
export type IdSprite = (typeof spritePorUnidad)[Unidad];

export const esUnidad = (nombre: string): nombre is Unidad => nombre in spritePorUnidad;

export const todosLosSprites: readonly IdSprite[] = [...new Set(Object.values(spritePorUnidad))];

const SIN_NIVEL: readonly IdSprite[] = ['jinete_criollo'];

export const sprites: readonly IdSprite[] = todosLosSprites.filter((id) => !SIN_NIVEL.includes(id));

export type VistaPropia = 'sur' | 'este' | 'norte';

/** En píxeles: el lado del cuadro y la última fila que tocan los pies. */
interface Cuadro {
  readonly lado: number;
  readonly pies: number;
}

export interface FormaDeSprite {
  readonly quieto: Cuadro;
  readonly marcha: Cuadro & {
    readonly vistas: readonly VistaPropia[];
    readonly cuadros: number;
    readonly pxPorCiclo: number;
  };
}

export const CUADROS_MARCHA = 8;

const VISTAS_PROPIAS: readonly VistaPropia[] = ['sur', 'este', 'norte'];

const soldado: FormaDeSprite = {
  quieto: { lado: 64, pies: 61 },
  marcha: { lado: 84, pies: 71, vistas: VISTAS_PROPIAS, cuadros: CUADROS_MARCHA, pxPorCiclo: 28 },
};

export const formas: Record<IdSprite, FormaDeSprite> = {
  patricio: soldado,
  linea_realista: soldado,
  linea_britanica: soldado,
  miliciano: soldado,
  miliciano_paraguayo: soldado,
  fusilero_paraguayo: soldado,
  jinete_criollo: {
    quieto: { lado: 96, pies: 93 },
    marcha: { lado: 96, pies: 93, vistas: VISTAS_PROPIAS, cuadros: 4, pxPorCiclo: 80 },
  },
};

const porSprite = <T>(ids: readonly IdSprite[], dato: (forma: FormaDeSprite) => T) =>
  Object.fromEntries(ids.map((id) => [id, dato(formas[id])])) as Record<IdSprite, T>;

export const vistasConMarcha: Partial<Record<IdSprite, readonly VistaPropia[]>> = porSprite(sprites, (f) => f.marcha.vistas);

export const PX_POR_CICLO_DE_MARCHA = porSprite(todosLosSprites, (f) => f.marcha.pxPorCiclo);

export interface PoseDeAtaque {
  readonly centroDelCuerpo: number;
  readonly punta: { readonly x: number; readonly y: number };
}

const posesDelMiliciano: Record<VistaPropia, PoseDeAtaque> = {
  este: { centroDelCuerpo: 48, punta: { x: 85, y: 23 } },
  sur: { centroDelCuerpo: 40, punta: { x: 59, y: 43 } },
  norte: { centroDelCuerpo: 48, punta: { x: 21, y: 23 } },
};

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
  miliciano: posesDelMiliciano,
  miliciano_paraguayo: posesDelMiliciano,
  fusilero_paraguayo: posesDelMiliciano,
};
