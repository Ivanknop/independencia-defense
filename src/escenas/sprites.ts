import * as Phaser from 'phaser';
import { vistasConAtaque, vistasConMarcha, sprites, type IdSprite, type VistaPropia } from '../datos/sprites';
import { ALTO_FIGURA } from './figuras';

export const VISTAS = ['sur', 'este', 'norte', 'oeste'] as const;
export type Vista = (typeof VISTAS)[number];

const VISTAS_CON_ARCHIVO: readonly VistaPropia[] = ['sur', 'este', 'norte'];
const archivoDe = (vista: Vista): VistaPropia => (vista === 'oeste' ? 'este' : vista);
const claveMarcha = (id: IdSprite, vista: VistaPropia) => `${id}-marcha-${vista}`;
const claveAtaque = (id: IdSprite, vista: VistaPropia) => `${id}-ataque-${vista}`;
const ALTO_PATRICIO_EN_SPRITE = 61;
export const ESCALA_BATALLA = ALTO_FIGURA / ALTO_PATRICIO_EN_SPRITE;
const ORIGEN_QUIETO = 62 / 64;
const ORIGEN_MARCHA = 72 / 84;

export function cargarSprites(escena: Phaser.Scene): void {
  for (const id of sprites) {
    for (const vista of VISTAS_CON_ARCHIVO) {
      const clave = `${id}-${vista}`;
      if (!escena.textures.exists(clave)) escena.load.image(clave, `assets/sprites/${id}/${vista}.png`);
    }
    for (const vista of vistasConAtaque[id] ?? []) {
      const clave = claveAtaque(id, vista);
      if (!escena.textures.exists(clave)) escena.load.image(clave, `assets/sprites/${id}/ataque-${vista}.png`);
    }
    for (const vista of vistasConMarcha[id] ?? []) {
      const clave = claveMarcha(id, vista);
      const archivo = `assets/sprites/${id}/marcha-${vista}`;
      if (!escena.textures.exists(clave)) escena.load.atlas(clave, `${archivo}.png`, `${archivo}.json`);
    }
  }
}

export function usarFiltroPixelArt(escena: Phaser.Scene): void {
  for (const id of sprites) {
    const claves = VISTAS_CON_ARCHIVO.map((vista) => `${id}-${vista}`);
    for (const vista of vistasConMarcha[id] ?? []) claves.push(claveMarcha(id, vista));
    for (const vista of vistasConAtaque[id] ?? []) claves.push(claveAtaque(id, vista));
    for (const clave of claves) escena.textures.get(clave).setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
}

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

export function orientar(
  imagen: Phaser.GameObjects.Image,
  id: IdSprite,
  vista: Vista,
  cuadro: number | null = null,
  ataca = false,
): Phaser.GameObjects.Image {
  const archivo = archivoDe(vista);
  const marcha = cuadro !== null && (vistasConMarcha[id]?.includes(archivo) ?? false);
  if (marcha) imagen.setTexture(claveMarcha(id, archivo), `marcha-${archivo}-${cuadro}`);
  else if (ataca && vistasConAtaque[id]?.includes(archivo)) imagen.setTexture(claveAtaque(id, archivo));
  else imagen.setTexture(`${id}-${archivo}`);
  return imagen.setOrigin(0.5, marcha ? ORIGEN_MARCHA : ORIGEN_QUIETO).setFlipX(vista === 'oeste');
}

export function vistaHacia(dx: number, dy: number): Vista | null {
  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return null;
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? 'este' : 'oeste';
  return dy > 0 ? 'sur' : 'norte';
}
