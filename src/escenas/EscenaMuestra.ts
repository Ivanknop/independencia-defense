import * as Phaser from 'phaser';
import { sprites } from '../datos/sprites';
import { textos } from '../datos/textos/es';
import { letra, TAMANO, TINTA } from '../ui/estilo';
import { cargarSprites, crearSprite, ESCALA_BATALLA, usarFiltroPixelArt } from './sprites';
import { VISTAS } from './vistas';

const AMPLIACION_MAXIMA = 5;
const ANCHO_FIGURA = 27;
const PIES_AMPLIADO = 420;
const PIES_BATALLA = 610;
const SEPARACION_BATALLA = 56;

export class EscenaMuestra extends Phaser.Scene {
  constructor() {
    super('muestra');
  }

  preload(): void {
    cargarSprites(this);
  }

  create(): void {
    usarFiltroPixelArt(this);
    const columna = this.scale.width / VISTAS.length;
    const separacion = (columna * 0.92) / sprites.length;
    const ampliacion = Math.min(AMPLIACION_MAXIMA, separacion / ANCHO_FIGURA);
    const estilo = letra(TAMANO.muestra, TINTA);

    VISTAS.forEach((vista, i) => {
      const centro = columna * (i + 0.5);
      sprites.forEach((unidad, j) => {
        const lado = j - (sprites.length - 1) / 2;
        crearSprite(this, unidad, vista, centro + lado * separacion, PIES_AMPLIADO, ampliacion);
        crearSprite(this, unidad, vista, centro + lado * SEPARACION_BATALLA, PIES_BATALLA, ESCALA_BATALLA);
      });
      this.add.text(centro, PIES_AMPLIADO + 40, textos.muestra.vistas[vista], estilo).setOrigin(0.5);
    });

    this.add.text(this.scale.width / 2, PIES_BATALLA + 50, textos.muestra.tamanoBatalla, estilo).setOrigin(0.5);
    this.game.canvas.dataset.estado = 'muestra';
  }
}
