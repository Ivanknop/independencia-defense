import type * as Phaser from 'phaser';
import { TAMANO_COMUN, type Tamano } from '../datos/mapas/mapa';
import type { IdSuceso } from '../sim/tipos';
import { COLOR, PROFUNDIDAD } from '../ui/estilo';

interface Aspecto {
  /** En una pantalla: un mapa más grande lleva más, en proporción. */
  readonly cuantos: number;
  readonly pxPorSegundo: number;
  readonly velo: { readonly color: number; readonly alfa: number };
  readonly trazo: { readonly color: number; readonly alfa: number; readonly grosor: number; readonly largo: number };
  readonly aleteo: number;
}

const ASPECTOS: Record<IdSuceso, Aspecto> = {
  viento: {
    cuantos: 70,
    pxPorSegundo: 620,
    velo: { color: COLOR.camino, alfa: 0.3 },
    trazo: { color: COLOR.papel, alfa: 0.55, grosor: 3, largo: 90 },
    aleteo: 6,
  },
  langostas: {
    cuantos: 260,
    pxPorSegundo: 260,
    velo: { color: COLOR.tinta, alfa: 0.16 },
    trazo: { color: COLOR.tinta, alfa: 0.75, grosor: 4, largo: 9 },
    aleteo: 26,
  },
};
const MS_DE_ENTRADA = 900;
const DORADO = 0.618;

export class VeloDeSuceso {
  private readonly lapiz: Phaser.GameObjects.Graphics;
  private ultimo: IdSuceso | null = null;
  private fuerza = 0;
  private segundos = 0;

  constructor(
    escena: Phaser.Scene,
    private readonly mapa: Tamano,
  ) {
    this.lapiz = escena.add.graphics().setDepth(PROFUNDIDAD.lluvia);
  }

  avanzar(suceso: IdSuceso | null, delta: number): void {
    if (suceso) this.ultimo = suceso;
    this.segundos += delta / 1000;
    this.fuerza = Math.min(1, Math.max(0, this.fuerza + (suceso ? delta : -delta) / MS_DE_ENTRADA));
    this.lapiz.clear();
    if (!this.ultimo || this.fuerza === 0) return;
    const { cuantos, pxPorSegundo, velo, trazo, aleteo } = ASPECTOS[this.ultimo];
    const { ancho: width, alto: height } = this.mapa;
    const veces = (width * height) / (TAMANO_COMUN.ancho * TAMANO_COMUN.alto);
    this.lapiz.fillStyle(velo.color, velo.alfa * this.fuerza).fillRect(0, 0, width, height);
    this.lapiz.lineStyle(trazo.grosor, trazo.color, trazo.alfa * this.fuerza);
    const recorrido = width + trazo.largo * 2;
    for (let i = 0; i < cuantos * veces; i++) {
      const ritmo = 0.7 + ((i * DORADO) % 1) * 0.6;
      const x = ((i * DORADO * recorrido + this.segundos * pxPorSegundo * ritmo) % recorrido) - trazo.largo;
      const y = ((i * 97.3) % height) + Math.sin(this.segundos * 5 * ritmo + i) * aleteo;
      this.lapiz.lineBetween(x, y, x + trazo.largo, y + ((i % 3) - 1) * 3);
    }
  }
}
