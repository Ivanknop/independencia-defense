import * as Phaser from 'phaser';
import type { Recurso, Recursos } from '../sim/tipos';
import { claveIcono } from './barraRecursos';
import { crearBotonColonial, type BotonColonial } from './botonColonial';
import { COLOR, FALTA, letra, PESO, PROFUNDIDAD, TACTIL, TAMANO, TINTA } from './estilo';

const FICHA = { ancho: 212, alto: 372, separacion: 12 } as const;
const MARGEN = 20;
const CABECERA = 92;
const ICONO = 32;

export interface FichaEdificio<T> {
  valor: T;
  nombre: string;
  /** Clave de la imagen. Se dibuja sin estirar. */
  imagen: string;
  costo: Partial<Recursos>;
  recurso: Recurso;
  rinde: string;
}

export interface OpcionesPanel<T> {
  titulo: string;
  textoCerrar: string;
  textoConstruir: string;
  /** Rótulo del botón tras el primer toque. */
  textoConfirmar: string;
  fichas: readonly FichaEdificio<T>[];
  /** Lo que hay ahora: cambia con el panel abierto. */
  recursos: () => Recursos;
  alConfirmar: (valor: T) => void;
  alCerrar: () => void;
}

interface Dibujada<T> {
  readonly ficha: FichaEdificio<T>;
  readonly fondo: Phaser.GameObjects.Rectangle;
  readonly boton: BotonColonial;
  readonly costos: readonly {
    recurso: Recurso;
    cantidad: number;
    texto: Phaser.GameObjects.Text;
  }[];
}

/** Una ficha por edificio: imagen, costo, qué produce y botón. El segundo toque confirma. */
export class PanelConstruccion<T> {
  private readonly piezas: Phaser.GameObjects.GameObject[] = [];
  private readonly dibujadas: Dibujada<T>[] = [];
  private elegida: FichaEdificio<T> | null = null;

  constructor(
    private readonly escena: Phaser.Scene,
    private readonly o: OpcionesPanel<T>,
  ) {
    const { width, height } = escena.scale;
    const n = o.fichas.length;
    const ancho = n * FICHA.ancho + (n - 1) * FICHA.separacion + MARGEN * 2;
    const alto = CABECERA + FICHA.alto + MARGEN;
    const izq = (width - ancho) / 2;
    // Entre la barra y el mensaje
    const techo = 134;

    const velo = this.sumar(escena.add.rectangle(width / 2, height / 2, width, height, COLOR.tinta, 0.35));
    velo.setInteractive().on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, o.alCerrar);
    // El panel también es interactivo: tocarlo entre fichas no lo cierra
    this.sumar(escena.add.rectangle(width / 2, techo + alto / 2, ancho, alto, COLOR.papel))
      .setStrokeStyle(4, COLOR.tinta)
      .setInteractive();
    this.texto(izq + MARGEN, techo + CABECERA / 2, o.titulo, TAMANO.muestra, PESO.titulo).setOrigin(0, 0.5);

    const cerrar = { x: izq + ancho - TACTIL / 2 - 4, y: techo + CABECERA / 2 };
    this.sumar(escena.add.circle(cerrar.x, cerrar.y, 32, COLOR.tinta));
    this.texto(cerrar.x, cerrar.y, o.textoCerrar, TAMANO.cerrar, PESO.titulo, FALTA.sobreTinta).setOrigin(0.5);
    this.sumar(escena.add.zone(cerrar.x, cerrar.y, TACTIL, TACTIL))
      .setInteractive({ useHandCursor: true })
      .on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, o.alCerrar);

    o.fichas.forEach((ficha, i) => {
      const x = izq + MARGEN + FICHA.ancho / 2 + i * (FICHA.ancho + FICHA.separacion);
      this.dibujadas.push(this.dibujar(ficha, x, techo + CABECERA));
    });
    this.actualizar();
  }

  /** Los recursos cambian con el panel abierto. */
  actualizar(): void {
    const hay = this.o.recursos();
    for (const { ficha, fondo, boton, costos } of this.dibujadas) {
      let alcanza = true;
      for (const { recurso, cantidad, texto } of costos) {
        const falta = hay[recurso] < cantidad;
        if (falta) alcanza = false;
        texto.setColor(falta ? FALTA.sobrePapel : TINTA);
      }
      if (!alcanza && this.elegida === ficha) this.elegida = null;
      const elegida = this.elegida === ficha;
      fondo.setStrokeStyle(elegida ? 6 : 2, elegida ? COLOR.resaltado : COLOR.tinta);
      boton.cambiarTexto(elegida ? this.o.textoConfirmar : this.o.textoConstruir);
      boton.habilitar(alcanza);
      for (const p of boton.piezas) p.setAlpha(alcanza ? 1 : 0.45);
    }
  }

  destruir(): void {
    this.piezas.forEach((p) => p.destroy());
    this.dibujadas.forEach(({ boton }) => boton.destruir());
  }

  private dibujar(ficha: FichaEdificio<T>, x: number, y: number): Dibujada<T> {
    const { escena } = this;
    const fondo = this.sumar(escena.add.rectangle(x, y + FICHA.alto / 2, FICHA.ancho, FICHA.alto, COLOR.camino, 0.45));
    this.texto(x, y + 26, ficha.nombre, TAMANO.barra, PESO.titulo).setOrigin(0.5);
    this.sumar(escena.add.image(x, y + 160, ficha.imagen, '__BASE').setOrigin(0.5, 1));

    const costos = this.fila(
      x,
      y + 190,
      (Object.keys(ficha.costo) as Recurso[]).map((recurso) => ({
        recurso,
        texto: String(ficha.costo[recurso]),
      })),
    ).map(({ recurso, texto }) => ({
      recurso,
      texto,
      cantidad: ficha.costo[recurso] ?? 0,
    }));
    this.sumar(escena.add.rectangle(x, y + 214, FICHA.ancho - 40, 2, COLOR.tinta, 0.5));
    this.fila(x, y + 240, [{ recurso: ficha.recurso, texto: ficha.rinde }]);

    const boton = crearBotonColonial(escena, {
      tipo: 'medio',
      x,
      y: y + FICHA.alto - 56,
      texto: this.o.textoConstruir,
      profundidad: PROFUNDIDAD.menu,
      alTocar: () => this.tocar(ficha),
    });
    return { ficha, fondo, boton, costos };
  }

  /** Iconos con su número, centrados en x. */
  private fila(x: number, y: number, datos: readonly { recurso: Recurso; texto: string }[]) {
    const entre = 16;
    const celdas = datos.map(({ recurso, texto }) => ({
      recurso,
      icono: this.sumar(this.escena.add.image(0, y, claveIcono(recurso)).setOrigin(0, 0.5)),
      texto: this.texto(0, y, texto, TAMANO.minimo, PESO.titulo).setOrigin(0, 0.5),
    }));
    const anchos = celdas.map((c) => ICONO + 6 + c.texto.width);
    let desde = x - (anchos.reduce((a, b) => a + b, 0) + entre * (celdas.length - 1)) / 2;
    celdas.forEach((c, i) => {
      c.icono.setX(desde);
      c.texto.setX(desde + ICONO + 6);
      desde += anchos[i]! + entre;
    });
    return celdas;
  }

  private tocar(ficha: FichaEdificio<T>): void {
    if (this.elegida === ficha) {
      this.o.alConfirmar(ficha.valor);
      return;
    }
    this.elegida = ficha;
    this.actualizar();
  }

  private texto(x: number, y: number, contenido: string, tamano: number, peso: string, color: string = TINTA) {
    return this.sumar(this.escena.add.text(x, y, contenido, letra(tamano, color, peso)));
  }

  private sumar<P extends Phaser.GameObjects.GameObject & { setDepth: (n: number) => P }>(pieza: P): P {
    this.piezas.push(pieza);
    return pieza.setDepth(PROFUNDIDAD.menu);
  }
}
