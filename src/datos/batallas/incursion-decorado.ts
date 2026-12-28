/**
 * Edificios y arboles de la mision incursion, en el lienzo de 1280 x 720.
 * x: borde izquierdo. base: linea de apoyo en el suelo.
 * profundidad: orden de dibujo. Un soldado usa la y de sus pies.
 */
export interface Decorado {
  readonly imagen: string;
  readonly x: number;
  readonly base: number;
  readonly profundidad: number;
}

export const imagenesDecorado = [
  'aljibe',
  'casa_azotea',
  'casa_rosada',
  'casa_teja',
  'casa_teja_angosta',
  'iglesia',
  'muro_norte',
  'muro_sur',
  'naranjo',
  'ombu',
  'torre',
] as const;

export const decorado: readonly Decorado[] = [
  { imagen: 'muro_norte', x: 1088, base: 258, profundidad: 0 },
  { imagen: 'muro_sur', x: 1088, base: 724, profundidad: 0 },
  { imagen: 'casa_azotea', x: 6, base: 103, profundidad: 103 },
  { imagen: 'casa_teja', x: 216, base: 103, profundidad: 103 },
  { imagen: 'casa_rosada', x: 408, base: 103, profundidad: 103 },
  { imagen: 'casa_azotea', x: 508, base: 103, profundidad: 103 },
  { imagen: 'casa_teja_angosta', x: 718, base: 103, profundidad: 103 },
  { imagen: 'casa_azotea', x: 873, base: 103, profundidad: 103 },
  { imagen: 'casa_teja_angosta', x: 1124, base: 104, profundidad: 104 },
  { imagen: 'casa_teja_angosta', x: 5, base: 210, profundidad: 210 },
  { imagen: 'casa_rosada', x: 981, base: 214, profundidad: 214 },
  { imagen: 'casa_rosada', x: 695, base: 312, profundidad: 312 },
  { imagen: 'casa_teja_angosta', x: 5, base: 314, profundidad: 314 },
  { imagen: 'torre', x: 1075, base: 326, profundidad: 326 },
  { imagen: 'naranjo', x: 436, base: 350, profundidad: 350 },
  { imagen: 'iglesia', x: 288, base: 352, profundidad: 352 },
  { imagen: 'ombu', x: 408, base: 452, profundidad: 452 },
  { imagen: 'torre', x: 1075, base: 470, profundidad: 470 },
  { imagen: 'aljibe', x: 361, base: 480, profundidad: 480 },
  { imagen: 'casa_teja_angosta', x: 5, base: 513, profundidad: 513 },
  { imagen: 'casa_rosada', x: 695, base: 541, profundidad: 541 },
  { imagen: 'naranjo', x: 358, base: 543, profundidad: 543 },
  { imagen: 'casa_rosada', x: 981, base: 627, profundidad: 627 },
  { imagen: 'casa_teja_angosta', x: 5, base: 628, profundidad: 628 },
  { imagen: 'casa_teja', x: 6, base: 744, profundidad: 744 },
  { imagen: 'casa_azotea', x: 202, base: 744, profundidad: 744 },
  { imagen: 'casa_teja_angosta', x: 416, base: 744, profundidad: 744 },
  { imagen: 'casa_azotea', x: 575, base: 744, profundidad: 744 },
  { imagen: 'casa_rosada', x: 789, base: 744, profundidad: 744 },
  { imagen: 'casa_teja', x: 893, base: 744, profundidad: 744 },
  { imagen: 'casa_teja_angosta', x: 1124, base: 744, profundidad: 744 },
];
