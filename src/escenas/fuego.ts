import * as Phaser from 'phaser';
import type { Punto } from '../sim/tipos';
import { PROFUNDIDAD } from '../ui/estilo';
import { HUMO_NEGRO, prepararSenales } from './senales';

const VIDA_LLAMA = 620;
const HUMO = { cada: 90, vida: 1900 } as const;
const LLAMA = 'llama';

interface Particula {
  readonly imagen: Phaser.GameObjects.Image;
  readonly dura: number;
  readonly subida: number;
  vida: number;
}

export interface ZonaDeFuego extends Punto {
  readonly ancho: number;
  readonly alto: number;
}

export class Fuego {
  static readonly vidaDeLaLlama = VIDA_LLAMA;
  private particulas: Particula[] = [];
  private faltaLlama = 0;
  private faltaHumo = 0;

  constructor(
    private readonly escena: Phaser.Scene,
    private readonly zona: ZonaDeFuego,
    private readonly msEntreLlamas: number,
  ) {
    prepararSenales(escena);
    prepararLlama(escena);
  }

  get apagado(): boolean {
    return this.particulas.length === 0;
  }

  encender(delta: number, extension = 1): void {
    const { x, y, ancho, alto } = this.zona;
    const entre = Phaser.Math.FloatBetween;
    const lugar = () => ({ x: x + ancho / 2 + entre(-0.5, 0.5) * ancho * extension, y: y + entre(0, alto) });
    for (this.faltaLlama -= delta; this.faltaLlama <= 0; this.faltaLlama += this.msEntreLlamas) {
      this.soltar(LLAMA, lugar(), { dura: VIDA_LLAMA, subida: entre(50, 110), escala: entre(0.6, 1.9) });
    }
    for (this.faltaHumo -= delta; this.faltaHumo <= 0; this.faltaHumo += HUMO.cada) {
      const en = lugar();
      this.soltar(HUMO_NEGRO, { x: en.x, y: en.y - 30 }, { dura: HUMO.vida, subida: entre(45, 80), escala: entre(1.4, 2.6) });
    }
  }

  avanzar(delta: number): void {
    for (const p of this.particulas) {
      p.vida += delta;
      p.imagen.y -= (p.subida * delta) / 1000;
      p.imagen.setAlpha(0.9 * Math.max(0, 1 - p.vida / p.dura));
      if (p.vida >= p.dura) p.imagen.destroy();
    }
    this.particulas = this.particulas.filter((p) => p.vida < p.dura);
  }

  private soltar(clave: string, { x, y }: Punto, o: { dura: number; subida: number; escala: number }): void {
    const imagen = this.escena.add.image(x, y, clave).setScale(o.escala).setDepth(PROFUNDIDAD.marcas);
    if (clave === LLAMA) imagen.setBlendMode(Phaser.BlendModes.ADD);
    this.particulas.push({ imagen, dura: o.dura, subida: o.subida, vida: 0 });
  }
}

export function dibujarLlama(escena: Phaser.Scene, { x, y }: Punto): Phaser.GameObjects.Image {
  prepararLlama(escena);
  return escena.add.image(x, y, LLAMA).setScale(1.3);
}

function prepararLlama(escena: Phaser.Scene): void {
  if (escena.textures.exists(LLAMA)) return;
  const [ancho, alto] = [26, 40];
  const textura = escena.textures.createCanvas(LLAMA, ancho, alto);
  if (!textura) return;
  const pincel = textura.context;
  const color = pincel.createRadialGradient(ancho / 2, alto * 0.7, 1, ancho / 2, alto * 0.6, alto * 0.55);
  color.addColorStop(0, 'rgba(255, 244, 190, 1)');
  color.addColorStop(0.35, 'rgba(255, 184, 60, 0.95)');
  color.addColorStop(0.7, 'rgba(226, 84, 24, 0.75)');
  color.addColorStop(1, 'rgba(150, 30, 10, 0)');
  pincel.fillStyle = color;
  pincel.beginPath();
  pincel.moveTo(ancho / 2, 0);
  pincel.quadraticCurveTo(ancho, alto * 0.5, ancho * 0.85, alto * 0.8);
  pincel.quadraticCurveTo(ancho / 2, alto * 1.15, ancho * 0.15, alto * 0.8);
  pincel.quadraticCurveTo(0, alto * 0.5, ancho / 2, 0);
  pincel.fill();
  textura.refresh();
}
