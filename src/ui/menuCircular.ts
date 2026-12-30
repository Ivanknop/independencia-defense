import * as Phaser from 'phaser';
import type { Punto } from '../sim/tipos';
import { dejarArrastrar } from './capas';
import { COLOR, letra, PAPEL, PROFUNDIDAD, TACTIL, TAMANO, TINTA } from './estilo';

const RADIO = 104;
const MITAD = RADIO + TACTIL / 2;
const ALTO_ROTULO_SUPERIOR = 40;

type Pieza =
  | Phaser.GameObjects.Image
  | Phaser.GameObjects.Graphics
  | Phaser.GameObjects.Text
  | Phaser.GameObjects.Container;

export interface OpcionMenu<T> {
  valor: T;
  dibujar: (centro: Punto) => readonly Pieza[];
  etiqueta: () => string;
  disponible: () => boolean;
  soloInforma?: boolean;
  sinConfirmar?: boolean;
}

export interface OpcionesMenu<T> {
  centro: Punto;
  techo: number;
  piso: number;
  textoCerrar: string;
  textoConfirmar: string;
  opciones: readonly OpcionMenu<T>[];
  alElegir: (valor: T) => void;
  alConfirmar: (valor: T) => void;
  alCerrar: () => void;
}

interface Dibujada<T> {
  readonly opcion: OpcionMenu<T>;
  readonly fondo: Phaser.GameObjects.Arc;
  readonly rotulo: Phaser.GameObjects.Text;
}

export class MenuCircular<T> {
  private readonly piezas: Phaser.GameObjects.GameObject[] = [];
  private readonly dibujadas: Dibujada<T>[] = [];
  private elegida: OpcionMenu<T> | null = null;

  constructor(
    escena: Phaser.Scene,
    private readonly o: OpcionesMenu<T>,
  ) {
    const { width, height } = escena.scale;
    const alrededor = o.opciones.length > 2;
    const arriba = MITAD + ALTO_ROTULO_SUPERIOR;
    const abajo = alrededor ? arriba : TACTIL / 2;
    const centro = {
      x: Phaser.Math.Clamp(o.centro.x, MITAD, width - MITAD),
      y: Phaser.Math.Clamp(o.centro.y, o.techo + arriba, o.piso - abajo),
    };

    const fuera = escena.add
      .rectangle(width / 2, (o.techo + height) / 2, width, height - o.techo, COLOR.tinta, 0.25)
      .setDepth(PROFUNDIDAD.menu)
      .setInteractive();
    dejarArrastrar(fuera);
    fuera.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, o.alCerrar);
    this.piezas.push(fuera);

    this.circulo(escena, centro, o.alCerrar);
    this.texto(escena, centro, o.textoCerrar, TAMANO.cerrar);

    const paso = alrededor ? (Math.PI * 2) / o.opciones.length : Math.PI * 0.6;
    o.opciones.forEach((opcion, i) => {
      const angulo = -Math.PI / 2 + (i - (alrededor ? 0.5 : (o.opciones.length - 1) / 2)) * paso;
      const en = { x: centro.x + Math.cos(angulo) * RADIO, y: centro.y + Math.sin(angulo) * RADIO };
      const fondo = this.circulo(escena, en, () => this.tocar(opcion));
      for (const pieza of opcion.dibujar(en)) this.piezas.push(pieza.setDepth(PROFUNDIDAD.menu));
      const lado = en.y < centro.y + TACTIL / 2 ? -1 : 1;
      const rotulo = this.texto(
        escena,
        { x: en.x, y: en.y + lado * (TACTIL / 2 + 18) },
        opcion.etiqueta(),
        TAMANO.menu,
      );
      this.dibujadas.push({ opcion, fondo, rotulo });
    });
    this.actualizar();
  }

  actualizar(): void {
    for (const { opcion, fondo, rotulo } of this.dibujadas) {
      const elegida = opcion === this.elegida;
      const disponible = opcion.disponible();
      fondo.setFillStyle(disponible ? COLOR.camino : COLOR.apagado);
      fondo.setStrokeStyle(elegida ? 8 : 3, elegida ? COLOR.resaltado : COLOR.tinta);
      rotulo.setText(elegida && disponible ? this.o.textoConfirmar : opcion.etiqueta());
    }
  }

  destruir(): void {
    this.piezas.forEach((p) => p.destroy());
  }

  private tocar(opcion: OpcionMenu<T>): void {
    if (opcion.soloInforma) {
      this.elegida = null;
      this.actualizar();
      this.o.alElegir(opcion.valor);
      return;
    }
    if ((this.elegida === opcion || opcion.sinConfirmar) && opcion.disponible()) {
      this.o.alConfirmar(opcion.valor);
      return;
    }
    this.elegida = opcion;
    this.actualizar();
    this.o.alElegir(opcion.valor);
  }

  private circulo(escena: Phaser.Scene, en: Punto, alTocar: () => void): Phaser.GameObjects.Arc {
    const c = escena.add
      .circle(en.x, en.y, TACTIL / 2, COLOR.tinta)
      .setStrokeStyle(3, COLOR.papel)
      .setDepth(PROFUNDIDAD.menu)
      .setInteractive({ useHandCursor: true });
    c.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, alTocar);
    this.piezas.push(c);
    return c;
  }

  private texto(escena: Phaser.Scene, en: Punto, contenido: string, tamano: number): Phaser.GameObjects.Text {
    const texto = escena.add
      .text(en.x, en.y, contenido, { ...letra(tamano, PAPEL), stroke: TINTA, strokeThickness: 5 })
      .setOrigin(0.5)
      .setDepth(PROFUNDIDAD.menu);
    this.piezas.push(texto);
    return texto;
  }
}
