import * as Phaser from 'phaser';
import { textos } from '../datos/textos/es';
import type { Punto, Recurso } from '../sim/tipos';
import { letra, PAPEL, PROFUNDIDAD, TACTIL, TAMANO } from './estilo';

export type Dato = 'filtrados' | Recurso | 'oleada';

const ICONO = 32;
const BORDE_IZQUIERDO_ICONOS: readonly (readonly [Dato, number])[] = [
  ['filtrados', 30],
  ['caudales', 196],
  ['madera', 336],
  ['armas', 476],
  ['vestuario', 616],
  ['oleada', 772],
];
const FIN_BARRA = 1024;
const MARGEN = 14;

export const claveIcono = (dato: Dato) => `icono-${dato}`;

export function cargarBarraRecursos(escena: Phaser.Scene): void {
  for (const nombre of ['barra-recursos', ...BORDE_IZQUIERDO_ICONOS.map(([dato]) => claveIcono(dato))]) {
    if (!escena.textures.exists(nombre)) escena.load.image(nombre, `assets/ui/${nombre}.png`);
  }
}

export class BarraRecursos {
  private readonly numeros = new Map<Dato, Phaser.GameObjects.Text>();
  private readonly iconos = new Map<Dato, Phaser.GameObjects.Image>();

  constructor(
    private readonly escena: Phaser.Scene,
    alTocar: (nombre: string) => void,
  ) {
    const profundidad = PROFUNDIDAD.barra;
    escena.add.image(6, 5, 'barra-recursos').setOrigin(0).setDepth(profundidad);
    BORDE_IZQUIERDO_ICONOS.forEach(([dato, x], i) => {
      const centro = { x: x + ICONO / 2, y: 20 + ICONO / 2 };
      this.iconos.set(dato, escena.add.image(centro.x, centro.y, claveIcono(dato)).setDepth(profundidad));
      const numero = escena.add
        .text(x + ICONO + 10, 20 + ICONO / 2, '', letra(TAMANO.barra, PAPEL))
        .setOrigin(0, 0.5)
        .setDepth(profundidad);
      this.numeros.set(dato, numero);

      const fin = (BORDE_IZQUIERDO_ICONOS[i + 1]?.[1] ?? FIN_BARRA) - MARGEN;
      escena.add
        .zone(x - MARGEN, 0, fin - x + MARGEN, TACTIL)
        .setOrigin(0)
        .setDepth(profundidad)
        .setInteractive({ useHandCursor: true })
        .on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => alTocar(textos.datos[dato]));
    });
  }

  centroIcono(dato: Dato): Punto {
    const { x, y } = this.iconos.get(dato)!;
    return { x, y };
  }

  latir(dato: Dato): void {
    const piezas = [this.iconos.get(dato)!, this.numeros.get(dato)!];
    this.escena.tweens.killTweensOf(piezas);
    for (const p of piezas) p.setScale(1);
    this.escena.tweens.add({
      targets: piezas,
      scale: 1.25,
      duration: 130,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
  }

  mostrar(dato: Dato, valor: string): void {
    this.numeros.get(dato)?.setText(valor);
  }
}
