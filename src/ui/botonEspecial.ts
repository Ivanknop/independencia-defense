import type * as Phaser from 'phaser';
import type { Punto } from '../sim/tipos';
import { COLOR, letra, PAPEL, PESO, PROFUNDIDAD, TAMANO, TINTA } from './estilo';
import { BOTON_ESPECIAL } from './posiciones';

const { x, y, radio } = BOTON_ESPECIAL;
const ARRIBA = -Math.PI / 2;

export interface OpcionesBotonEspecial {
  readonly nombre: string;
  readonly dibujarIcono: (en: Punto) => Phaser.GameObjects.Image;
  readonly alTocar: () => void;
}

export interface EstadoBotonEspecial {
  readonly visible: boolean;
  readonly quedan: number;
  readonly sirve: boolean;
  readonly elegido: boolean;
  /** Cuánto le queda al uso en curso, de 0 a 1. */
  readonly parteEnCurso: number;
}

export class BotonEspecial {
  private readonly fondo: Phaser.GameObjects.Graphics;
  private readonly piezas: (Phaser.GameObjects.Image | Phaser.GameObjects.Text | Phaser.GameObjects.Graphics)[];
  private readonly usos: Phaser.GameObjects.Text;
  private readonly zona: Phaser.GameObjects.Zone;

  constructor(escena: Phaser.Scene, { nombre, dibujarIcono, alTocar }: OpcionesBotonEspecial) {
    const profundidad = PROFUNDIDAD.barra;
    const borde = { stroke: TINTA, strokeThickness: 6 };
    this.fondo = escena.add.graphics().setDepth(profundidad);
    const icono = dibujarIcono({ x, y: y - 4 }).setDepth(profundidad);
    const rotulo = escena.add
      .text(x, y + radio - 12, nombre, { ...letra(TAMANO.minimo, PAPEL, PESO.titulo), ...borde })
      .setOrigin(0.5)
      .setDepth(profundidad);
    this.usos = escena.add
      .text(x + radio - 6, y - radio + 12, '', { ...letra(TAMANO.ayuda, PAPEL, PESO.titulo), ...borde })
      .setOrigin(0.5)
      .setDepth(profundidad);
    this.piezas = [this.fondo, icono, rotulo, this.usos];
    this.zona = escena.add.zone(x, y, radio * 2, radio * 2).setDepth(profundidad).setInteractive({ useHandCursor: true });
    this.zona.on('pointerup', alTocar);
  }

  actualizar({ visible, quedan, sirve, elegido, parteEnCurso }: EstadoBotonEspecial): void {
    for (const p of this.piezas) p.setVisible(visible);
    if (this.zona.input) this.zona.input.enabled = visible;
    if (!visible) return;
    this.usos.setText(`${quedan}`);
    this.fondo.clear();
    this.fondo.fillStyle(sirve ? COLOR.papel : COLOR.apagado).fillCircle(x, y, radio);
    this.fondo.lineStyle(elegido ? 8 : 4, elegido ? COLOR.resaltado : COLOR.tinta).strokeCircle(x, y, radio);
    if (parteEnCurso <= 0) return;
    this.fondo.lineStyle(9, COLOR.resaltado);
    this.fondo.beginPath().arc(x, y, radio, ARRIBA, ARRIBA + parteEnCurso * Math.PI * 2).strokePath();
  }
}
