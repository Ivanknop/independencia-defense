import * as Phaser from 'phaser';
import { claveIcono } from '../ui/barraRecursos';
import type { IdHeroe, Punto } from '../sim/tipos';
import { COLOR } from '../ui/estilo';
import { dibujarSombra } from './figuras';
import { ESCALA_BATALLA } from './sprites';

const ESTATURA = 0.76;
const TAMBOR = { x: 5, alto: 17, escala: 0.62 } as const;
const REDOBLE = { golpesPorSegundo: 4, salto: 3, ondas: 3, segundosDeOnda: 1.2, radio: 90 } as const;

const clave = (heroe: IdHeroe) => `heroe-${heroe}`;
const ORIGEN_EN_LOS_PIES = 62 / 64;

export function cargarHeroe(escena: Phaser.Scene, heroe: IdHeroe): void {
  if (!escena.textures.exists(clave(heroe))) escena.load.image(clave(heroe), `assets/sprites/${heroe}/sur.png`);
}

/** El héroe del nivel, parado fuera del camino: nadie lo alcanza. */
export class FiguraDelHeroe {
  private readonly cuerpo: Phaser.GameObjects.Image;
  private readonly tambor: Phaser.GameObjects.Image;

  constructor(
    escena: Phaser.Scene,
    heroe: IdHeroe,
    private readonly en: Punto,
  ) {
    escena.textures.get(clave(heroe)).setFilter(Phaser.Textures.FilterMode.NEAREST);
    this.cuerpo = escena.add
      .image(en.x, en.y, clave(heroe))
      .setOrigin(0.5, ORIGEN_EN_LOS_PIES)
      .setScale(ESCALA_BATALLA * ESTATURA)
      .setDepth(en.y);
    this.tambor = escena.add
      .image(en.x + TAMBOR.x, en.y - TAMBOR.alto, claveIcono('oleada'))
      .setScale(TAMBOR.escala)
      .setDepth(en.y + 0.1);
  }

  actualizar(segundos: number, alienta: boolean, suelo: Phaser.GameObjects.Graphics): void {
    const { x, y } = this.en;
    const salto = alienta ? Math.abs(Math.sin(segundos * REDOBLE.golpesPorSegundo * Math.PI)) * REDOBLE.salto : 0;
    this.cuerpo.setY(y - salto);
    this.tambor.setY(y - TAMBOR.alto - salto);
    dibujarSombra(suelo, x, y);
    if (!alienta) return;
    for (let i = 0; i < REDOBLE.ondas; i++) {
      const parte = (segundos / REDOBLE.segundosDeOnda + i / REDOBLE.ondas) % 1;
      suelo.lineStyle(4, COLOR.resaltado, 1 - parte).strokeEllipse(x, y, REDOBLE.radio * 2 * parte, REDOBLE.radio * parte);
    }
  }
}

export function dibujarAliento(g: Phaser.GameObjects.Graphics, x: number, pies: number, segundos: number): void {
  const pulso = 0.75 + 0.25 * Math.sin(segundos * 8);
  g.fillStyle(COLOR.resaltado, 0.45 * pulso).fillEllipse(x, pies, 46, 18);
  g.lineStyle(3, COLOR.resaltado, pulso).strokeEllipse(x, pies, 46, 18);
}
