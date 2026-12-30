import * as Phaser from 'phaser';
import type { Interludio } from '../datos/interludios/interludio';
import { opcionElegida } from '../registro/decisiones';
import { progreso } from '../registro/progreso';
import { cargarBarraRecursos } from '../ui/barraRecursos';
import { cargarBotonesColoniales } from '../ui/botonColonial';
import { crearCartaInterludio, type VistaInterludio } from '../ui/cartaInterludio';
import { alTerminarInterludio } from './abrirEpisodio';
import { cargarEmplazamiento } from './emplazamiento';
import { musicaDe } from './musica';
import { opciones } from './opciones';

export class EscenaInterludio extends Phaser.Scene {
  private interludio!: Interludio;
  private orden = 0;
  private elegida: string | undefined;
  private vista: VistaInterludio | null = null;

  constructor() {
    super('interludio');
  }

  init({ interludio }: { interludio?: Interludio }): void {
    this.interludio = interludio ?? opciones.interludioPedido!;
    this.orden = 0;
    this.vista = null;
    this.elegida = opcionElegida(this.interludio, progreso)?.id;
  }

  preload(): void {
    const { id, fondo, decision } = this.interludio;
    if (!this.textures.exists(id)) this.load.image(id, fondo);
    cargarBotonesColoniales(this);
    if (decision) {
      cargarBarraRecursos(this);
      cargarEmplazamiento(this);
    }
  }

  create(): void {
    musicaDe(this).irA('interludio');
    this.add.image(0, 0, this.interludio.id).setOrigin(0);
    this.mostrarCarta(0);
    this.game.canvas.dataset.estado = 'interludio';
  }

  private mostrarCarta(orden: number): void {
    const { cartas, decision = [] } = this.interludio;
    const esLaUltima = orden === cartas.length - 1;
    this.orden = orden;
    this.vista?.destruir();
    this.vista = crearCartaInterludio(this, {
      carta: cartas[orden]!,
      orden: orden + 1,
      total: cartas.length,
      opciones: esLaUltima ? decision : [],
      elegida: this.elegida,
      alElegir: (id) => {
        this.elegida = id;
        this.publicar();
      },
      alSeguir: () => (esLaUltima ? this.terminar() : this.mostrarCarta(this.orden + 1)),
      alSaltear: () => (decision.length > 0 ? this.mostrarCarta(cartas.length - 1) : this.terminar()),
    });
    this.publicar();
  }

  private publicar(): void {
    const { dataset } = this.game.canvas;
    dataset.carta = String(this.orden + 1);
    dataset.renglones = String(this.vista?.renglones ?? 0);
    dataset.elegida = this.elegida ?? '';
  }

  private terminar(): void {
    const { id } = this.interludio;
    if (this.elegida) progreso.decidir(id, this.elegida);
    progreso.marcarGanado(id);
    alTerminarInterludio(this, this.interludio);
  }
}
