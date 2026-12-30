import type * as Phaser from 'phaser';
import { COLOR, PROFUNDIDAD, TACTIL } from './estilo';
import { BOTON_ZOOM } from './posiciones';
import { escucharPulsacion } from './pulsacion';

const LUPA = { radio: 14, mango: 14, signo: 7 } as const;

export class BotonZoom {
  private readonly dibujo: Phaser.GameObjects.Graphics;
  private readonly zona: Phaser.GameObjects.Zone;
  private acerca: boolean | null = null;
  private presionado = false;

  constructor(escena: Phaser.Scene, alTocar: () => void) {
    const { x, y } = BOTON_ZOOM;
    this.dibujo = escena.add.graphics({ x, y }).setDepth(PROFUNDIDAD.barra);
    this.zona = escena.add.zone(x, y, TACTIL, TACTIL).setDepth(PROFUNDIDAD.barra).setInteractive({ useHandCursor: true });
    const mostrar = (presionado: boolean) => {
      this.presionado = presionado;
      this.dibujar();
    };
    escucharPulsacion(this.zona, mostrar, alTocar);
  }

  actualizar(visible: boolean, acerca: boolean): void {
    this.dibujo.setVisible(visible);
    this.zona.setVisible(visible);
    if (acerca === this.acerca) return;
    this.acerca = acerca;
    this.dibujar();
  }

  private dibujar(): void {
    const { radio, mango, signo } = LUPA;
    const g = this.dibujo.clear();
    g.fillStyle(this.presionado ? COLOR.camino : COLOR.papel).fillCircle(0, 0, TACTIL / 2 - 6);
    g.lineStyle(4, COLOR.tinta).strokeCircle(0, 0, TACTIL / 2 - 6);
    g.lineStyle(5, COLOR.tinta).strokeCircle(-5, -5, radio);
    g.lineStyle(8, COLOR.tinta).lineBetween(6, 6, 6 + mango, 6 + mango);
    g.lineStyle(4, COLOR.tinta).lineBetween(-5 - signo, -5, -5 + signo, -5);
    if (this.acerca) g.lineBetween(-5, -5 - signo, -5, -5 + signo);
  }
}
