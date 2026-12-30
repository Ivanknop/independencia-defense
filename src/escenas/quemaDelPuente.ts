import * as Phaser from 'phaser';
import type { DefQuema, Nivel } from '../datos/batallas/nivel';
import { tamanoDe } from '../datos/mapas/mapa';
import { PIES_BAJO_CAMINO } from '../datos/ajustes';
import { Recorrido, type Tramo } from '../sim/recorrido';
import type { Punto } from '../sim/tipos';
import { PROFUNDIDAD } from '../ui/estilo';
import type { Caminante } from './caminante';
import { claveDecorado } from './decorado';
import { dibujarSombra } from './figuras';
import { Fuego } from './fuego';

const PX_POR_SEGUNDO = 120;
const PX_DE_DESVANECIDO = 60;
const FUEGO = { dura: 2000, ceniza: 900, cada: 9 } as const;

interface Marcha {
  readonly caminante: Caminante;
  readonly puntos: Punto[];
  readonly porElPuente: boolean;
  x: number;
  y: number;
}

export interface Retirado extends Punto {
  readonly caminante: Caminante;
}

export class QuemaDelPuente {
  private readonly marchas: Marcha[];
  private readonly quemado: Phaser.GameObjects.Image;
  private readonly fuego: Fuego;
  private readonly orilla: number;
  private ardiendo = 0;
  private termino = false;

  constructor(
    escena: Phaser.Scene,
    nivel: Nivel,
    private readonly def: DefQuema,
    retirados: readonly Retirado[],
    private readonly alTerminar: () => void,
  ) {
    this.orilla = tamanoDe(nivel).ancho;
    this.fuego = new Fuego(escena, def.fuego, FUEGO.cada);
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
    this.fuego.avanzar(delta);
    if (this.termino || this.alguienEnElPuente()) return;
    this.ardiendo += delta;
    this.quemado.setAlpha(Phaser.Math.Clamp((this.ardiendo - FUEGO.ceniza) / (FUEGO.dura - FUEGO.ceniza), 0, 1));
    if (this.ardiendo <= FUEGO.dura) this.fuego.encender(delta, Math.min(1, this.ardiendo / (FUEGO.dura * 0.4)));
    if (this.ardiendo < FUEGO.dura + Fuego.vidaDeLaLlama) return;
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
    const alfa = Phaser.Math.Clamp((this.orilla - m.x) / PX_DE_DESVANECIDO, 0, 1);
    m.caminante.dibujo.setAlpha(alfa);
    if (alfa > 0) dibujarSombra(sombras, m.x, pies, alfa);
    if (paso === falta) m.puntos.shift();
  }
}

function caminoHastaLaSalida(recorrido: Recorrido, desde: Tramo): Punto[] {
  const puntos: Punto[] = [];
  for (let tramo: Tramo | null = desde; tramo; tramo = recorrido.unicaSalida(tramo.hasta)) puntos.push(tramo.fin);
  return puntos;
}
