export const CAMARA = {
  zoomDeArranque: 1,
  zoomMaximo: 1.6,
  /** En píxeles reales del dispositivo: hasta acá es un toque. */
  pxDeToque: 10,
  msDeViaje: 450,
  pxPorSegundo: 900,
  /** Franja del borde del lienzo que mueve la cámara con el puntero. */
  pxDeBorde: 14,
  /** Cuánto acerca cada píxel de rueda. */
  zoomPorPxDeRueda: 0.0015,
  /** Hasta dónde bajan la barra de recursos y "Saltear tutorial". */
  pisoDeLaBarra: 66,
  /** Lo que tapan arriba la barra de recursos y los botones. */
  franjaDeArriba: 97,
} as const;

export const PELIGRO = {
  /** Distancia a una salida desde la que se avisa. */
  pxDeSalida: 340,
  /** Cuánto dura el aviso después del último golpe. */
  msTrasElGolpe: 2500,
} as const;
