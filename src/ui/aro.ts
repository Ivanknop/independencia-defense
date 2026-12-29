import type * as Phaser from 'phaser';
import type { Forma } from '../datos/batallas/nivel';
import type { Punto } from '../sim/tipos';
import { COLOR } from './estilo';
import { centroDe, contorno, trazos } from './zonas';

const TRAZO = { largo: 16, hueco: 9, grosor: 5, borde: 10 } as const;
const LATIDO = { crece: 0.025, porSegundo: 0.9 } as const;

export function dibujarTrazos(g: Phaser.GameObjects.Graphics, linea: readonly Punto[], hasta?: number): void {
  const capas = [
    { grosor: TRAZO.borde, color: COLOR.aroFondo, cortes: trazos(linea, Infinity, 0, hasta) },
    { grosor: TRAZO.grosor, color: COLOR.aro, cortes: trazos(linea, TRAZO.largo, TRAZO.hueco, hasta) },
  ];
  for (const { grosor, color, cortes } of capas) {
    g.lineStyle(grosor, color);
    for (const corte of cortes) g.strokePoints(corte as Phaser.Math.Vector2[]);
  }
}

export class Aro {
  private readonly dibujo: Phaser.GameObjects.Graphics;

  constructor(escena: Phaser.Scene, forma: Forma, profundidad: number) {
    const { x, y } = centroDe(forma);
    this.dibujo = escena.add.graphics({ x, y }).setDepth(profundidad);
    dibujarTrazos(
      this.dibujo,
      contorno(forma, TRAZO.borde / 2).map((p) => ({ x: p.x - x, y: p.y - y })),
    );
  }

  latir(segundos: number, alfa = 1): void {
    const onda = (1 - Math.cos(segundos * LATIDO.porSegundo * Math.PI * 2)) / 2;
    this.dibujo.setScale(1 + LATIDO.crece * onda).setAlpha(alfa);
  }

  destruir(): void {
    this.dibujo.destroy();
  }
}
