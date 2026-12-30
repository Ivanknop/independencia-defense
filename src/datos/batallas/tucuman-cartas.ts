import { antesDeOleada } from './cartas-comunes';
import type { Carta } from './nivel';

const AL_CENTRO = { x: 320, y: 240, zonas: [] } as const;

export const cartasDeTucuman: readonly Carta[] = [
  { id: 'viento', tanda: 1, desde: antesDeOleada(1), ...AL_CENTRO },
  { id: 'langostas', tanda: 1, desde: antesDeOleada(2), ...AL_CENTRO },
];
