import type * as Phaser from 'phaser';
import type { Nivel } from '../datos/batallas/nivel';
import type { GrupoPorVenir } from '../sim/mision';
import type { Punto } from '../sim/tipos';
import { letra, PAPEL, PESO, PROFUNDIDAD, TAMANO, TINTA } from './estilo';

const BORDE = { izquierda: 60, derecha: 1220, arriba: 126, abajo: 632 } as const;
const RENGLON = 48;
const LATIDO = { px: 6, porSegundo: 1.1 } as const;

interface Aviso {
  readonly flecha: Phaser.GameObjects.Image;
  readonly cantidad: Phaser.GameObjects.Text;
  readonly en: Punto;
  readonly rumbo: Punto;
}

/** Una flecha en el borde por cada ingreso que usará la próxima oleada. */
export class AvisoIngresos {
  private readonly avisos = new Map<string, Aviso>();

  constructor(escena: Phaser.Scene, { ingreso, otrosIngresos = [], nodos, tramos }: Nivel) {
    if (otrosIngresos.length === 0) return;
    for (const nombre of [ingreso, ...otrosIngresos]) {
      const nodo = nodos[nombre]!;
      const siguiente = nodos[tramos.find((t) => t.desde === nombre)!.hasta]!;
      const angulo = Math.atan2(siguiente.y - nodo.y, siguiente.x - nodo.x);
      const rumbo = { x: Math.cos(angulo), y: Math.sin(angulo) };
      const en = {
        x: Math.min(BORDE.derecha, Math.max(BORDE.izquierda, nodo.x)),
        y: Math.min(BORDE.abajo, Math.max(BORDE.arriba, nodo.y)),
      };
      const vertical = Math.abs(rumbo.y) > Math.abs(rumbo.x);
      const flecha = escena.add.image(en.x, en.y, 'flecha-tutorial').setRotation(angulo).setDepth(PROFUNDIDAD.marcas);
      const cantidad = escena.add
        .text(en.x + (vertical ? RENGLON : 0), en.y - (vertical ? 0 : RENGLON), '', {
          ...letra(TAMANO.ayuda, PAPEL, PESO.titulo),
          stroke: TINTA,
          strokeThickness: 6,
        })
        .setOrigin(0.5)
        .setDepth(PROFUNDIDAD.marcas);
      this.avisos.set(nombre, { flecha, cantidad, en, rumbo });
    }
    this.mostrar([], 0);
  }

  mostrar(grupos: readonly GrupoPorVenir[], segundos: number): void {
    const empuje = (LATIDO.px * (1 - Math.cos(segundos * LATIDO.porSegundo * Math.PI * 2))) / 2;
    for (const [nombre, { flecha, cantidad, en, rumbo }] of this.avisos) {
      const grupo = grupos.find((g) => g.ingreso === nombre);
      flecha.setVisible(grupo !== undefined).setPosition(en.x + rumbo.x * empuje, en.y + rumbo.y * empuje);
      cantidad.setVisible(grupo !== undefined).setText(String(grupo?.cantidad ?? ''));
    }
  }
}
