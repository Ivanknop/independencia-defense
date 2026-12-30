export const BOTON_SALIR = { tipo: 'medio', x: 98, y: 674 } as const;
export const BOTON_EFECTOS = { tipo: 'medio', x: 1182, y: 674 } as const;
export const BOTON_ESPECIAL = { x: 264, y: 660, radio: 48 } as const;
export const BOTON_ZOOM = { x: 1228, y: 148 } as const;
export const BOTON_EMPEZAR = { tipo: 'principal', x: 1132, y: 51 } as const;
export const CARTA = { ancho: 640, alto: 240, anchoTexto: 350 } as const;
const AIRE_DE_CARTA = 28;
export const loQueTapaLaCarta = ({ x, y }: { x: number; y: number }) => ({
  x: x - AIRE_DE_CARTA,
  y: y - AIRE_DE_CARTA,
  ancho: CARTA.ancho + AIRE_DE_CARTA * 2,
  alto: CARTA.alto + AIRE_DE_CARTA * 2,
});
export const BOTON_JUGAR_NIVEL = { tipo: 'principal', x: 1096, y: 640 } as const;
export const BOTON_VOLVER = { tipo: 'medio', x: 136, y: 640 } as const;
export const PANEL_NIVEL = { x: 640, y: 640, alto: 118, textoX: 260 } as const;
export const BOTON_OTRA_PARTE = { tipo: 'medio', x: 1160, y: 196 } as const;
export const TITULO_CAMPANA = { x: 890, y: 90 } as const;
export const CARTA_INTERLUDIO = {
  x: 640,
  y: 540,
  ancho: 1180,
  alto: 330,
  margen: 36,
  yBotones: 642,
  xSeguir: 1044,
  xSaltear: 736,
} as const;
export const CARTA_DECISION = { ...CARTA_INTERLUDIO, y: 476, alto: 458 } as const;
export const OPCION_DECISION = { y: 500, ancho: 540, alto: 160, separacion: 28 } as const;
