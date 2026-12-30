import * as Phaser from 'phaser';
import { CAMARA } from '../datos/camara';
import type { Nivel } from '../datos/batallas/nivel';
import { tamanoDe } from '../datos/mapas/mapa';
import type { Punto } from '../sim/tipos';
import { esDeInterfaz, frenaElArrastre } from '../ui/capas';
import {
  acercar,
  alternarZoom,
  aMapa,
  aPantalla,
  esMasGrandeQueLaPantalla,
  limitar,
  llevar,
  mostrarJuntoA,
  seVe,
  vistaInicial,
  zoomMinimo,
  type Caja,
  type Marco,
  type Vista,
} from './encuadre';
import { Gestos } from './gestos';
import { conMovimientoReducido } from './movimiento';

const MEDIO_PUESTO = 45;
const { Events } = Phaser.Input;

export interface OpcionesCamara {
  readonly puedeMover: () => boolean;
  readonly puedeMoverConElBorde: () => boolean;
  readonly alMover: () => void;
}

interface Viaje {
  readonly desde: Vista;
  readonly hasta: Vista;
  ms: number;
}

export class Camara {
  readonly marco: Marco;
  private actual: Vista;
  private viaje: Viaje | null = null;
  private punteroEnMapa: Punto | null = null;
  private readonly inicial: Vista;
  private readonly mundo: Phaser.Cameras.Scene2D.Camera;
  private readonly interfaz: Phaser.Cameras.Scene2D.Camera;
  private readonly gestos: Gestos;
  private readonly flechas: Phaser.Types.Input.Keyboard.CursorKeys | null;

  constructor(
    private readonly escena: Phaser.Scene,
    nivel: Nivel,
    private readonly o: OpcionesCamara,
  ) {
    const { width, height } = escena.scale;
    const { puestos, retaguardia, muros, ingresos, nodos } = nivel;
    this.marco = {
      pantalla: { ancho: width, alto: height },
      mapa: tamanoDe(nivel),
      techo: Math.min(...[...puestos, ...retaguardia, ...muros].map(({ y }) => y - MEDIO_PUESTO)),
    };
    this.inicial = vistaInicial(this.marco, nodos[ingresos[0]!]!);
    this.actual = this.inicial;
    this.mundo = escena.cameras.main.setOrigin(0, 0);
    this.interfaz = escena.cameras.add(0, 0, width, height, false, 'interfaz');
    this.gestos = new Gestos(() => CAMARA.pxDeToque * escena.scale.displayScale.x);
    this.flechas = escena.input.keyboard?.createCursorKeys() ?? null;
    this.escuchar();
    escena.events.on(Phaser.Scenes.Events.PRE_RENDER, this.repartirCapas, this);
    escena.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      escena.events.off(Phaser.Scenes.Events.PRE_RENDER, this.repartirCapas, this);
    });
    this.aplicar(this.inicial);
  }

  get vista(): Vista {
    return this.actual;
  }

  get viajando(): boolean {
    return this.viaje !== null;
  }

  get mapaGrande(): boolean {
    return esMasGrandeQueLaPantalla(this.marco);
  }

  get alejada(): boolean {
    return this.actual.zoom <= zoomMinimo(this.marco) + 0.001;
  }

  aPantalla(p: Punto): Punto {
    return aPantalla(this.actual, p);
  }

  seVe(p: Punto): boolean {
    return seVe(this.marco, this.actual, p);
  }

  ir(lugar: Punto): void {
    this.viajar(llevar(this.marco, lugar, this.actual.zoom));
  }

  alternarZoom(): void {
    this.viajar(alternarZoom(this.marco, this.actual));
  }

  mostrarJuntoA(senalado: Caja, tapado: Caja): void {
    this.viajar(this.mapaGrande ? mostrarJuntoA(this.marco, this.actual, senalado, tapado) : this.inicial);
  }

  avanzar(delta: number): void {
    if (this.viaje) {
      const { desde, hasta } = this.viaje;
      this.viaje.ms += delta;
      const parte = Phaser.Math.Easing.Cubic.InOut(Math.min(1, this.viaje.ms / CAMARA.msDeViaje));
      const entre = (eje: keyof Vista) => Phaser.Math.Linear(desde[eje], hasta[eje], parte);
      if (parte === 1) this.viaje = null;
      this.aplicar(parte === 1 ? hasta : { x: entre('x'), y: entre('y'), zoom: entre('zoom') });
      return;
    }
    const { x, y } = this.rumbo();
    if (x === 0 && y === 0) return;
    const paso = (CAMARA.pxPorSegundo * delta) / 1000 / this.actual.zoom;
    this.mover({ ...this.actual, x: this.actual.x + x * paso, y: this.actual.y + y * paso });
  }

  private rumbo(): Punto {
    if (!this.o.puedeMover()) return { x: 0, y: 0 };
    const { left, right, up, down } = this.flechas ?? {};
    const eje = (menos?: Phaser.Input.Keyboard.Key, mas?: Phaser.Input.Keyboard.Key) => Number(mas?.isDown ?? false) - Number(menos?.isDown ?? false);
    const teclas = { x: eje(left, right), y: eje(up, down) };
    return teclas.x !== 0 || teclas.y !== 0 ? teclas : this.rumboDelBorde();
  }

  private rumboDelBorde(): Punto {
    const { punteroEnMapa: en } = this;
    if (!en || !this.escena.input.manager.isOver || !this.o.puedeMoverConElBorde()) return { x: 0, y: 0 };
    const { ancho, alto } = this.marco.pantalla;
    const eje = (n: number, fin: number) => (n <= CAMARA.pxDeBorde ? -1 : n >= fin - CAMARA.pxDeBorde ? 1 : 0);
    return { x: eje(en.x, ancho), y: eje(en.y, alto) };
  }

  private escuchar(): void {
    const { input } = this.escena;
    input.on(Events.POINTER_DOWN, (p: Phaser.Input.Pointer, encima: Phaser.GameObjects.GameObject[]) => {
      this.punteroEnMapa = null;
      if (p.button === 0 && !encima.some(frenaElArrastre)) this.gestos.bajar(p.id, { x: p.x, y: p.y });
      this.callarToques();
    });
    input.on(Events.POINTER_MOVE, (p: Phaser.Input.Pointer, encima: Phaser.GameObjects.GameObject[]) => {
      this.punteroEnMapa = p.wasTouch || p.isDown || encima.some(frenaElArrastre) ? null : { x: p.x, y: p.y };
      if (!p.isDown) this.gestos.soltar(p.id);
      this.arrastrar(p);
      this.callarToques();
    });
    const soltar = ({ id }: Phaser.Input.Pointer) => {
      this.gestos.soltar(id);
      this.callarToques();
    };
    input.on(Events.POINTER_UP, soltar).on(Events.POINTER_UP_OUTSIDE, soltar);
    input.on(Events.POINTER_WHEEL, ({ x, y }: Phaser.Input.Pointer, _: unknown, _dx: number, dy: number) => {
      if (!this.o.puedeMover()) return;
      this.mover(acercar(this.marco, this.actual, { x, y }, this.actual.zoom * Math.exp(-dy * CAMARA.zoomPorPxDeRueda)));
    });
  }

  private arrastrar({ id, x, y }: Phaser.Input.Pointer): void {
    const gesto = this.gestos.mover(id, { x, y });
    if (!gesto || !this.o.puedeMover()) return;
    const lugar = aMapa(this.actual, gesto.desde);
    this.mover(llevar(this.marco, lugar, this.actual.zoom * gesto.escala, gesto.hasta));
  }

  private callarToques(): void {
    for (const camara of [this.mundo, this.interfaz]) camara.inputEnabled = !this.gestos.arrastra;
  }

  private mover(vista: Vista): void {
    this.viaje = null;
    this.aplicar(limitar(this.marco, vista));
  }

  private viajar(hasta: Vista): void {
    if (this.esLaActual(hasta)) return;
    if (conMovimientoReducido()) this.mover(hasta);
    else this.viaje = { desde: this.actual, hasta, ms: 0 };
  }

  private esLaActual({ x, y, zoom }: Vista): boolean {
    return x === this.actual.x && y === this.actual.y && zoom === this.actual.zoom;
  }

  private aplicar(vista: Vista): void {
    const cambia = !this.esLaActual(vista);
    this.actual = vista;
    const { x, y, zoom } = vista;
    this.mundo.setZoom(zoom).setScroll(x, y);
    this.escena.game.canvas.dataset.camara = [x, y, zoom].join(',');
    if (cambia) this.o.alMover();
  }

  private repartirCapas(): void {
    for (const pieza of this.escena.children.list) {
      pieza.cameraFilter = esDeInterfaz(pieza) ? this.mundo.id : this.interfaz.id;
    }
  }
}
