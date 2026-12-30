import * as Phaser from 'phaser';
import type { Tamano } from '../datos/mapas/mapa';
import type { Punto } from '../sim/tipos';
import { crearBotonColonial, type BotonColonial } from './botonColonial';
import { resaltarCalle, type TramoDeCalle } from './calle';
import { PROFUNDIDAD } from './estilo';
import { BOTON_SALIR } from './posiciones';

export interface OpcionesMarcarPunto {
  readonly mapa: Tamano;
  readonly tramos: readonly TramoDeCalle[];
  readonly textoCancelar: string;
  readonly alTocar: (en: Punto) => void;
  readonly alCancelar: () => void;
}

export class MarcarPunto {
  private readonly zona: Phaser.GameObjects.Zone;
  private readonly calle: Phaser.GameObjects.Image;
  private readonly boton: BotonColonial;

  constructor(escena: Phaser.Scene, { mapa, tramos, textoCancelar, alTocar, alCancelar }: OpcionesMarcarPunto) {
    this.calle = resaltarCalle(escena, mapa, tramos);
    this.zona = escena.add
      .zone(0, 0, mapa.ancho, mapa.alto)
      .setOrigin(0)
      .setDepth(PROFUNDIDAD.marcas)
      .setInteractive()
      .on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, ({ worldX, worldY }: Phaser.Input.Pointer) => alTocar({ x: worldX, y: worldY }));
    this.boton = crearBotonColonial(escena, {
      ...BOTON_SALIR,
      texto: textoCancelar,
      profundidad: PROFUNDIDAD.menu,
      alTocar: alCancelar,
    });
  }

  actualizar(): void {}

  destruir(): void {
    this.zona.destroy();
    this.calle.destroy();
    this.boton.destruir();
  }
}
