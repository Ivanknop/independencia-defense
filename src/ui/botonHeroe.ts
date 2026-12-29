import type * as Phaser from 'phaser';
import { claveIcono } from './barraRecursos';
import { COLOR, letra, PAPEL, PESO, PROFUNDIDAD, TAMANO, TINTA } from './estilo';
import { BOTON_HEROE } from './posiciones';

const { x, y, radio } = BOTON_HEROE;
const ARRIBA = -Math.PI / 2;

export class BotonHeroe {
  private readonly fondo: Phaser.GameObjects.Graphics;
  private readonly piezas: (Phaser.GameObjects.Image | Phaser.GameObjects.Text | Phaser.GameObjects.Graphics)[];
  private readonly usos: Phaser.GameObjects.Text;
  private readonly zona: Phaser.GameObjects.Zone;

  constructor(escena: Phaser.Scene, nombre: string, alTocar: () => void) {
    const profundidad = PROFUNDIDAD.barra;
    const borde = { stroke: TINTA, strokeThickness: 6 };
    this.fondo = escena.add.graphics().setDepth(profundidad);
    const icono = escena.add.image(x, y - 4, claveIcono('oleada')).setScale(1.5).setDepth(profundidad);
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

  actualizar(o: { visible: boolean; quedan: number; elegido: boolean; parteDeAliento: number }): void {
    for (const p of this.piezas) p.setVisible(o.visible);
    if (this.zona.input) this.zona.input.enabled = o.visible;
    if (!o.visible) return;
    const alienta = o.parteDeAliento > 0;
    const sirve = o.quedan > 0 || alienta;
    this.usos.setText(`${o.quedan}`);
    this.fondo.clear();
    this.fondo.fillStyle(sirve ? COLOR.papel : COLOR.apagado).fillCircle(x, y, radio);
    this.fondo.lineStyle(o.elegido ? 8 : 4, o.elegido ? COLOR.resaltado : COLOR.tinta).strokeCircle(x, y, radio);
    if (!alienta) return;
    this.fondo.lineStyle(9, COLOR.resaltado);
    this.fondo.beginPath().arc(x, y, radio, ARRIBA, ARRIBA + o.parteDeAliento * Math.PI * 2).strokePath();
  }
}
