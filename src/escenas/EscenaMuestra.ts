import * as Phaser from 'phaser';
import { sprites } from '../datos/sprites';
import { textos } from '../datos/textos/es';
import { letra, TAMANO, TINTA } from '../ui/estilo';
import { cargarSprites, crearSprite, ESCALA_BATALLA, prepararSprites, VISTAS } from './sprites';

const AMPLIACION = 5;
const PIES_AMPLIADO = 420;
const PIES_BATALLA = 610;
const SEPARACION_AMPLIADO = 72;
const SEPARACION_BATALLA = 28;

/** Prueba de arte: se abre con `?muestra=tropas`. No forma parte del juego. */
export class EscenaMuestra extends Phaser.Scene {
  constructor() {
    super('muestra');
  }

  preload(): void {
    cargarSprites(this);
  }

  create(): void {
    prepararSprites(this);
    const columna = this.scale.width / VISTAS.length;
    const estilo = letra(TAMANO.muestra, TINTA);

    VISTAS.forEach((vista, i) => {
      const centro = columna * (i + 0.5);
      sprites.forEach((unidad, j) => {
        const lado = j === 0 ? -1 : 1;
        crearSprite(this, unidad, vista, centro + lado * SEPARACION_AMPLIADO, PIES_AMPLIADO, AMPLIACION);
        crearSprite(this, unidad, vista, centro + lado * SEPARACION_BATALLA, PIES_BATALLA, ESCALA_BATALLA);
      });
      this.add.text(centro, PIES_AMPLIADO + 40, textos.muestra.vistas[vista], estilo).setOrigin(0.5);
    });

    this.add.text(this.scale.width / 2, PIES_BATALLA + 50, textos.muestra.tamanoBatalla, estilo).setOrigin(0.5);
    this.game.canvas.dataset.estado = 'muestra';
  }
}
