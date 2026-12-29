import type * as Phaser from 'phaser';
import type { Muro } from '../sim/mision';
import type { Punto } from '../sim/tipos';
import { COLOR, PROFUNDIDAD, TACTIL } from '../ui/estilo';

const MEDIO_CAMINO = 40;
const BLOQUES = 5;
const ESTILOS = [
  { relleno: 0x8a5a2b, luz: 0xb07a40, ancho: 22, alto: 20 },
  { relleno: 0xa8734a, luz: 0xcf9d6f, ancho: 26, alto: 28 },
  { relleno: 0x84807a, luz: 0xb5b0a6, ancho: 30, alto: 36 },
] as const;

/** Provisorio: una forma simple con el tamaño final, hasta tener el dibujo de cada nivel. */
export function dibujarMuro(g: Phaser.GameObjects.Graphics, { x, y }: Punto, cruza: Punto, nivel: number, roto: boolean): void {
  const { relleno, luz, ancho, alto } = ESTILOS[nivel - 1]!;
  const bloques = Array.from({ length: BLOQUES }, (_, i) => {
    const lejos = ((i + 0.5) / BLOQUES - 0.5) * 2 * MEDIO_CAMINO;
    return { x: x + cruza.x * lejos, y: y + cruza.y * lejos };
  }).sort((a, b) => a.y - b.y);
  bloques.forEach((b, i) => {
    const altura = roto ? 6 + (i % 2) * 5 : alto + (nivel === ESTILOS.length && i % 2 === 0 ? 8 : 0);
    const corrido = roto ? ((i % 3) - 1) * 9 : 0;
    const izquierda = b.x - ancho / 2 + corrido;
    const techo = b.y + MEDIO_CAMINO / BLOQUES - altura;
    g.fillStyle(relleno).fillRect(izquierda, techo, ancho, altura);
    g.fillStyle(luz).fillRect(izquierda, techo, ancho, Math.min(6, altura));
    g.lineStyle(2, COLOR.tinta).strokeRect(izquierda, techo, ancho, altura);
  });
}

export class PuntoDeMuro {
  private readonly dibujo: Phaser.GameObjects.Graphics;
  private readonly cruza: Punto;
  private mostrado = '';

  constructor(
    escena: Phaser.Scene,
    readonly centro: Punto,
    direccion: Punto,
    alTocar: () => void,
  ) {
    this.cruza = { x: -direccion.y, y: direccion.x };
    this.dibujo = escena.add.graphics();
    escena.add
      .zone(centro.x, centro.y, TACTIL, TACTIL)
      .setDepth(PROFUNDIDAD.puestos)
      .setInteractive({ useHandCursor: true })
      .on('pointerup', alTocar);
    this.actualizar(undefined);
  }

  actualizar(muro: Muro | undefined): void {
    const clave = muro ? `${muro.nivel} ${muro.vida > 0}` : 'libre';
    if (clave === this.mostrado) return;
    this.mostrado = clave;
    this.dibujo.clear();
    if (!muro) {
      this.marcar();
      return;
    }
    const enPie = muro.vida > 0;
    dibujarMuro(this.dibujo.setDepth(enPie ? this.centro.y : PROFUNDIDAD.puestos), this.centro, this.cruza, muro.nivel, !enPie);
  }

  private marcar(): void {
    const { centro, cruza, dibujo } = this;
    dibujo.setDepth(PROFUNDIDAD.puestos);
    for (const lado of [-1, 1]) {
      const en = { x: centro.x + cruza.x * MEDIO_CAMINO * lado * 0.85, y: centro.y + cruza.y * MEDIO_CAMINO * lado * 0.85 };
      dibujo.fillStyle(ESTILOS[0].relleno).fillCircle(en.x, en.y, 7).lineStyle(2, COLOR.tinta).strokeCircle(en.x, en.y, 7);
    }
    dibujo.fillStyle(ESTILOS[0].relleno).fillCircle(centro.x, centro.y, 21);
    dibujo.lineStyle(3, COLOR.tinta).strokeCircle(centro.x, centro.y, 21);
    dibujo.lineStyle(5, COLOR.papel).lineBetween(centro.x - 10, centro.y, centro.x + 10, centro.y);
    dibujo.lineBetween(centro.x, centro.y - 10, centro.x, centro.y + 10);
  }
}
