import * as Phaser from 'phaser';
import { incursion } from '../datos/batallas/incursion';
import { formas, spritePorUnidad, todosLosSprites, type Unidad, type VistaPropia } from '../datos/sprites';
import { textos } from '../datos/textos/es';
import type { Punto } from '../sim/tipos';
import { letra, PAPEL, TAMANO, TINTA } from '../ui/estilo';
import { Caminante } from './caminante';
import { cargarDecorado, dibujarDecorado } from './decorado';
import { dibujarSombra } from './figuras';
import { cargarSprites, crearSprite, orientar, usarFiltroPixelArt } from './sprites';
import type { Vista } from './vistas';

const CALLES: Record<VistaPropia, { desde: Punto; hacia: Punto; largo: number }> = {
  este: { desde: { x: 590, y: 384 }, hacia: { x: 1, y: 0 }, largo: 300 },
  sur: { desde: { x: 900, y: 190 }, hacia: { x: 0, y: 1 }, largo: 380 },
  norte: { desde: { x: 560, y: 590 }, hacia: { x: 0, y: -1 }, largo: 380 },
};
const VELOCIDAD = 45;
const VELOCIDAD_A_CABALLO = 130;
const AMPLIACION = 3.4;
const FILAS = { aPie: 380, aCaballo: 636 } as const;
const aCaballo = (unidad: Unidad) => formas[spritePorUnidad[unidad]].quieto.lado > formas.patricio.quieto.lado;
const MS_POR_CUADRO = 90;

export class EscenaMarcha extends Phaser.Scene {
  private figuras: { caminante: Caminante; vista: VistaPropia; lado: number }[] = [];
  private grandes: { imagen: Phaser.GameObjects.Image; unidad: Unidad; vista: Vista }[] = [];
  private sombras!: Phaser.GameObjects.Graphics;
  private tiempo = 0;

  constructor() {
    super('marcha');
  }

  preload(): void {
    cargarDecorado(this, incursion);
    cargarSprites(this, todosLosSprites);
  }

  create(): void {
    usarFiltroPixelArt(this, todosLosSprites);
    dibujarDecorado(this, incursion);
    this.sombras = this.add.graphics().setDepth(0.5);
    this.add.rectangle(330, 392, 420, 524, 0xc9b080).setStrokeStyle(4, 0x2b2118).setDepth(1000);
    const animadas = (Object.keys(spritePorUnidad) as Unidad[]).filter((u, i, unidades) => {
      const sprite = spritePorUnidad[u];
      const repetido = unidades.findIndex((otra) => spritePorUnidad[otra] === sprite) < i;
      return sprite !== null && !repetido && formas[sprite].marcha.vistas.length > 0;
    });
    animadas.forEach((unidad, i) => {
      const sprite = spritePorUnidad[unidad]!;
      for (const vista of formas[sprite].marcha.vistas) {
        this.figuras.push({ caminante: new Caminante(this, unidad, vista), vista, lado: i });
      }
      const fila = animadas.filter((u) => aCaballo(u) === aCaballo(unidad));
      const x = 330 + (fila.indexOf(unidad) - (fila.length - 1) / 2) * Math.min(190, 390 / fila.length);
      const pies = aCaballo(unidad) ? FILAS.aCaballo : FILAS.aPie;
      const imagen = crearSprite(this, sprite, 'este', x, pies, AMPLIACION).setDepth(1001);
      this.grandes.push({ imagen, unidad, vista: 'este' });
    });
    for (const pies of Object.values(FILAS)) this.add.rectangle(330, pies + 1, 380, 2, 0x963c3c).setDepth(1000);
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
      const d = ((this.tiempo / 1000) * (aCaballo(caminante.unidad) ? VELOCIDAD_A_CABALLO : VELOCIDAD)) % largo;
      const x = desde.x + hacia.x * d + lado * 44 + (aCaballo(caminante.unidad) ? 24 : 0);
      const pies = desde.y + hacia.y * d;
      caminante.mover({ x, pies, avance: hacia, miraQuieto: hacia, ahoraMs: ahora });
      dibujarSombra(this.sombras, x, pies);
    }
    const cuadro = Math.floor(this.tiempo / MS_POR_CUADRO);
    for (const { imagen, unidad, vista } of this.grandes) {
      const sprite = spritePorUnidad[unidad];
      orientar(imagen, sprite, vista, cuadro % formas[sprite].marcha.cuadros);
    }
  }
}
