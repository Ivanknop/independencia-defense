import * as Phaser from 'phaser';
import { PIES_BAJO_CAMINO } from '../datos/ajustes';
import { EFECTOS } from '../datos/efectos';
import type { EventoMision } from '../sim/mision';
import type { Punto } from '../sim/tipos';
import { COLOR, PROFUNDIDAD } from '../ui/estilo';
import { HUMO_POLVORA, prepararSenales } from './senales';

type Ataque = Extract<EventoMision, { tipo: 'disparo' | 'golpe' }>;

interface Impulso {
  readonly rumbo: Punto;
  readonly px: number;
  readonly dura: number;
  vida: number;
}

interface Nube {
  readonly imagen: Phaser.GameObjects.Image;
  readonly vx: number;
  vida: number;
}

const QUIETO: Punto = { x: 0, y: 0 };

export class EfectosCombate {
  private readonly impulsos = new Map<number, Impulso>();
  private fogonazos: { en: Punto; vida: number }[] = [];
  private nubes: Nube[] = [];

  constructor(
    private readonly escena: Phaser.Scene,
    private readonly marcas: Phaser.GameObjects.Graphics,
  ) {
    prepararSenales(escena);
  }

  atacar({ tipo, id, desde, hasta }: Ataque): void {
    const largo = Math.max(1, Phaser.Math.Distance.BetweenPoints(desde, hasta));
    const rumbo = { x: (hasta.x - desde.x) / largo, y: (hasta.y - desde.y) / largo };
    const { px, ms } = tipo === 'disparo' ? EFECTOS.retroceso : EFECTOS.golpe;
    this.impulsos.set(id, { rumbo, px: tipo === 'disparo' ? -px : px, dura: ms, vida: 0 });
    if (tipo === 'golpe') return;
    const boca = {
      x: desde.x + rumbo.x * EFECTOS.boca,
      y: desde.y + PIES_BAJO_CAMINO - EFECTOS.altoDelArma + rumbo.y * EFECTOS.boca,
    };
    this.fogonazos.push({ en: boca, vida: 0 });
    this.humear(boca, rumbo);
  }

  ataca(id: number): boolean {
    return this.impulsos.has(id);
  }

  desvio(id: number): Punto {
    const impulso = this.impulsos.get(id);
    if (!impulso) return QUIETO;
    const cuanto = impulso.px * Math.sin((impulso.vida / impulso.dura) * Math.PI);
    return { x: impulso.rumbo.x * cuanto, y: impulso.rumbo.y * cuanto };
  }

  avanzar(delta: number): void {
    for (const [id, impulso] of this.impulsos) {
      impulso.vida += delta;
      if (impulso.vida >= impulso.dura) this.impulsos.delete(id);
    }
    for (const f of this.fogonazos) {
      const parte = 1 - f.vida / EFECTOS.fogonazo.ms;
      this.marcas.fillStyle(COLOR.fogonazo, 0.9 * parte).fillCircle(f.en.x, f.en.y, EFECTOS.fogonazo.radio * parte);
      this.marcas.fillStyle(COLOR.fogonazoCentro, parte).fillCircle(f.en.x, f.en.y, EFECTOS.fogonazo.radio * 0.5 * parte);
      f.vida += delta;
    }
    this.fogonazos = this.fogonazos.filter((f) => f.vida < EFECTOS.fogonazo.ms);
    const { ms, subida, desde, hasta, opacidad } = EFECTOS.humo;
    for (const n of this.nubes) {
      n.vida += delta;
      const parte = Math.min(1, n.vida / ms);
      n.imagen.x += (n.vx * (1 - parte) * delta) / 1000;
      n.imagen.y -= (subida * delta) / 1000;
      n.imagen.setScale(Phaser.Math.Linear(desde, hasta, parte)).setAlpha(opacidad * (1 - parte));
      if (parte === 1) n.imagen.destroy();
    }
    this.nubes = this.nubes.filter((n) => n.vida < ms);
  }

  private humear({ x, y }: Punto, rumbo: Punto): void {
    const { nubes, desde, empuje, opacidad } = EFECTOS.humo;
    for (let i = 0; i < nubes; i++) {
      const imagen = this.escena.add
        .image(x + rumbo.x * i * 5, y + rumbo.y * i * 5 + Phaser.Math.FloatBetween(-4, 4), HUMO_POLVORA)
        .setScale(desde)
        .setAlpha(opacidad)
        .setDepth(PROFUNDIDAD.marcas);
      this.nubes.push({ imagen, vx: rumbo.x * empuje * (0.6 + i * 0.4), vida: 0 });
    }
  }
}
