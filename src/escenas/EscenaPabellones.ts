import * as Phaser from 'phaser';
import { incursion } from '../datos/batallas/incursion';
import type { TipoPabellon } from '../datos/edificios';
import { textos } from '../datos/textos/es';
import { cargarMensaje, Mensaje } from '../ui/mensaje';
import { cargarDecorado, dibujarDecorado } from './decorado';
import { cargarLotes, Lote } from './lotes';

const TIPOS: readonly TipoPabellon[] = ['infanteria', 'cazadores', 'artilleria'];

/** Prueba de arte: se abre con `?muestra=pabellones`. No forma parte del juego. */
export class EscenaPabellones extends Phaser.Scene {
  private lotes: Lote[] = [];

  constructor() {
    super('pabellones');
  }

  preload(): void {
    cargarDecorado(this);
    cargarLotes(this);
    cargarMensaje(this);
  }

  create(): void {
    dibujarDecorado(this);
    this.lotes = incursion.puestos.map((centro, i) => {
      const lote = new Lote(this, centro, 'lote-tropa', () => {});
      // Nueve puestos: los tres tipos, en los tres niveles. El último queda libre
      const tipo = TIPOS[i % TIPOS.length]!;
      if (i < 9) {
        lote.construir(tipo);
        lote.mostrarNivel(tipo, Math.floor(i / TIPOS.length) + 1);
      }
      return lote;
    });
    new Mensaje(this).mostrar(textos.muestra.pabellones);
    this.game.canvas.dataset.estado = 'muestra';
  }

  override update(ahora: number): void {
    for (const lote of this.lotes) lote.actualizar(ahora);
  }
}
