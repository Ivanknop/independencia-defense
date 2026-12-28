import * as Phaser from 'phaser';
import { incursion } from '../datos/batallas/incursion';
import { decorado, imagenesDecorado } from '../datos/batallas/incursion-decorado';

const clave = (nombre: string) => `incursion-${nombre}`;

/** Llamar desde preload(). */
export function cargarDecorado(escena: Phaser.Scene): void {
  escena.load.image(clave('fondo'), incursion.fondo);
  for (const nombre of imagenesDecorado) {
    escena.load.image(clave(nombre), `assets/mapas/incursion/${nombre}.png`);
  }
}

/** Llamar desde create(). El fondo ya trae sombras y empedrado. */
export function dibujarDecorado(escena: Phaser.Scene): void {
  escena.add.image(0, 0, clave('fondo')).setOrigin(0, 0).setDepth(-1);
  for (const pieza of decorado) {
    escena.add
      .image(pieza.x, pieza.base, clave(pieza.imagen))
      .setOrigin(0, 1)
      .setDepth(pieza.profundidad);
  }
}
