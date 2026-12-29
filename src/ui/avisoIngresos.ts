import * as Phaser from 'phaser';
import type { Nivel } from '../datos/batallas/nivel';
import { spritePorUnidad, type Unidad } from '../datos/sprites';
import type { GrupoPorVenir } from '../sim/mision';
import type { Punto } from '../sim/tipos';
import { crearSprite } from '../escenas/sprites';
import { letra, PAPEL, PESO, PROFUNDIDAD, TAMANO, TINTA } from './estilo';

const BORDE = { izquierda: 60, derecha: 1220, arriba: 126, abajo: 600 } as const;
const LATIDO = { px: 6, porSegundo: 1.1 } as const;
const GRUPO = { ancho: 84, aLosLados: 64, arriba: 66, techo: 150, escala: 0.8, pies: 24 } as const;

interface Aviso {
  readonly flecha: Phaser.GameObjects.Image;
  readonly grupos: Phaser.GameObjects.Container;
  readonly en: Punto;
  readonly rumbo: Punto;
}

/** En el borde, por cada ingreso que usará la próxima oleada: una flecha y cuántos vienen de cada tropa. */
export class AvisoIngresos {
  private readonly avisos = new Map<string, Aviso>();
  private mostrado = '';

  constructor(
    private readonly escena: Phaser.Scene,
    { ingresos, nodos, tramos }: Nivel,
  ) {
    for (const nombre of ingresos) {
      const nodo = nodos[nombre]!;
      const siguiente = nodos[tramos.find((t) => t.desde === nombre)!.hasta]!;
      const angulo = Math.atan2(siguiente.y - nodo.y, siguiente.x - nodo.x);
      const rumbo = { x: Math.cos(angulo), y: Math.sin(angulo) };
      const en = {
        x: Phaser.Math.Clamp(nodo.x, BORDE.izquierda, BORDE.derecha),
        y: Phaser.Math.Clamp(nodo.y, BORDE.arriba, BORDE.abajo),
      };
      const flecha = escena.add.image(en.x, en.y, 'flecha-tutorial').setRotation(angulo).setDepth(PROFUNDIDAD.marcas);
      const vertical = Math.abs(rumbo.y) > Math.abs(rumbo.x);
      const alCostado = { x: en.x + GRUPO.aLosLados, y: en.y };
      const arriba = { x: en.x - GRUPO.ancho / 4, y: en.y + (en.y < GRUPO.techo ? 1 : -1) * GRUPO.arriba };
      const { x, y } = vertical ? alCostado : arriba;
      const grupos = escena.add.container(x, y).setDepth(PROFUNDIDAD.marcas);
      this.avisos.set(nombre, { flecha, grupos, en, rumbo });
    }
    this.armar([]);
  }

  mostrar(grupos: readonly GrupoPorVenir[], segundos: number): void {
    const clave = JSON.stringify(grupos);
    if (clave !== this.mostrado) this.armar(grupos);
    this.mostrado = clave;
    const empuje = (LATIDO.px * (1 - Math.cos(segundos * LATIDO.porSegundo * Math.PI * 2))) / 2;
    for (const { flecha, en, rumbo } of this.avisos.values()) {
      flecha.setPosition(en.x + rumbo.x * empuje, en.y + rumbo.y * empuje);
    }
  }

  private armar(todos: readonly GrupoPorVenir[]): void {
    for (const [nombre, { flecha, grupos }] of this.avisos) {
      const suyos = todos.filter((g) => g.ingreso === nombre);
      flecha.setVisible(suyos.length > 0);
      grupos.removeAll(true);
      suyos.forEach(({ unidad, cantidad }, i) => {
        const x = i * GRUPO.ancho;
        const sprite = spritePorUnidad[unidad as Unidad];
        const numero = this.escena.add
          .text(x + 18, 0, String(cantidad), {
            ...letra(TAMANO.ayuda, PAPEL, PESO.titulo),
            stroke: TINTA,
            strokeThickness: 6,
          })
          .setOrigin(0, 0.5);
        grupos.add([crearSprite(this.escena, sprite, 'sur', x, GRUPO.pies, GRUPO.escala), numero]);
      });
    }
  }
}
