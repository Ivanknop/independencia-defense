import * as Phaser from 'phaser';
import { posesDeAtaque, type IdSprite, type VistaPropia } from '../datos/sprites';
import { textos } from '../datos/textos/es';
import { letra, TAMANO, TINTA } from '../ui/estilo';
import { cargarSprites, crearSprite, orientar, usarFiltroPixelArt } from './sprites';

const VISTAS_MOSTRADAS: readonly VistaPropia[] = ['este', 'sur', 'norte'];
const AMPLIACION = 4.4;
const PRIMERA_LINEA = 320;
const ALTO_FILA = 310;
const LADO = 98;
const MS_POR_CUADRO = 90;

export class EscenaAtaque extends Phaser.Scene {
  private caminan: { imagen: Phaser.GameObjects.Image; sprite: IdSprite; vista: VistaPropia }[] = [];
  private tiempo = 0;

  constructor() {
    super('ataque');
  }

  preload(): void {
    cargarSprites(this);
  }

  create(): void {
    usarFiltroPixelArt(this);
    const columna = this.scale.width / VISTAS_MOSTRADAS.length;
    const conPose = Object.keys(posesDeAtaque) as IdSprite[];
    VISTAS_MOSTRADAS.forEach((vista, i) => {
      const centro = columna * (i + 0.5);
      conPose.forEach((sprite, fila) => {
        const pies = PRIMERA_LINEA + fila * ALTO_FILA;
        this.add.rectangle(centro, pies + 2, columna - 30, 2, 0x963c3c);
        this.caminan.push({ imagen: crearSprite(this, sprite, vista, centro - LADO, pies, AMPLIACION), sprite, vista });
        orientar(crearSprite(this, sprite, vista, centro + LADO, pies, AMPLIACION), sprite, vista, null, true);
      });
      this.add
        .text(centro, 690, textos.muestra.vistas[vista], letra(TAMANO.muestra, TINTA))
        .setOrigin(0.5);
    });
    this.game.canvas.dataset.estado = 'muestra';
  }

  override update(_: number, delta: number): void {
    this.tiempo += delta;
    const cuadro = Math.floor(this.tiempo / MS_POR_CUADRO) % 8;
    for (const { imagen, sprite, vista } of this.caminan) orientar(imagen, sprite, vista, cuadro);
  }
}
