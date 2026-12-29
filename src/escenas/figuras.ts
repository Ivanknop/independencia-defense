import type * as Phaser from 'phaser';
import { COLOR } from '../ui/estilo';

export const ALTO_FIGURA = 74;

type Lapiz = Phaser.GameObjects.Graphics;

export function dibujarSombra(g: Lapiz, x: number, pies: number, alfa = 1): void {
  g.fillStyle(COLOR.tinta, 0.28 * alfa).fillEllipse(x, pies, 28, 9);
}

export function dibujarOnda(g: Lapiz, x: number, y: number, segundos: number, alfa: number): void {
  for (const desfase of [0, 0.5]) {
    const parte = (segundos * 0.7 + desfase) % 1;
    g.lineStyle(2, COLOR.espuma, 0.7 * (1 - parte) * alfa);
    g.strokeEllipse(x, y, 24 + parte * 26, 7 + parte * 8);
  }
}

export function dibujarVida(g: Lapiz, x: number, pies: number, fraccion: number, enemigo: boolean): void {
  const ancho = 36;
  const y = pies - ALTO_FIGURA - 10;
  g.fillStyle(COLOR.tinta).fillRect(x - ancho / 2 - 1, y - 1, ancho + 2, 7);
  g.fillStyle(enemigo ? COLOR.vidaEnemiga : COLOR.vidaPropia);
  g.fillRect(x - ancho / 2, y, ancho * Math.max(0, fraccion), 5);
  if (!enemigo) return;
  const izq = x - ancho / 2 - 4;
  g.fillStyle(COLOR.tinta).fillTriangle(izq - 8, y - 5, izq + 8, y - 5, izq, y + 11);
  g.fillStyle(COLOR.vidaEnemiga).fillTriangle(izq - 5, y - 3, izq + 5, y - 3, izq, y + 7);
}
