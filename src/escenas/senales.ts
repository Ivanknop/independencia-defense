import * as Phaser from 'phaser';
import type { TipoEdificio } from '../datos/edificios';
import { COLOR, PROFUNDIDAD } from '../ui/estilo';

type Clase = 'humo' | 'aserrin' | 'humoNegro';

interface Particula {
  readonly dibujo: Phaser.GameObjects.Image | Phaser.GameObjects.Rectangle;
  readonly clase: Clase;
  vida: number;
  vx: number;
  vy: number;
}

/** Tiempos en milisegundos; velocidades en unidades por segundo. */
const CLASES = {
  humo: { cada: 420, por: 1, dura: 2200, opacidad: 0.5 },
  aserrin: { cada: 2400, por: 7, dura: 650, opacidad: 0.9 },
  humoNegro: { cada: 200, por: 1, dura: 1900, opacidad: 0.85 },
} as const satisfies Record<Clase, object>;

/** El tinte de Phaser solo anda en WebGL: los colores van en las texturas, que sirven también en Canvas. */
const HUMOS = { humo: ['humo-gris', '140, 140, 140'], humoNegro: ['humo-negro', '28, 24, 21'] } as const;
const GRAVEDAD = 150;
/** Boca de la chimenea, desde el borde izquierdo de la imagen de la armería. */
const CHIMENEA = 72;
/** Alto de la sierra sobre la base del aserradero. */
const SIERRA = 24;
const APAGADO = 'rgba(24, 16, 10, 0.55)';
/** Tamaño inicial de cada nube. */
const ESCALA = {
  humo: 0.5,
  humoNegro: 0.9,
  aserrin: 1,
} as const satisfies Record<Clase, number>;

export function prepararSenales(escena: Phaser.Scene): void {
  for (const [clave, color] of Object.values(HUMOS)) {
    if (escena.textures.exists(clave)) continue;
    const lado = 24;
    const textura = escena.textures.createCanvas(clave, lado, lado);
    if (!textura) continue;
    const pincel = textura.context;
    const difuso = pincel.createRadialGradient(lado / 2, lado / 2, 0, lado / 2, lado / 2, lado / 2);
    difuso.addColorStop(0, `rgba(${color}, 1)`);
    difuso.addColorStop(1, `rgba(${color}, 0)`);
    pincel.fillStyle = difuso;
    pincel.fillRect(0, 0, lado, lado);
    textura.refresh();
  }
}

/** Copia oscurecida de la imagen de un edificio. Se hace una sola vez. */
function oscurecer(escena: Phaser.Scene, original: string): string {
  const clave = `${original}-danado`;
  if (escena.textures.exists(clave)) return clave;
  const imagen = escena.textures.get(original).getSourceImage() as HTMLImageElement;
  const textura = escena.textures.createCanvas(clave, imagen.width, imagen.height);
  if (!textura) return original;
  const pincel = textura.context;
  pincel.drawImage(imagen, 0, 0);
  // Solo donde hay dibujo
  pincel.globalCompositeOperation = 'source-atop';
  pincel.fillStyle = APAGADO;
  pincel.fillRect(0, 0, imagen.width, imagen.height);
  textura.refresh();
  return clave;
}

/**
 * Muestra si un edificio trabaja o está dañado. Avanza solo con el tiempo que recibe:
 * con el juego en pausa recibe 0 y todo queda quieto.
 */
export class Senales {
  private particulas: Particula[] = [];
  private falta = 0;
  private danado = false;
  /** Textura del edificio en buen estado. */
  private readonly sano: string;
  private martillo: Phaser.GameObjects.Container | null = null;

  constructor(
    private readonly escena: Phaser.Scene,
    private readonly edificio: Phaser.GameObjects.Image,
    private readonly tipo: TipoEdificio,
  ) {
    prepararSenales(escena);
    this.sano = edificio.texture.key;
  }

  danar(danado: boolean): void {
    if (danado === this.danado) return;
    this.danado = danado;
    this.falta = 0;
    this.martillo?.destroy();
    this.martillo = null;
    if (danado) {
      this.edificio.setTexture(oscurecer(this.escena, this.sano));
      this.martillo = dibujarMartillo(this.escena, this.edificio.x, this.edificio.y - 38);
    } else this.edificio.setTexture(this.sano);
  }

  avanzar(delta: number): void {
    if (delta <= 0) return;
    const clase = this.clase();
    if (clase) {
      this.falta -= delta;
      if (this.falta <= 0) {
        const { cada, por } = CLASES[clase];
        this.falta = cada * Phaser.Math.FloatBetween(0.8, 1.2);
        for (let i = 0; i < por; i++) this.soltar(clase);
      }
    }
    const segundos = delta / 1000;
    for (const p of this.particulas) {
      const { dura, opacidad } = CLASES[p.clase];
      p.vida += delta;
      if (p.clase === 'aserrin') p.vy += GRAVEDAD * segundos;
      p.dibujo.x += p.vx * segundos;
      p.dibujo.y += p.vy * segundos;
      const parte = Math.min(1, p.vida / dura);
      p.dibujo.setAlpha(opacidad * (1 - parte));
      if (p.clase !== 'aserrin') p.dibujo.setScale(ESCALA[p.clase] + parte);
      if (parte === 1) p.dibujo.destroy();
    }
    this.particulas = this.particulas.filter((p) => p.dibujo.active);
  }

  destruir(): void {
    for (const p of this.particulas) p.dibujo.destroy();
    this.particulas = [];
    this.martillo?.destroy();
  }

  private clase(): Clase | null {
    if (this.danado) return 'humoNegro';
    if (this.tipo === 'armeria') return 'humo';
    return this.tipo === 'aserradero' ? 'aserrin' : null;
  }

  private soltar(clase: Clase): void {
    const { x, y: base, width, height, depth } = this.edificio;
    const entre = Phaser.Math.FloatBetween;
    if (clase === 'aserrin') {
      const dibujo = this.escena.add.rectangle(x + entre(-8, 8), base - SIERRA, 3, 3, 0xe8c98a);
      this.particulas.push({
        dibujo: dibujo.setDepth(depth),
        clase,
        vida: 0,
        vx: entre(-32, 32),
        vy: entre(-55, -20),
      });
      return;
    }
    const negro = clase === 'humoNegro';
    const desde = negro
      ? { x: x + entre(-14, 14), y: base - height * 0.7 }
      : { x: x - width / 2 + CHIMENEA, y: base - height };
    const dibujo = this.escena.add
      .image(desde.x, desde.y, HUMOS[clase][0])
      .setScale(ESCALA[clase])
      .setAlpha(CLASES[clase].opacidad)
      .setDepth(depth);
    this.particulas.push({
      dibujo,
      clase,
      vida: 0,
      vx: entre(1, 7),
      vy: negro ? -30 : -20,
    });
  }
}

/** Martillo dibujado por código, sobre un redondel para que se lea en cualquier fondo. */
function dibujarMartillo(escena: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Container {
  const redondel = escena.add.circle(0, 0, 24, COLOR.papel).setStrokeStyle(3, COLOR.tinta);
  const mango = escena.add.rectangle(0, 5, 6, 26, 0x8a5a2b).setStrokeStyle(1.5, COLOR.tinta);
  const cabeza = escena.add.rectangle(0, -9, 24, 11, 0x6f7377).setStrokeStyle(2, COLOR.tinta);
  const herramienta = escena.add.container(0, 0, [mango, cabeza]).setAngle(35);
  return escena.add.container(x, y, [redondel, herramienta]).setDepth(PROFUNDIDAD.marcas);
}
