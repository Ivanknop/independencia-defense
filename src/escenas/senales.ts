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

const EMISION = {
  humo: { cada: 420, por: 1, dura: 2200, opacidad: 0.5 },
  aserrin: { cada: 2400, por: 7, dura: 650, opacidad: 0.9 },
  humoNegro: { cada: 200, por: 1, dura: 1900, opacidad: 0.85 },
} as const satisfies Record<Clase, object>;

/** El tinte de Phaser solo anda en WebGL; en Canvas el color tiene que venir en la textura. */
const HUMOS = { humo: ['humo-gris', '140, 140, 140'], humoNegro: ['humo-negro', '28, 24, 21'], polvora: ['humo-polvora', '245, 243, 236'] } as const;
export const HUMO_NEGRO = HUMOS.humoNegro[0];
export const HUMO_POLVORA = HUMOS.polvora[0];
const GRAVEDAD = 150;
const CHIMENEA_DESDE_IZQUIERDA = 72;
const ALTURA_SIERRA = 24;
const VELO_DANADO = 'rgba(24, 16, 10, 0.55)';
const ESCALA_INICIAL = {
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
    if (clave === HUMO_POLVORA) difuso.addColorStop(0.55, `rgba(${color}, 0.85)`);
    difuso.addColorStop(1, `rgba(${color}, 0)`);
    pincel.fillStyle = difuso;
    pincel.fillRect(0, 0, lado, lado);
    textura.refresh();
  }
}

function oscurecer(escena: Phaser.Scene, original: string): string {
  const clave = `${original}-danado`;
  if (escena.textures.exists(clave)) return clave;
  const imagen = escena.textures.get(original).getSourceImage() as HTMLImageElement;
  const textura = escena.textures.createCanvas(clave, imagen.width, imagen.height);
  if (!textura) return original;
  const pincel = textura.context;
  pincel.drawImage(imagen, 0, 0);
  pincel.globalCompositeOperation = 'source-atop';
  pincel.fillStyle = VELO_DANADO;
  pincel.fillRect(0, 0, imagen.width, imagen.height);
  textura.refresh();
  return clave;
}

export class Senales {
  private particulas: Particula[] = [];
  private falta = 0;
  private danado = false;
  private readonly texturaSana: string;
  private martillo: Phaser.GameObjects.Container | null = null;

  constructor(
    private readonly escena: Phaser.Scene,
    private readonly edificio: Phaser.GameObjects.Image,
    private readonly tipo: TipoEdificio,
  ) {
    prepararSenales(escena);
    this.texturaSana = edificio.texture.key;
  }

  danar(danado: boolean): void {
    if (danado === this.danado) return;
    this.danado = danado;
    this.falta = 0;
    this.martillo?.destroy();
    this.martillo = null;
    if (danado) {
      this.edificio.setTexture(oscurecer(this.escena, this.texturaSana));
      this.martillo = dibujarMartillo(this.escena, this.edificio.x, this.edificio.y - 38);
    } else this.edificio.setTexture(this.texturaSana);
  }

  avanzar(delta: number): void {
    if (delta <= 0) return;
    const clase = this.clase();
    if (clase) {
      this.falta -= delta;
      if (this.falta <= 0) {
        const { cada, por } = EMISION[clase];
        this.falta = cada * Phaser.Math.FloatBetween(0.8, 1.2);
        for (let i = 0; i < por; i++) this.soltar(clase);
      }
    }
    const segundos = delta / 1000;
    for (const p of this.particulas) {
      const { dura, opacidad } = EMISION[p.clase];
      p.vida += delta;
      if (p.clase === 'aserrin') p.vy += GRAVEDAD * segundos;
      p.dibujo.x += p.vx * segundos;
      p.dibujo.y += p.vy * segundos;
      const parte = Math.min(1, p.vida / dura);
      p.dibujo.setAlpha(opacidad * (1 - parte));
      if (p.clase !== 'aserrin') p.dibujo.setScale(ESCALA_INICIAL[p.clase] + parte);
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
      const dibujo = this.escena.add.rectangle(x + entre(-8, 8), base - ALTURA_SIERRA, 3, 3, 0xe8c98a);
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
      : { x: x - width / 2 + CHIMENEA_DESDE_IZQUIERDA, y: base - height };
    const dibujo = this.escena.add
      .image(desde.x, desde.y, HUMOS[clase][0])
      .setScale(ESCALA_INICIAL[clase])
      .setAlpha(EMISION[clase].opacidad)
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

export function dibujarMartillo(escena: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Container {
  const redondel = escena.add.circle(0, 0, 24, COLOR.papel).setStrokeStyle(3, COLOR.tinta);
  const mango = escena.add.rectangle(0, 5, 6, 26, 0x8a5a2b).setStrokeStyle(1.5, COLOR.tinta);
  const cabeza = escena.add.rectangle(0, -9, 24, 11, 0x6f7377).setStrokeStyle(2, COLOR.tinta);
  const herramienta = escena.add.container(0, 0, [mango, cabeza]).setAngle(35);
  return escena.add.container(x, y, [redondel, herramienta]).setDepth(PROFUNDIDAD.marcas);
}
