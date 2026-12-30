import type * as Phaser from 'phaser';
import type { Muro } from '../sim/mision';
import type { Punto } from '../sim/tipos';
import { COLOR, PROFUNDIDAD, TACTIL } from '../ui/estilo';

const MEDIO_CAMINO = 40;
const MARCA = 0x8a5a2b;
const MUROS = ['barricada', 'tapial', 'parapeto'] as const;
const ESCOMBROS = 'escombros';
/** Cuánto baja la imagen desde el centro del camino. */
const BASE = { horizontal: 52, vertical: 20 } as const;
type Camino = keyof typeof BASE;
const claveMuro = (nombre: string, camino: Camino) => `muro-${nombre}-${camino}`;

export function cargarMuros(escena: Phaser.Scene): void {
  for (const nombre of [...MUROS, ESCOMBROS]) {
    for (const camino of ['horizontal', 'vertical'] as const) {
      const clave = claveMuro(nombre, camino);
      if (!escena.textures.exists(clave)) escena.load.image(clave, `assets/sprites/muros/${nombre}-camino-${camino}.png`);
    }
  }
}

export const crearMuro = (escena: Phaser.Scene, nivel: number, x: number, base: number): Phaser.GameObjects.Image =>
  escena.add.image(x, base, claveMuro(MUROS[nivel - 1]!, 'vertical')).setOrigin(0.5, 1);

export class PuntoDeMuro {
  private readonly dibujo: Phaser.GameObjects.Graphics;
  private readonly imagen: Phaser.GameObjects.Image;
  private readonly zona: Phaser.GameObjects.Zone;
  private readonly cruza: Punto;
  private readonly camino: Camino;
  private mostrado = '';

  constructor(
    escena: Phaser.Scene,
    readonly centro: Punto,
    direccion: Punto,
    alTocar: () => void,
  ) {
    this.cruza = { x: -direccion.y, y: direccion.x };
    this.camino = Math.abs(direccion.x) >= Math.abs(direccion.y) ? 'horizontal' : 'vertical';
    this.dibujo = escena.add.graphics();
    this.imagen = crearMuro(escena, 1, centro.x, centro.y + BASE[this.camino]).setVisible(false);
    this.zona = escena.add
      .zone(centro.x, centro.y, TACTIL, TACTIL)
      .setDepth(PROFUNDIDAD.puestos)
      .setInteractive({ useHandCursor: true })
      .on('pointerup', alTocar);
    this.actualizar(undefined, true);
  }

  actualizar(muro: Muro | undefined, obraAbierta: boolean): void {
    const clave = muro ? `${muro.nivel} ${muro.vida > 0}` : `libre ${obraAbierta}`;
    if (clave === this.mostrado) return;
    this.mostrado = clave;
    this.dibujo.clear();
    this.imagen.setVisible(muro !== undefined);
    this.zona.setVisible(muro !== undefined || obraAbierta);
    if (!muro) {
      if (obraAbierta) this.marcar();
      return;
    }
    const enPie = muro.vida > 0;
    this.imagen
      .setTexture(claveMuro(enPie ? MUROS[muro.nivel - 1]! : ESCOMBROS, this.camino))
      .setDepth(enPie ? this.centro.y : PROFUNDIDAD.puestos);
  }

  private marcar(): void {
    const { centro, cruza, dibujo } = this;
    dibujo.setDepth(PROFUNDIDAD.puestos);
    for (const lado of [-1, 1]) {
      const en = { x: centro.x + cruza.x * MEDIO_CAMINO * lado * 0.85, y: centro.y + cruza.y * MEDIO_CAMINO * lado * 0.85 };
      dibujo.fillStyle(MARCA).fillCircle(en.x, en.y, 7).lineStyle(2, COLOR.tinta).strokeCircle(en.x, en.y, 7);
    }
    dibujo.fillStyle(MARCA).fillCircle(centro.x, centro.y, 21);
    dibujo.lineStyle(3, COLOR.tinta).strokeCircle(centro.x, centro.y, 21);
    dibujo.lineStyle(5, COLOR.papel).lineBetween(centro.x - 10, centro.y, centro.x + 10, centro.y);
    dibujo.lineBetween(centro.x, centro.y - 10, centro.x, centro.y + 10);
  }
}
