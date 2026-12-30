import * as Phaser from 'phaser';
import type { Nivel } from '../datos/batallas/nivel';
import { TAMANO_COMUN, tamanoDe, type Tamano } from '../datos/mapas/mapa';
import { COLOR, PROFUNDIDAD } from '../ui/estilo';
import { preferencias } from './preferencias';

export type PiezaMecida = { readonly imagen: Phaser.GameObjects.Image; readonly base: number };

const VAIVEN = { px: 2, grados: 1, segundos: 3.2, segundosExtraPorBote: 0.7 } as const;
const LLUVIA = {
  gotasPorPantalla: 90,
  largo: [14, 26],
  pxPorSegundo: [520, 720],
  inclinacion: 0.22,
  opacidad: 0.32,
} as const;

interface Gota {
  readonly x: number;
  readonly y: number;
  readonly largo: number;
  readonly pxPorSegundo: number;
}

export class Ambiente {
  segundos = 0;
  private readonly mapa: Tamano;
  private readonly lluvia: Phaser.GameObjects.Graphics | null = null;
  private readonly gotas: readonly Gota[] = [];

  constructor(
    escena: Phaser.Scene,
    nivel: Nivel,
    private readonly mecidas: readonly PiezaMecida[],
  ) {
    this.mapa = tamanoDe(nivel);
    if (!nivel.lluvia || !preferencias.lluvia) return;
    const { ancho: width, alto: height } = this.mapa;
    const gotas = Math.round((LLUVIA.gotasPorPantalla * width * height) / (TAMANO_COMUN.ancho * TAMANO_COMUN.alto));
    const entre = Phaser.Math.FloatBetween;
    this.gotas = Array.from({ length: gotas }, () => ({
      x: entre(0, width),
      y: entre(0, height),
      largo: entre(...LLUVIA.largo),
      pxPorSegundo: entre(...LLUVIA.pxPorSegundo),
    }));
    this.lluvia = escena.add.graphics().setDepth(PROFUNDIDAD.lluvia);
  }

  avanzar(delta: number): void {
    this.segundos += delta / 1000;
    this.mecidas.forEach(({ imagen, base }, i) => {
      const fase = (this.segundos / (VAIVEN.segundos + i * VAIVEN.segundosExtraPorBote)) * Math.PI * 2 + i * 2;
      imagen.setY(base + Math.sin(fase) * VAIVEN.px).setAngle(Math.cos(fase) * VAIVEN.grados);
    });
    this.dibujarLluvia();
  }

  private dibujarLluvia(): void {
    if (!this.lluvia) return;
    const { ancho: width, alto: height } = this.mapa;
    this.lluvia.clear().lineStyle(1.5, COLOR.lluvia, LLUVIA.opacidad);
    for (const { x, y, largo, pxPorSegundo } of this.gotas) {
      const caida = this.segundos * pxPorSegundo;
      const cabeza = Phaser.Math.Wrap(y + caida, -largo, height);
      const izquierda = Phaser.Math.Wrap(x - caida * LLUVIA.inclinacion, 0, width);
      this.lluvia.lineBetween(izquierda, cabeza, izquierda - largo * LLUVIA.inclinacion, cabeza + largo);
    }
  }
}
