import type * as Phaser from 'phaser';
import { letra, PAPEL, PROFUNDIDAD, TAMANO } from './estilo';

/** Lugar libre entre los rombos de la imagen. */
const ANCHO_TEXTO = 390;

export function cargarMensaje(escena: Phaser.Scene): void {
  if (!escena.textures.exists('mensaje')) escena.load.image('mensaje', 'assets/ui/mensaje.png');
}

/** Cartel de abajo. Sin texto, no se ve. */
export class Mensaje {
  private readonly fondo: Phaser.GameObjects.Image;
  private readonly etiqueta: Phaser.GameObjects.Text;
  private actual = '';

  constructor(escena: Phaser.Scene) {
    const profundidad = PROFUNDIDAD.menu + 1;
    this.fondo = escena.add.image(401, 652, 'mensaje').setOrigin(0).setDepth(profundidad).setVisible(false);
    this.etiqueta = escena.add
      .text(640, 683, '', letra(TAMANO.ayuda, PAPEL))
      .setOrigin(0.5)
      .setDepth(profundidad)
      .setVisible(false);
  }

  mostrar(texto: string): void {
    if (texto === this.actual) return;
    this.actual = texto;
    this.fondo.setVisible(texto !== '');
    let tamano: number = TAMANO.ayuda;
    this.etiqueta.setVisible(texto !== '').setText(texto).setFontSize(tamano);
    while (this.etiqueta.width > ANCHO_TEXTO && tamano > TAMANO.minimo) this.etiqueta.setFontSize(--tamano);
  }
}
