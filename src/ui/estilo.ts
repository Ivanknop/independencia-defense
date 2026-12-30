export const TACTIL = 88;
export const SEPARACION = 12;
export const SELLO = { radio: 52 } as const;

export const FUENTE = "'Ibarra Real Nova', serif";

export const PESO = {
  titulo: '700',
  texto: '600',
  placa: 'italic 400',
} as const;

export const TAMANO = {
  minimo: 26,
  menu: 26,
  depuracion: 26,
  barra: 28,
  ayuda: 30,
  detalle: 32,
  placa: 29,
  cartaTitulo: 33,
  cartaTexto: 27,
  muestra: 34,
  cerrar: 34,
  titulo: 68,
  sello: 60,
  tituloInterludio: 42,
  tituloOpcion: 38,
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
  episodioLiberado: 0xfffdf6,
  velo: 0x1c1208,
  aro: 0xb3271f,
  aroFondo: 0xfbeecb,
  resaltado: 0xf7c948,
  foco: 0xe3c98d,
  alcance: 0x2f6fe0,
  fogonazo: 0xffb13c,
  fogonazoCentro: 0xfff4c4,
  espuma: 0xe6eef0,
  lluvia: 0xe2ecf2,
  vidaPropia: 0x7cc4ee,
  vidaEnemiga: 0xf08a2c,
} as const;

export const TINTA = '#2b2118';
export const PAPEL = '#f0e2c0';

export const FALTA = { sobrePapel: '#b3201a', sobreTinta: PAPEL } as const;

export const COLOR_SELLO = {
  ganado: { numero: PAPEL, relieve: '#5a0f0c' },
  disponible: { numero: TINTA, relieve: '#f3d690' },
  bloqueado: { numero: PAPEL, relieve: '#3a2f28' },
} as const;

export const COLOR_PORTADA = {
  tinta: 0x33261c,
  tintaTexto: '#33261c',
} as const;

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

export const PROFUNDIDAD = {
  mapa: 0,
  suelo: 0.5,
  puestos: 0.8,
  marcas: 2000,
  lluvia: 2050,
  depuracion: 2100,
  /** De acá para arriba no se mueve con la cámara. */
  interfaz: 2900,
  barra: 3000,
  tutorial: 3500,
  menu: 4000,
  recuadro: 5000,
} as const;
