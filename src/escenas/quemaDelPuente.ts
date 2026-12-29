import * as Phaser from 'phaser';
import type { DefQuema, Nivel } from '../datos/batallas/nivel';
import { PIES_BAJO_CAMINO } from '../datos/ajustes';
import { Recorrido, type Tramo } from '../sim/recorrido';
import type { Punto } from '../sim/tipos';
import { PROFUNDIDAD } from '../ui/estilo';
import type { Caminante } from './caminante';
import { claveDecorado } from './decorado';
import { dibujarSombra } from './figuras';
import { HUMO_NEGRO, prepararSenales } from './senales';

const PX_POR_SEGUNDO = 120;
const PX_DE_DESVANECIDO = 60;
const FUEGO = { dura: 2000, ceniza: 900, cada: 9, vida: 620 } as const;
const HUMO = { cada: 90, vida: 1900 } as const;
const LLAMA = 'llama';

interface Marcha {
  readonly caminante: Caminante;
  readonly puntos: Punto[];
  readonly porElPuente: boolean;
  x: number;
  y: number;
}

interface Particula {
  readonly imagen: Phaser.GameObjects.Image;
  readonly dura: number;
  readonly subida: number;
  vida: number;
}

export interface Retirado extends Punto {
  readonly caminante: Caminante;
}

export class QuemaDelPuente {
  private readonly marchas: Marcha[];
  private readonly quemado: Phaser.GameObjects.Image;
  private particulas: Particula[] = [];
  private ardiendo = 0;
  private faltaLlama = 0;
  private faltaHumo = 0;
  private termino = false;

  constructor(
    private readonly escena: Phaser.Scene,
    nivel: Nivel,
    private readonly def: DefQuema,
    retirados: readonly Retirado[],
    private readonly alTerminar: () => void,
  ) {
    prepararSenales(escena);
    prepararLlama(escena);
    const recorrido = new Recorrido(nivel);
    this.marchas = retirados.map(({ caminante, x, y }) => {
      const puntos = caminoHastaLaSalida(recorrido, recorrido.ubicarMasCercano({ x, y }).tramo);
      return { caminante, puntos, x, y, porElPuente: Math.abs(y - def.caminoY) < PIES_BAJO_CAMINO * 2 };
    });
    const { imagen, x, y } = def.quemado;
    this.quemado = escena.add.image(x, y, claveDecorado(nivel, imagen)).setOrigin(0).setDepth(PROFUNDIDAD.mapa).setAlpha(0);
  }

  avanzar(delta: number, ahora: number, sombras: Phaser.GameObjects.Graphics): void {
    for (const marcha of this.marchas) this.marchar(marcha, delta, ahora, sombras);
    this.moverParticulas(delta);
    if (this.termino || this.alguienEnElPuente()) return;
    this.ardiendo += delta;
    this.quemado.setAlpha(Phaser.Math.Clamp((this.ardiendo - FUEGO.ceniza) / (FUEGO.dura - FUEGO.ceniza), 0, 1));
    this.encender(delta);
    if (this.ardiendo < FUEGO.dura + FUEGO.vida) return;
    this.termino = true;
    this.alTerminar();
  }

  private alguienEnElPuente(): boolean {
    const { x, ancho } = this.def.fuego;
    return this.marchas.some((m) => m.porElPuente && m.x < x + ancho);
  }

  private marchar(m: Marcha, delta: number, ahora: number, sombras: Phaser.GameObjects.Graphics): void {
    const destino = m.puntos[0];
    if (!destino) return;
    const falta = Phaser.Math.Distance.BetweenPoints(m, destino);
    const paso = Math.min(falta, (PX_POR_SEGUNDO * delta) / 1000);
    const avance = falta > 0 ? { x: ((destino.x - m.x) * paso) / falta, y: ((destino.y - m.y) * paso) / falta } : null;
    m.x += avance?.x ?? 0;
    m.y += avance?.y ?? 0;
    const pies = m.y + PIES_BAJO_CAMINO;
    m.caminante.mover({ x: m.x, pies, avance, miraQuieto: { x: 1, y: 0 }, ahoraMs: ahora });
    const alfa = Phaser.Math.Clamp((this.escena.scale.width - m.x) / PX_DE_DESVANECIDO, 0, 1);
    m.caminante.dibujo.setAlpha(alfa);
    if (alfa > 0) dibujarSombra(sombras, m.x, pies, alfa);
    if (paso === falta) m.puntos.shift();
  }

  private encender(delta: number): void {
    if (this.ardiendo > FUEGO.dura) return;
    const { x, y, ancho, alto } = this.def.fuego;
    const entre = Phaser.Math.FloatBetween;
    const extension = Math.min(1, this.ardiendo / (FUEGO.dura * 0.4));
    const lugar = () => ({
      x: x + ancho / 2 + entre(-0.5, 0.5) * ancho * extension,
      y: y + entre(0, alto),
    });
    for (this.faltaLlama -= delta; this.faltaLlama <= 0; this.faltaLlama += FUEGO.cada) {
      this.soltar(LLAMA, lugar(), { dura: FUEGO.vida, subida: entre(50, 110), escala: entre(0.6, 1.9) });
    }
    for (this.faltaHumo -= delta; this.faltaHumo <= 0; this.faltaHumo += HUMO.cada) {
      const en = lugar();
      this.soltar(HUMO_NEGRO, { x: en.x, y: en.y - 30 }, { dura: HUMO.vida, subida: entre(45, 80), escala: entre(1.4, 2.6) });
    }
  }

  private soltar(clave: string, { x, y }: Punto, o: { dura: number; subida: number; escala: number }): void {
    const imagen = this.escena.add.image(x, y, clave).setScale(o.escala).setDepth(PROFUNDIDAD.marcas);
    if (clave === LLAMA) imagen.setBlendMode(Phaser.BlendModes.ADD);
    this.particulas.push({ imagen, dura: o.dura, subida: o.subida, vida: 0 });
  }

  private moverParticulas(delta: number): void {
    for (const p of this.particulas) {
      p.vida += delta;
      p.imagen.y -= (p.subida * delta) / 1000;
      p.imagen.setAlpha(0.9 * Math.max(0, 1 - p.vida / p.dura));
      if (p.vida >= p.dura) p.imagen.destroy();
    }
    this.particulas = this.particulas.filter((p) => p.vida < p.dura);
  }
}

function caminoHastaLaSalida(recorrido: Recorrido, desde: Tramo): Punto[] {
  const puntos: Punto[] = [];
  for (let tramo: Tramo | null = desde; tramo; tramo = recorrido.unicaSalida(tramo.hasta)) puntos.push(tramo.fin);
  return puntos;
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
