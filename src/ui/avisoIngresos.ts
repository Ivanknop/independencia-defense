import * as Phaser from 'phaser';
import type { Nivel } from '../datos/batallas/nivel';
import { spritePorUnidad, type Unidad } from '../datos/sprites';
import type { Camara } from '../escenas/camara';
import { ladoDe, separar, type Lado } from '../escenas/peligros';
import { crearSprite } from '../escenas/sprites';
import type { GrupoPorVenir } from '../sim/mision';
import type { Punto } from '../sim/tipos';
import { letra, PAPEL, PESO, PROFUNDIDAD, TACTIL, TAMANO, TINTA } from './estilo';
import { escucharPulsacion } from './pulsacion';

const BORDE = { izquierda: 60, derecha: 1220, arriba: 126, abajo: 600 } as const;
const LEJOS = { y: [250, 520], x: [160, 1090], separacion: 150, finDeGrupos: 1270 } as const;
const LATIDO = { px: 6, porSegundo: 1.1 } as const;
const GRUPO = { ancho: 84, aLosLados: 64, arriba: 66, techo: 150, escala: 0.8, pies: 24 } as const;

interface Aviso {
  readonly nodo: Punto;
  readonly entrada: Punto;
  readonly angulo: number;
  readonly flecha: Phaser.GameObjects.Image;
  readonly zona: Phaser.GameObjects.Zone;
  readonly grupos: Phaser.GameObjects.Container;
  cuantos: number;
}

interface Lugar extends Punto {
  readonly angulo: number;
  readonly lejos: Lado | null;
}

export class AvisoIngresos {
  private readonly avisos = new Map<string, Aviso>();
  private mostrado = '';

  constructor(
    private readonly escena: Phaser.Scene,
    { ingresos, nodos, tramos }: Nivel,
    private readonly camara: Camara,
  ) {
    const { ancho, alto } = camara.marco.mapa;
    for (const nombre of ingresos) {
      const nodo = nodos[nombre]!;
      const siguiente = nodos[tramos.find((t) => t.desde === nombre)!.hasta]!;
      const entrada = { x: Phaser.Math.Clamp(nodo.x, 0, ancho), y: Phaser.Math.Clamp(nodo.y, 0, alto) };
      const zona = escena.add.zone(0, 0, TACTIL, TACTIL).setDepth(PROFUNDIDAD.interfaz).setInteractive({ useHandCursor: true });
      escucharPulsacion(
        zona,
        () => undefined,
        () => camara.ir(entrada),
      );
      this.avisos.set(nombre, {
        nodo,
        entrada,
        angulo: Math.atan2(siguiente.y - nodo.y, siguiente.x - nodo.x),
        flecha: escena.add.image(0, 0, 'flecha-tutorial').setDepth(PROFUNDIDAD.interfaz),
        zona,
        grupos: escena.add.container(0, 0).setDepth(PROFUNDIDAD.interfaz),
        cuantos: 0,
      });
    }
    this.armar([]);
  }

  mostrar(grupos: readonly GrupoPorVenir[], segundos: number): void {
    const clave = JSON.stringify(grupos);
    if (clave !== this.mostrado) this.armar(grupos);
    this.mostrado = clave;
    const empuje = (LATIDO.px * (1 - Math.cos(segundos * LATIDO.porSegundo * Math.PI * 2))) / 2;
    const activos = [...this.avisos.values()].filter((a) => a.cuantos > 0);
    const lugares = this.sinPisarse(activos.map((a) => this.ubicar(a)));
    activos.forEach((aviso, i) => {
      const { x, y, angulo, lejos } = lugares[i]!;
      const rumbo = { x: Math.cos(angulo), y: Math.sin(angulo) };
      aviso.flecha.setPosition(x + rumbo.x * empuje, y + rumbo.y * empuje).setRotation(angulo);
      aviso.zona.setPosition(x, y).setVisible(lejos !== null);
      const vertical = Math.abs(rumbo.y) > Math.abs(rumbo.x);
      const alCostado = { x: x + GRUPO.aLosLados, y };
      const arriba = { x: x - GRUPO.ancho / 4, y: y + (y < GRUPO.techo ? 1 : -1) * GRUPO.arriba };
      const en = vertical ? alCostado : arriba;
      const tope = lejos ? LEJOS.finDeGrupos - aviso.cuantos * GRUPO.ancho : Infinity;
      aviso.grupos.setPosition(Math.min(en.x, tope), en.y);
    });
  }

  private ubicar({ nodo, entrada, angulo }: Aviso): Lugar {
    const { x, y } = this.camara.aPantalla(nodo);
    const en = { x: Phaser.Math.Clamp(x, BORDE.izquierda, BORDE.derecha), y: Phaser.Math.Clamp(y, BORDE.arriba, BORDE.abajo) };
    if (this.camara.seVe(entrada)) return { ...en, angulo, lejos: null };
    const lejos = ladoDe(this.camara.marco, this.camara.vista, entrada);
    const aLosLados = lejos === 'izquierda' || lejos === 'derecha';
    const borde = aLosLados ? { x: en.x, y: Phaser.Math.Clamp(y, ...LEJOS.y) } : { x: Phaser.Math.Clamp(x, ...LEJOS.x), y: en.y };
    const meta = this.camara.aPantalla(entrada);
    return { ...borde, angulo: Math.atan2(meta.y - borde.y, meta.x - borde.x), lejos };
  }

  private sinPisarse(lugares: readonly Lugar[]): Lugar[] {
    const nuevos = [...lugares];
    for (const lado of ['izquierda', 'derecha', 'arriba', 'abajo'] as const) {
      const eje = lado === 'izquierda' || lado === 'derecha' ? 'y' : 'x';
      const suyos = nuevos.flatMap((l, i) => (l.lejos === lado ? [i] : []));
      const separados = separar(suyos.map((i) => nuevos[i]![eje]), LEJOS.separacion, LEJOS[eje]);
      suyos.forEach((i, n) => (nuevos[i] = { ...nuevos[i]!, [eje]: separados[n]! }));
    }
    return nuevos;
  }

  private armar(todos: readonly GrupoPorVenir[]): void {
    for (const [nombre, aviso] of this.avisos) {
      const suyos = todos.filter((g) => g.ingreso === nombre);
      aviso.cuantos = suyos.length;
      aviso.flecha.setVisible(suyos.length > 0);
      aviso.zona.setVisible(false);
      aviso.grupos.removeAll(true);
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
        aviso.grupos.add([crearSprite(this.escena, sprite, 'sur', x, GRUPO.pies, GRUPO.escala), numero]);
      });
    }
  }
}
