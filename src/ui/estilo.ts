/** Medidas en unidades del lienzo (1280 x 720). A 844 x 390, 88 equivale a 48 px reales. */
export const TACTIL = 88;
export const SEPARACION = 12;

/** Única letra del juego. Letra, pesos, tamaños y colores de texto se definen solo acá. */
export const FUENTE = "'Ibarra Real Nova', serif";

export const PESO = {
  /** Títulos y botones. */
  titulo: '700',
  texto: '600',
  /** Placas históricas y bajada de la portada. */
  placa: 'italic 400',
} as const;

/** En unidades del lienzo. Ninguno baja de 26: a 844 x 390 son 14 px reales. */
export const TAMANO = {
  minimo: 26,
  menu: 26,
  depuracion: 26,
  barra: 28,
  ayuda: 30,
  detalle: 32,
  muestra: 34,
  cerrar: 34,
  titulo: 68,
  bajada: 29,
  fechas: 30,
  botonColonial: 35,
  portada: 118,
} as const;

export const COLOR = {
  tinta: 0x2b2118,
  papel: 0xf0e2c0,
  camino: 0xb89f6d,
  apagado: 0x8d7f66,
  resaltado: 0xf7c948,
  /** Botón elegido con el teclado. */
  foco: 0xe3c98d,
} as const;

export const TINTA = '#2b2118';
export const PAPEL = '#f0e2c0';

/** Número de un recurso que no alcanza, y color claro para escribir sobre tinta. */
export const FALTA = { sobrePapel: '#b3201a', sobreTinta: PAPEL } as const;

export const COLOR_PORTADA = {
  tinta: 0x33261c,
  tintaTexto: '#33261c',
} as const;

/** Texto de cada botón colonial. */
export const COLOR_BOTON = {
  principal: '#f7edd3',
  secundario: '#33261c',
  medio: '#33261c',
  chico: '#f7edd3',
  'chico-azul': '#f7edd3',
} as const;

export function letra(tamano: number, color: string, peso: string = PESO.texto) {
  return { fontFamily: FUENTE, fontStyle: peso, fontSize: `${tamano}px`, color };
}

/** En la misión, soldados y edificios usan la y de su base (0 a 744): la interfaz va por encima. */
export const PROFUNDIDAD = {
  mapa: 0,
  suelo: 0.5,
  puestos: 0.8,
  marcas: 800,
  depuracion: 900,
  barra: 1000,
  menu: 2000,
  recuadro: 3000,
} as const;
