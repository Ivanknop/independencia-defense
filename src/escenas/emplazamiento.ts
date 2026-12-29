import * as Phaser from 'phaser';
import { EMPLAZAMIENTO } from '../datos/edificios';
import type { Punto } from '../sim/tipos';
import { ESCALA_BATALLA } from './sprites';

const POSES = ['canon', 'canon-disparo', 'artillero', 'artillero-mecha'] as const;
type Pose = (typeof POSES)[number];
type Lado = -1 | 1;

export const claveArtilleria = (pose: Pose) => `artilleria-${pose}`;

export function cargarEmplazamiento(escena: Phaser.Scene): void {
  for (const pose of POSES) {
    const clave = claveArtilleria(pose);
    if (!escena.textures.exists(clave)) escena.load.image(clave, `assets/sprites/artilleria/${pose}.png`);
  }
}

export class Emplazamiento {
  readonly canon: Phaser.GameObjects.Image;
  private readonly artilleros: Phaser.GameObjects.Image[];
  private lado: Lado = -1;
  private msDeDisparo = 0;

  constructor(
    escena: Phaser.Scene,
    private readonly en: Punto,
  ) {
    for (const pose of POSES) escena.textures.get(claveArtilleria(pose)).setFilter(Phaser.Textures.FilterMode.NEAREST);
    const { lado, pies, artilleros } = EMPLAZAMIENTO;
    const poner = (pose: Pose, base: number) =>
      escena.add
        .image(en.x, base, claveArtilleria(pose))
        .setOrigin(0.5, (pies + 1) / lado.alto)
        .setScale(ESCALA_BATALLA)
        .setDepth(base);
    this.canon = poner('canon', en.y);
    this.artilleros = artilleros.map(({ pose, y }) => poner(pose, en.y + y).setVisible(false));
    this.encarar(this.lado);
  }

  /** Devuelve dónde queda la boca. */
  disparar(hacia: Punto): Punto {
    this.encarar(hacia.x < this.en.x ? -1 : 1);
    this.canon.setTexture(claveArtilleria('canon-disparo'));
    this.msDeDisparo = EMPLAZAMIENTO.msDisparo;
    const { boca } = EMPLAZAMIENTO;
    return { x: this.en.x + boca.x * this.lado, y: this.en.y + boca.y };
  }

  actualizar(delta: number, atendido: boolean): void {
    for (const a of this.artilleros) a.setVisible(atendido);
    if (this.msDeDisparo <= 0) return;
    this.msDeDisparo -= delta;
    if (this.msDeDisparo > 0 || this.canon.texture.key !== claveArtilleria('canon-disparo')) return;
    this.canon.setTexture(claveArtilleria('canon'));
  }

  destruir(): void {
    for (const a of this.artilleros) a.destroy();
  }

  private encarar(lado: Lado): void {
    this.lado = lado;
    this.canon.setFlipX(lado < 0);
    this.artilleros.forEach((a, i) => a.setFlipX(lado < 0).setX(this.en.x + EMPLAZAMIENTO.artilleros[i]!.x * lado));
  }
}
