import type * as Phaser from 'phaser';
import { COLOR } from './estilo';

interface Marco {
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
  readonly esquina: number;
  readonly filete: number;
}

/** Papel con las esquinas mordidas hacia adentro, como las imágenes de los botones coloniales. */
export function crearMarcoColonial(escena: Phaser.Scene, m: Marco): Phaser.GameObjects.Graphics {
  const g = escena.add.graphics({ x: m.x, y: m.y });
  trazar(g, m.ancho / 2, m.alto / 2, m.esquina);
  g.fillStyle(COLOR.papel).fillPath().lineStyle(4, COLOR.tinta).strokePath();
  trazar(g, m.ancho / 2 - m.filete, m.alto / 2 - m.filete, m.esquina);
  g.lineStyle(1.5, COLOR.filete).strokePath();
  return g;
}

function trazar(g: Phaser.GameObjects.Graphics, der: number, abajo: number, r: number): void {
  g.beginPath();
  g.arc(der, -abajo, r, Math.PI, Math.PI / 2, true);
  g.arc(der, abajo, r, -Math.PI / 2, -Math.PI, true);
  g.arc(-der, abajo, r, 0, -Math.PI / 2, true);
  g.arc(-der, -abajo, r, Math.PI / 2, 0, true);
  g.closePath();
}
