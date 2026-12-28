import * as Phaser from 'phaser';
import { marchas, sprites, type IdSprite, type VistaPropia } from '../datos/sprites';
import { ALTO_FIGURA } from './figuras';

export const VISTAS = ['sur', 'este', 'norte', 'oeste'] as const;
export type Vista = (typeof VISTAS)[number];

/** El oeste no tiene archivo propio: es el este espejado. */
const ARCHIVOS: readonly VistaPropia[] = ['sur', 'este', 'norte'];
const archivoDe = (vista: Vista): VistaPropia => (vista === 'oeste' ? 'este' : vista);
const claveMarcha = (id: IdSprite, vista: VistaPropia) => `${id}-marcha-${vista}`;
/** Alto de `patricio` dentro del lienzo de 64 px. Todas las tropas comparten su escala. */
const ALTO_DIBUJO = 61;
export const ESCALA_BATALLA = ALTO_FIGURA / ALTO_DIBUJO;
/** Altura de los pies: el dibujo termina 2 px antes del borde; en la marcha, con lienzo de 84, 12 px antes. */
const ORIGEN_QUIETO = 62 / 64;
const ORIGEN_MARCHA = 72 / 84;

export function cargarSprites(escena: Phaser.Scene): void {
  for (const id of sprites) {
    for (const vista of ARCHIVOS) {
      const clave = `${id}-${vista}`;
      if (!escena.textures.exists(clave)) escena.load.image(clave, `assets/sprites/${id}/${vista}.png`);
    }
    for (const vista of marchas[id] ?? []) {
      const clave = claveMarcha(id, vista);
      const archivo = `assets/sprites/${id}/marcha-${vista}`;
      if (!escena.textures.exists(clave)) escena.load.atlas(clave, `${archivo}.png`, `${archivo}.json`);
    }
  }
}

/** El pixel art no se suaviza al escalar. El resto del juego, pintado, sí. Llamar desde create(). */
export function prepararSprites(escena: Phaser.Scene): void {
  for (const id of sprites) {
    const claves = ARCHIVOS.map((vista) => `${id}-${vista}`);
    for (const vista of marchas[id] ?? []) claves.push(claveMarcha(id, vista));
    for (const clave of claves) escena.textures.get(clave).setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
}

/** Crea el sprite con los pies apoyados en el punto dado. */
export function crearSprite(
  escena: Phaser.Scene,
  id: IdSprite,
  vista: Vista,
  x: number,
  pies: number,
  escala = ESCALA_BATALLA,
): Phaser.GameObjects.Image {
  const imagen = escena.add.image(x, pies, `${id}-sur`).setScale(escala);
  return orientar(imagen, id, vista);
}

/** Con `cuadro`, dibuja ese cuadro de la marcha; sin él, o si la vista no está animada, la figura quieta. */
export function orientar(
  imagen: Phaser.GameObjects.Image,
  id: IdSprite,
  vista: Vista,
  cuadro: number | null = null,
): Phaser.GameObjects.Image {
  const archivo = archivoDe(vista);
  const marcha = cuadro !== null && (marchas[id]?.includes(archivo) ?? false);
  if (marcha) imagen.setTexture(claveMarcha(id, archivo), `marcha-${archivo}-${cuadro}`);
  else imagen.setTexture(`${id}-${archivo}`);
  return imagen.setOrigin(0.5, marcha ? ORIGEN_MARCHA : ORIGEN_QUIETO).setFlipX(vista === 'oeste');
}

/** Vista que corresponde a mirar en una dirección, o null si no hay dirección. */
export function vistaHacia(dx: number, dy: number): Vista | null {
  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return null;
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? 'este' : 'oeste';
  return dy > 0 ? 'sur' : 'norte';
}
