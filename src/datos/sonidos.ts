export const SONIDO = {
  volumen: 0.7,
  /** Cuánto se corre a un costado lo que pasa en el borde del mapa. */
  lado: 0.8,
  choque: { variantes: 10, volumen: 0.7, msEntreDos: 250 },
  pelea: { variantes: 3, volumen: 0.45, desdeParejas: 2, msAlCallar: 300 },
  disparo: { aLaVez: 4, msEntreDos: 60, tono: [0.92, 1.08], volumen: [0.75, 1] },
  clarin: { volumen: 0.7, msEntreDos: 6000 },
  construir: { volumen: 0.8 },
} as const;
