import * as Phaser from 'phaser';
import type { Punto } from '../sim/tipos';
import { crearBotonColonial, type BotonColonial } from './botonColonial';
import { COLOR, PROFUNDIDAD } from './estilo';
import { BOTON_SALIR } from './posiciones';
import { contorno, trazos } from './zonas';

const CALLE = { clave: 'calle-al-alcance', ancho: 62, opacidad: 0.42 } as const;
const CIRCULO = { largo: 18, hueco: 11, grosor: 5, borde: 9, tenue: 0.4 } as const;
const TEMBLOR = { ms: 380, px: 7, vueltas: 3 } as const;
const CAIDA = { ms: 220, desde: 34 } as const;

export interface OpcionesMoverTropa {
  readonly centro: Punto;
  readonly tramos: readonly (readonly [Punto, Punto])[];
  readonly radio: () => number;
  readonly radioSiguiente: () => number | null;
  readonly ancla: () => Punto;
  readonly textoListo: string;
  readonly alTocar: (en: Punto) => boolean;
  readonly alCerrar: () => void;
}

export function cargarAncla(escena: Phaser.Scene): void {
  if (!escena.textures.exists('ancla')) escena.load.image('ancla', 'assets/ui/ancla.png');
}

export function dibujarAncla(escena: Phaser.Scene, { x, y }: Punto): Phaser.GameObjects.Image {
  return escena.add.image(x, y, 'ancla').setOrigin(0.5, 1).setDepth(PROFUNDIDAD.marcas);
}

export class MoverTropa {
  private readonly zona: Phaser.GameObjects.Zone;
  private readonly calle: Phaser.GameObjects.Image;
  private readonly circulos: Phaser.GameObjects.Graphics;
  private readonly ancla: Phaser.GameObjects.Image;
  private readonly boton: BotonColonial;

  constructor(
    private readonly escena: Phaser.Scene,
    private readonly o: OpcionesMoverTropa,
  ) {
    const { width, height } = escena.scale;
    const { x, y } = o.centro;
    this.pintarCalle();
    this.calle = escena.add.image(0, 0, CALLE.clave).setOrigin(0).setDepth(PROFUNDIDAD.suelo);
    this.circulos = escena.add.graphics({ x, y }).setDepth(PROFUNDIDAD.marcas);
    this.circulo(o.radio(), 1);
    const siguiente = o.radioSiguiente();
    if (siguiente !== null) this.circulo(siguiente, CIRCULO.tenue);
    this.ancla = dibujarAncla(escena, o.ancla());
    this.zona = escena.add
      .zone(0, 0, width, height)
      .setOrigin(0)
      .setDepth(PROFUNDIDAD.marcas)
      .setInteractive()
      .on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, (p: Phaser.Input.Pointer) => this.tocar(p));
    this.boton = crearBotonColonial(escena, {
      ...BOTON_SALIR,
      texto: o.textoListo,
      profundidad: PROFUNDIDAD.menu,
      alTocar: o.alCerrar,
    });
  }

  actualizar(): void {}

  destruir(): void {
    this.escena.tweens.killTweensOf([this.circulos, this.ancla]);
    for (const pieza of [this.zona, this.calle, this.circulos, this.ancla]) pieza.destroy();
    this.boton.destruir();
  }

  private tocar({ worldX, worldY }: Phaser.Input.Pointer): void {
    if (!this.o.alTocar({ x: worldX, y: worldY })) {
      this.temblar();
      return;
    }
    const { x, y } = this.o.ancla();
    this.escena.tweens.killTweensOf(this.ancla);
    this.ancla.setPosition(x, y - CAIDA.desde);
    this.escena.tweens.add({ targets: this.ancla, y, duration: CAIDA.ms, ease: 'Bounce.easeOut' });
  }

  private temblar(): void {
    const { x } = this.o.centro;
    this.escena.tweens.killTweensOf(this.circulos);
    this.escena.tweens.addCounter({
      from: 0,
      to: 1,
      duration: TEMBLOR.ms,
      onUpdate: (t) => {
        const parte = t.getValue() ?? 1;
        if (!this.circulos.active) return;
        this.circulos.setX(x + Math.sin(parte * TEMBLOR.vueltas * Math.PI * 2) * TEMBLOR.px * (1 - parte));
      },
    });
  }

  private circulo(radio: number, alfa: number): void {
    const linea = contorno({ forma: 'elipse', x: 0, y: 0, radioX: radio, radioY: radio });
    for (const [grosor, color, opacidad] of [
      [CIRCULO.borde, COLOR.tinta, alfa * 0.5],
      [CIRCULO.grosor, COLOR.aroFondo, alfa],
    ] as const) {
      this.circulos.lineStyle(grosor, color, opacidad);
      for (const corte of trazos(linea, CIRCULO.largo, CIRCULO.hueco)) {
        this.circulos.strokePoints(corte as Phaser.Math.Vector2[]);
      }
    }
  }

  private pintarCalle(): void {
    const { textures, scale } = this.escena;
    const textura = textures.exists(CALLE.clave)
      ? (textures.get(CALLE.clave) as Phaser.Textures.CanvasTexture)
      : textures.createCanvas(CALLE.clave, scale.width, scale.height);
    if (!textura) return;
    const pincel = textura.context;
    const { x, y } = this.o.centro;
    pincel.clearRect(0, 0, scale.width, scale.height);
    pincel.save();
    pincel.beginPath();
    pincel.arc(x, y, this.o.radio(), 0, Math.PI * 2);
    pincel.clip();
    pincel.beginPath();
    for (const [a, b] of this.o.tramos) {
      pincel.moveTo(a.x, a.y);
      pincel.lineTo(b.x, b.y);
    }
    pincel.lineWidth = CALLE.ancho;
    pincel.lineCap = 'round';
    pincel.strokeStyle = Phaser.Display.Color.IntegerToColor(COLOR.alcance).rgba;
    pincel.globalAlpha = CALLE.opacidad;
    pincel.stroke();
    pincel.restore();
    textura.refresh();
  }
}
