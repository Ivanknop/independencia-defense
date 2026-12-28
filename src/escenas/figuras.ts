import type * as Phaser from 'phaser';
import { COLOR } from '../ui/estilo';

/** Alto de una figura: 40 px reales a 844 x 390. */
export const ALTO_FIGURA = 74;

type Lapiz = Phaser.GameObjects.Graphics;

/** Figura provisoria de los cazadores, hasta que tengan su sprite. */
export function dibujarCazador(g: Lapiz): void {
  const { tinta } = COLOR;
  g.fillStyle(tinta).fillRect(-8, -20, 6, 20).fillRect(2, -20, 6, 20);
  g.fillStyle(0x2f6b3a).fillRect(-11, -46, 22, 28);
  g.fillStyle(0xe0b48c).fillRect(-7, -58, 14, 12);
  g.fillStyle(tinta).fillRect(-16, -62, 32, 6).fillTriangle(-10, -62, 10, -62, 0, -74);
  g.fillRect(-16, -40, 32, 5);
}

/** Sombra ovalada centrada en los pies. */
export function dibujarSombra(g: Lapiz, x: number, pies: number, alfa = 1): void {
  g.fillStyle(COLOR.tinta, 0.28 * alfa).fillEllipse(x, pies, 28, 9);
}

export function dibujarVida(g: Lapiz, x: number, pies: number, fraccion: number): void {
  const ancho = 36;
  const y = pies - ALTO_FIGURA - 10;
  g.fillStyle(COLOR.tinta).fillRect(x - ancho / 2 - 1, y - 1, ancho + 2, 7);
  g.fillStyle(COLOR.papel).fillRect(x - ancho / 2, y, ancho * Math.max(0, fraccion), 5);
}
