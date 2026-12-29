import * as Phaser from 'phaser';
import { formas, posesDeAtaque, sprites, type IdSprite, type VistaPropia } from '../datos/sprites';
import type { Punto } from '../sim/tipos';
import { ALTO_FIGURA } from './figuras';

export const VISTAS = ['sur', 'este', 'norte', 'oeste'] as const;
export type Vista = (typeof VISTAS)[number];

const VISTAS_CON_ARCHIVO: readonly VistaPropia[] = ['sur', 'este', 'norte'];
const archivoDe = (vista: Vista): VistaPropia => (vista === 'oeste' ? 'este' : vista);
const claveMarcha = (id: IdSprite, vista: VistaPropia) => `${id}-marcha-${vista}`;
const claveAtaque = (id: IdSprite, vista: VistaPropia) => `${id}-ataque-${vista}`;
const ALTO_PATRICIO_EN_SPRITE = 61;
export const ESCALA_BATALLA = ALTO_FIGURA / ALTO_PATRICIO_EN_SPRITE;
const origenDe = ({ pies, lado }: { readonly pies: number; readonly lado: number }) => (pies + 1) / lado;
const ANCHO_POSE = 96;

const vistasConPose = (id: IdSprite) => (posesDeAtaque[id] ? VISTAS_CON_ARCHIVO : []);

export function cargarSprites(escena: Phaser.Scene, ids: readonly IdSprite[] = sprites): void {
  for (const id of ids) {
    for (const vista of VISTAS_CON_ARCHIVO) {
      const clave = `${id}-${vista}`;
      if (!escena.textures.exists(clave)) escena.load.image(clave, `assets/sprites/${id}/${vista}.png`);
    }
    for (const vista of vistasConPose(id)) {
      const clave = claveAtaque(id, vista);
      if (!escena.textures.exists(clave)) escena.load.image(clave, `assets/sprites/${id}/ataque-${vista}.png`);
    }
    for (const vista of formas[id].marcha.vistas) {
      const clave = claveMarcha(id, vista);
      const archivo = `assets/sprites/${id}/marcha-${vista}`;
      if (!escena.textures.exists(clave)) escena.load.atlas(clave, `${archivo}.png`, `${archivo}.json`);
    }
  }
}

export function usarFiltroPixelArt(escena: Phaser.Scene, ids: readonly IdSprite[] = sprites): void {
  for (const id of ids) {
    const claves = VISTAS_CON_ARCHIVO.map((vista) => `${id}-${vista}`);
    for (const vista of formas[id].marcha.vistas) claves.push(claveMarcha(id, vista));
    for (const vista of vistasConPose(id)) claves.push(claveAtaque(id, vista));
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
  const espejada = vista === 'oeste';
  const pose = ataca ? posesDeAtaque[id]?.[archivo] : undefined;
  if (pose) {
    const centro = pose.centroDelCuerpo / ANCHO_POSE;
    return imagen
      .setTexture(claveAtaque(id, archivo))
      .setOrigin(espejada ? 1 - centro : centro, origenDe(formas[id].quieto))
      .setFlipX(espejada);
  }
  const { quieto, marcha } = formas[id];
  const camina = cuadro !== null && marcha.vistas.includes(archivo);
  if (camina) imagen.setTexture(claveMarcha(id, archivo), `marcha-${archivo}-${cuadro}`);
  else imagen.setTexture(`${id}-${archivo}`);
  return imagen.setOrigin(0.5, origenDe(camina ? marcha : quieto)).setFlipX(espejada);
}

/** Dónde queda la boca del fusil o la punta de la lanza, medida desde los pies. */
export function puntaDelArma(id: IdSprite, vista: Vista): Punto | null {
  const pose = posesDeAtaque[id]?.[archivoDe(vista)];
  if (!pose) return null;
  const x = (pose.punta.x - pose.centroDelCuerpo) * ESCALA_BATALLA;
  return { x: vista === 'oeste' ? -x : x, y: (pose.punta.y - formas[id].quieto.pies - 1) * ESCALA_BATALLA };
}

export function vistaHacia(dx: number, dy: number): Vista | null {
  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return null;
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? 'este' : 'oeste';
  return dy > 0 ? 'sur' : 'norte';
}
