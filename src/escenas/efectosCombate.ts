import * as Phaser from 'phaser';
import { EFECTOS } from '../datos/efectos';
import type { EventoMision } from '../sim/mision';
import type { Punto } from '../sim/tipos';
import { COLOR, PROFUNDIDAD } from '../ui/estilo';
import type { Caminante } from './caminante';
import { HUMO_POLVORA, prepararSenales } from './senales';
import { puntaDelArma } from './sprites';
import { vistaHacia } from './vistas';

type Canonazo = Extract<EventoMision, { tipo: 'canonazo' }>;
type Ataque = Extract<EventoMision, { tipo: 'disparo' | 'golpe' }>;

interface Impulso {
  readonly rumbo: Punto;
  readonly px: number;
  readonly ida: number;
  readonly vuelta: number;
  readonly pose: number;
  vida: number;
}

interface Brillo {
  readonly en: Punto;
  readonly ms: number;
  readonly radio: number;
  vida: number;
}

interface Bala {
  readonly desde: Punto;
  readonly hasta: Punto;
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
  private brillos: Brillo[] = [];
  private balas: Bala[] = [];
  private nubes: Nube[] = [];

  constructor(
    private readonly escena: Phaser.Scene,
    private readonly marcas: Phaser.GameObjects.Graphics,
  ) {
    prepararSenales(escena);
  }

  atacar({ tipo, id, desde, hasta }: Ataque, soldado: Caminante): void {
    const largo = Math.max(1, Phaser.Math.Distance.BetweenPoints(desde, hasta));
    const rumbo = { x: (hasta.x - desde.x) / largo, y: (hasta.y - desde.y) / largo };
    const conLanza = soldado.unidad === 'miliciano' || soldado.unidad === 'miliciano_paraguayo';
    const golpe = conLanza ? EFECTOS.lanzazo : EFECTOS.bayoneta;
    const impulso = tipo === 'disparo' ? EFECTOS.retroceso : golpe;
    const pose = tipo === 'disparo' ? EFECTOS.msPoseTrasDisparo : impulso.ida + impulso.vuelta;
    this.impulsos.set(id, { rumbo, ...impulso, pose, vida: 0 });

    const { x, y } = soldado.dibujo;
    const punta = puntaDelArma(soldado.sprite, vistaHacia(rumbo.x, rumbo.y) ?? 'sur') ?? {
      x: rumbo.x * EFECTOS.boca,
      y: rumbo.y * EFECTOS.boca - EFECTOS.altoDelArma,
    };
    const en = { x: x + punta.x, y: y + punta.y };
    if (tipo === 'disparo') {
      this.brillos.push({ en, ...EFECTOS.fogonazo, vida: 0 });
      this.humear(en, rumbo);
      const pecho = { x: hasta.x + x - desde.x, y: hasta.y + y - desde.y - EFECTOS.altoDelArma };
      this.balas.push({ desde: en, hasta: pecho, vida: 0 });
      this.brillos.push({ en: pecho, ms: EFECTOS.destello.ms, radio: EFECTOS.bala.impacto, vida: -EFECTOS.bala.ms });
    } else if (conLanza) {
      const alPegar = { x: en.x + rumbo.x * golpe.px, y: en.y + rumbo.y * golpe.px };
      this.brillos.push({ en: alPegar, ...EFECTOS.destello, vida: -golpe.ida });
    }
  }

  tirarCanon({ hasta }: Canonazo, canon: Punto): void {
    const { vuelo, boca, estallido, nubes } = EFECTOS.canonazo;
    const largo = Math.max(1, Phaser.Math.Distance.BetweenPoints(canon, hasta));
    const rumbo = { x: (hasta.x - canon.x) / largo, y: (hasta.y - canon.y) / largo };
    this.brillos.push({ en: canon, ms: EFECTOS.fogonazo.ms, radio: boca, vida: 0 });
    this.humear(canon, rumbo);
    this.brillos.push({ en: hasta, ...estallido, vida: -vuelo });
    for (let i = 0; i < nubes; i++) {
      const angulo = (i / nubes) * Math.PI * 2;
      const hacia = { x: Math.cos(angulo), y: Math.sin(angulo) };
      const lejos = estallido.radio * 0.5;
      this.soltarNube({ x: hasta.x + hacia.x * lejos, y: hasta.y + hacia.y * lejos }, hacia.x * EFECTOS.humo.empuje);
    }
  }

  rumboDeAtaque(id: number): Punto | null {
    return this.impulsos.get(id)?.rumbo ?? null;
  }

  desvio(id: number): Punto {
    const impulso = this.impulsos.get(id);
    if (!impulso) return QUIETO;
    const { rumbo, px, ida, vuelta, vida } = impulso;
    const parte = vida < ida ? vida / ida : Math.max(0, 1 - (vida - ida) / vuelta);
    const cuanto = px * Math.sin((parte * Math.PI) / 2);
    return { x: rumbo.x * cuanto, y: rumbo.y * cuanto };
  }

  avanzar(delta: number): void {
    for (const [id, impulso] of this.impulsos) {
      impulso.vida += delta;
      if (impulso.vida >= impulso.pose) this.impulsos.delete(id);
    }
    for (const b of this.brillos) {
      b.vida += delta;
      if (b.vida < 0 || b.vida >= b.ms) continue;
      const parte = 1 - b.vida / b.ms;
      this.marcas.fillStyle(COLOR.fogonazo, 0.9 * parte).fillCircle(b.en.x, b.en.y, b.radio * parte);
      this.marcas.fillStyle(COLOR.fogonazoCentro, parte).fillCircle(b.en.x, b.en.y, b.radio * 0.5 * parte);
    }
    this.brillos = this.brillos.filter((b) => b.vida < b.ms);
    this.dibujarBalas(delta);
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

  private dibujarBalas(delta: number): void {
    const { ms, largo, grosor } = EFECTOS.bala;
    for (const b of this.balas) {
      b.vida += delta;
      const tramo = new Phaser.Geom.Line(b.desde.x, b.desde.y, b.hasta.x, b.hasta.y);
      const punta = Math.min(1, b.vida / ms);
      const cola = tramo.getPoint(Math.max(0, punta - largo / Math.max(1, Phaser.Geom.Line.Length(tramo))));
      const { x, y } = tramo.getPoint(punta);
      this.marcas.lineStyle(grosor + 4, COLOR.tinta, 0.7).lineBetween(cola.x, cola.y, x, y);
      this.marcas.lineStyle(grosor, COLOR.fogonazoCentro).lineBetween(cola.x, cola.y, x, y);
    }
    this.balas = this.balas.filter((b) => b.vida < ms);
  }

  private humear({ x, y }: Punto, rumbo: Punto): void {
    const { nubes, empuje } = EFECTOS.humo;
    for (let i = 0; i < nubes; i++) {
      const en = { x: x + rumbo.x * i * 5, y: y + rumbo.y * i * 5 + Phaser.Math.FloatBetween(-4, 4) };
      this.soltarNube(en, rumbo.x * empuje * (0.6 + i * 0.4));
    }
  }

  private soltarNube({ x, y }: Punto, vx: number): void {
    const { desde, opacidad } = EFECTOS.humo;
    const imagen = this.escena.add
      .image(x, y, HUMO_POLVORA)
      .setScale(desde)
      .setAlpha(opacidad)
      .setDepth(PROFUNDIDAD.marcas);
    this.nubes.push({ imagen, vx, vida: 0 });
  }
}
