import type * as Phaser from 'phaser';
import { letra, PAPEL, PROFUNDIDAD, TAMANO } from './estilo';

const CENTRO = { x: 640, y: 683 } as const;
const TECHO = 652;
const MARGEN_TEXTO = 44;
const MARGEN_ESTIRADO = 56;

export function cargarMensaje(escena: Phaser.Scene): void {
  if (!escena.textures.exists('mensaje')) escena.load.image('mensaje', 'assets/ui/mensaje.png');
}

export class Mensaje {
  private readonly mitades: readonly [Phaser.GameObjects.Image, Phaser.GameObjects.Image];
  private readonly etiqueta: Phaser.GameObjects.Text;
  private actual = '';

  constructor(escena: Phaser.Scene) {
    const profundidad = PROFUNDIDAD.menu + 1;
    const mitad = () => escena.add.image(0, TECHO, 'mensaje').setOrigin(0).setDepth(profundidad).setVisible(false);
    this.mitades = [mitad(), mitad()];
    this.etiqueta = escena.add
      .text(CENTRO.x, CENTRO.y, '', letra(TAMANO.ayuda, PAPEL))
      .setOrigin(0.5)
      .setDepth(profundidad)
      .setVisible(false);
  }

  mostrar(texto: string): void {
    if (texto === this.actual) return;
    this.actual = texto;
    let tamano: number = TAMANO.ayuda;
    this.etiqueta.setVisible(texto !== '').setText(texto).setFontSize(tamano);
    const comun = this.mitades[0].width;
    const sobra = () => this.etiqueta.width > comun - MARGEN_TEXTO * 2;
    while (sobra() && tamano > TAMANO.minimo) this.etiqueta.setFontSize(--tamano);
    this.estirar(sobra() ? this.etiqueta.width + MARGEN_ESTIRADO * 2 : comun, texto !== '');
  }

  private estirar(ancho: number, visible: boolean): void {
    const [izquierda, derecha] = this.mitades;
    const { width, height } = izquierda;
    const mitad = Math.ceil(ancho / 2);
    izquierda.setX(CENTRO.x - mitad).setCrop(0, 0, mitad, height);
    derecha.setX(CENTRO.x + mitad - width).setCrop(width - mitad, 0, mitad, height);
    for (const m of this.mitades) m.setVisible(visible);
  }
}
