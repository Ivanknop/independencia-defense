import type * as Phaser from 'phaser';
import { BANDERIN } from '../datos/edificios';

const CLAVE = 'banderin';
/** El asta ocupa las primeras columnas y no se mueve; el paño se corta en tiras. */
const ASTA = 5;
const TIRA = 5;
/** Cuánto sube y baja la punta del paño. */
const VAIVEN = 1.6;
const PERIODO = 260;

export function cargarBanderin(escena: Phaser.Scene): void {
  if (!escena.textures.exists(CLAVE)) escena.load.image(CLAVE, BANDERIN.imagen);
}

/** Banderín que flamea apenas: cada tira sube y baja un poco después que la anterior. */
export class Banderin {
  private readonly tiras: Phaser.GameObjects.Image[] = [];

  constructor(
    escena: Phaser.Scene,
    x: number,
    private readonly y: number,
    profundidad: number,
    private readonly fase: number,
  ) {
    const textura = escena.textures.get(CLAVE);
    const { width, height } = textura.getSourceImage();
    for (let desde = 0, i = 0; desde < width; i++) {
      const ancho = Math.min(i === 0 ? ASTA : TIRA, width - desde);
      if (!textura.has(`tira${i}`)) textura.add(`tira${i}`, 0, desde, 0, ancho, height);
      this.tiras.push(escena.add.image(x + desde, y, CLAVE, `tira${i}`).setOrigin(0).setDepth(profundidad));
      desde += ancho;
    }
  }

  flamear(ahora: number): void {
    const ultima = this.tiras.length - 1;
    this.tiras.forEach((tira, i) => {
      tira.y = this.y + Math.sin(ahora / PERIODO - i * 0.9 + this.fase * 1.7) * VAIVEN * (i / ultima);
    });
  }

  destruir(): void {
    for (const tira of this.tiras) tira.destroy();
  }
}
