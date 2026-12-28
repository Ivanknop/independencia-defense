import * as Phaser from 'phaser';
import { marchas, spritePorUnidad, type Unidad, type VistaPropia } from '../datos/sprites';
import { textos } from '../datos/textos/es';
import type { Punto } from '../sim/tipos';
import { letra, PAPEL, TAMANO, TINTA } from '../ui/estilo';
import { Caminante } from './caminante';
import { cargarDecorado, dibujarDecorado } from './decorado';
import { dibujarSombra } from './figuras';
import { cargarSprites, crearSprite, orientar, prepararSprites, type Vista } from './sprites';

/** Por dónde camina cada vista: calles del mapa, de ida. */
const CALLES: Record<VistaPropia, { desde: Punto; hacia: Punto; largo: number }> = {
  este: { desde: { x: 590, y: 384 }, hacia: { x: 1, y: 0 }, largo: 300 },
  sur: { desde: { x: 900, y: 190 }, hacia: { x: 0, y: 1 }, largo: 380 },
  norte: { desde: { x: 560, y: 590 }, hacia: { x: 0, y: -1 }, largo: 380 },
};
const VELOCIDAD = 45;
const AMPLIACION = 3.4;
const MS_POR_CUADRO = 90;

/** Prueba de arte: se abre con `?muestra=marcha`. Las unidades animadas caminan juntas. No forma parte del juego. */
export class EscenaMarcha extends Phaser.Scene {
  private figuras: { caminante: Caminante; vista: VistaPropia; lado: number }[] = [];
  private grandes: { imagen: Phaser.GameObjects.Image; unidad: Unidad; vista: Vista }[] = [];
  private sombras!: Phaser.GameObjects.Graphics;
  private tiempo = 0;

  constructor() {
    super('marcha');
  }

  preload(): void {
    cargarDecorado(this);
    cargarSprites(this);
  }

  create(): void {
    prepararSprites(this);
    dibujarDecorado(this);
    this.sombras = this.add.graphics().setDepth(0.5);
    this.add.rectangle(330, 384, 420, 330, 0xc9b080).setStrokeStyle(4, 0x2b2118).setDepth(1000);
    const animadas = (Object.keys(spritePorUnidad) as Unidad[]).filter((u) => {
      const sprite = spritePorUnidad[u];
      return sprite !== null && (marchas[sprite]?.length ?? 0) > 0;
    });
    animadas.forEach((unidad, i) => {
      const sprite = spritePorUnidad[unidad]!;
      for (const vista of marchas[sprite] ?? []) {
        this.figuras.push({ caminante: new Caminante(this, unidad, vista), vista, lado: i });
      }
      const x = 330 + (i - (animadas.length - 1) / 2) * 190;
      const imagen = crearSprite(this, sprite, 'este', x, 500, AMPLIACION).setDepth(1001);
      this.grandes.push({ imagen, unidad, vista: 'este' });
    });
    // Línea de apoyo: los pies de todas tienen que tocarla
    this.add.rectangle(330, 501, 380, 2, 0x963c3c).setDepth(1000);
    this.add
      .text(640, 683, textos.muestra.marcha, { ...letra(TAMANO.ayuda, PAPEL), stroke: TINTA, strokeThickness: 6 })
      .setOrigin(0.5)
      .setDepth(1000);
    this.game.canvas.dataset.estado = 'muestra';
  }

  override update(ahora: number, delta: number): void {
    this.tiempo += delta;
    this.sombras.clear();
    for (const { caminante, vista, lado } of this.figuras) {
      const { desde, hacia, largo } = CALLES[vista];
      const d = ((this.tiempo / 1000) * VELOCIDAD) % largo;
      // Uno al lado del otro: a lo largo en las calles horizontales, a lo ancho en las verticales
      const x = desde.x + hacia.x * d + lado * 44;
      const pies = desde.y + hacia.y * d;
      caminante.mover({ x, pies, avance: hacia, mira: hacia, ahora });
      dibujarSombra(this.sombras, x, pies);
    }
    const cuadro = Math.floor(this.tiempo / MS_POR_CUADRO) % 8;
    for (const { imagen, unidad, vista } of this.grandes) orientar(imagen, spritePorUnidad[unidad]!, vista, cuadro);
  }
}
