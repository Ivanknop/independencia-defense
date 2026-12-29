export const EFECTOS = {
  altoDelArma: 36,
  boca: 24,
  msPoseTrasDisparo: 300,
  retroceso: { px: -3, ida: 90, vuelta: 90 },
  bayoneta: { px: 6, ida: 110, vuelta: 110 },
  lanzazo: { px: 8, ida: 120, vuelta: 200 },
  fogonazo: { ms: 170, radio: 20 },
  destello: { ms: 110, radio: 9 },
  humo: { nubes: 6, ms: 1300, subida: 18, empuje: 34, desde: 0.8, hasta: 2.2, opacidad: 0.95 },
  canonazo: { desdeElPuesto: { x: 0, y: 6 }, vuelo: 110, boca: 34, estallido: { ms: 260, radio: 45 }, nubes: 9 },
  pxPorSegundoDeCurva: 90,
  pxPorSegundoAlAlcanzar: 42,
} as const;
