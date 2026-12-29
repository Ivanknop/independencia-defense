import type * as Phaser from 'phaser';
import { esUnidad, spritePorUnidad, type IdSprite, type Unidad } from '../datos/sprites';
import type { Punto } from '../sim/tipos';
import { cuadroDeMarcha, Rumbo } from './marcha';
import { crearSprite, orientar } from './sprites';
import { vistaHacia, type Vista } from './vistas';

export interface Movimiento {
  x: number;
  pies: number;
  avance: Punto | null;
  miraQuieto: Punto;
  ahoraMs: number;
  apunta?: boolean;
  ataque?: Punto | null;
}

export class Caminante {
  readonly dibujo: Phaser.GameObjects.Image;
  readonly unidad: Unidad;
  readonly sprite: IdSprite;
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
    this.unidad = unidad;
    this.sprite = spritePorUnidad[unidad];
    this.rumbo = new Rumbo(vista);
    this.dibujo = crearSprite(escena, this.sprite, vista, 0, 0);
  }

  hundir(px: number): void {
    if (px <= 0) {
      if (this.dibujo.isCropped) this.dibujo.setCrop();
      return;
    }
    const { width, height, originY, scaleY } = this.dibujo;
    this.dibujo.setCrop(0, 0, width, height * originY - px / scaleY);
  }

  mover({ x, pies, avance, miraQuieto, ahoraMs, apunta = false, ataque = null }: Movimiento): void {
    if (this.anterior) this.recorrido += Math.hypot(x - this.anterior.x, pies - this.anterior.y);
    this.anterior = { x, y: pies };
    this.dibujo.setPosition(x, pies).setDepth(pies);

    const ataca = apunta || ataque !== null;
    const hacia = ataca ? miraQuieto : (avance ?? miraQuieto);
    const encarada = ataque && vistaHacia(ataque.x, ataque.y);
    const vista = encarada
      ? this.rumbo.encarar(encarada)
      : this.rumbo.girar(vistaHacia(hacia.x, hacia.y, this.rumbo.actual), ahoraMs);
    const cuadro = avance && !ataca ? cuadroDeMarcha(this.recorrido, this.id, this.sprite) : null;
    const clave = `${vista} ${cuadro} ${ataca}`;
    if (clave === this.dibujada) return;
    this.dibujada = clave;
    orientar(this.dibujo, this.sprite, vista, cuadro, ataca);
  }
}
