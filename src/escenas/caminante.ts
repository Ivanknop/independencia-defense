import * as Phaser from 'phaser';
import { esUnidad, spritePorUnidad, type IdSprite } from '../datos/sprites';
import type { Punto } from '../sim/tipos';
import { dibujarCazador } from './figuras';
import { cuadroDeMarcha, Rumbo } from './marcha';
import { crearSprite, orientar, vistaHacia, type Vista } from './sprites';

export interface Movimiento {
  x: number;
  pies: number;
  avance: Punto | null;
  miraQuieto: Punto;
  ahoraMs: number;
}

export class Caminante {
  readonly dibujo: Phaser.GameObjects.Image | Phaser.GameObjects.Graphics;
  private readonly sprite: IdSprite | null;
  private readonly rumbo: Rumbo;
  private anterior: Punto | null = null;
  private recorrido = 0;
  private dibujada = '';

  constructor(
    escena: Phaser.Scene,
    unidad: string,
    vista: Vista,
    private readonly id = 0,
  ) {
    if (!esUnidad(unidad)) throw new Error(`Falta ${unidad} en src/datos/sprites.ts.`);
    this.sprite = spritePorUnidad[unidad];
    this.rumbo = new Rumbo(vista);
    if (this.sprite) this.dibujo = crearSprite(escena, this.sprite, vista, 0, 0);
    else {
      this.dibujo = escena.add.graphics();
      dibujarCazador(this.dibujo);
    }
  }

  hundir(px: number): void {
    if (!(this.dibujo instanceof Phaser.GameObjects.Image)) return;
    if (px <= 0) {
      if (this.dibujo.isCropped) this.dibujo.setCrop();
      return;
    }
    const { width, height, originY, scaleY } = this.dibujo;
    this.dibujo.setCrop(0, 0, width, height * originY - px / scaleY);
  }

  mover({ x, pies, avance, miraQuieto, ahoraMs }: Movimiento): void {
    if (this.anterior) this.recorrido += Math.hypot(x - this.anterior.x, pies - this.anterior.y);
    this.anterior = { x, y: pies };
    this.dibujo.setPosition(x, pies).setDepth(pies);

    const hacia = avance ?? miraQuieto;
    const vista = this.rumbo.girar(vistaHacia(hacia.x, hacia.y), ahoraMs);
    if (!this.sprite || !(this.dibujo instanceof Phaser.GameObjects.Image)) return;
    const cuadro = avance ? cuadroDeMarcha(this.recorrido, this.id, this.sprite) : null;
    const clave = `${vista} ${cuadro}`;
    if (clave === this.dibujada) return;
    this.dibujada = clave;
    orientar(this.dibujo, this.sprite, vista, cuadro);
  }
}
