import type * as Phaser from 'phaser';
import { PIES_BAJO_CAMINO } from '../datos/ajustes';
import type { Protegido } from '../sim/mision';
import type { Punto } from '../sim/tipos';
import { COLOR } from '../ui/estilo';
import { Caminante } from './caminante';
import { dibujarSombra, dibujarVida } from './figuras';
import { vistaHacia } from './vistas';

const CARRETA = { clave: 'carreta', archivo: 'assets/sprites/carreta.png', sombra: 74, pxPorBarquinazo: 14 } as const;

export function cargarCaravana(escena: Phaser.Scene): void {
  if (!escena.textures.exists(CARRETA.clave)) escena.load.image(CARRETA.clave, CARRETA.archivo);
}

interface Figura {
  readonly dibujo: Phaser.GameObjects.Image;
  readonly caminante: Caminante | null;
}

/** Los propios que cruzan el mapa sin pelear. */
export class Caravana {
  private readonly figuras = new Map<number, Figura>();

  constructor(
    private readonly escena: Phaser.Scene,
    private readonly suelo: Phaser.GameObjects.Graphics,
    private readonly marcas: Phaser.GameObjects.Graphics,
  ) {}

  dibujar(p: Protegido, { x, y }: Punto, ahora: number): void {
    const pies = y + PIES_BAJO_CAMINO;
    const { direccion } = p.tramo;
    const { dibujo, caminante } = this.figuras.get(p.id) ?? this.crear(p);
    if (caminante) {
      this.suelo.lineStyle(3, COLOR.vidaPropia).strokeEllipse(x, pies, 34, 13);
      dibujarSombra(this.suelo, x, pies);
      caminante.mover({ x, pies, avance: p.detenido ? null : direccion, miraQuieto: direccion, ahoraMs: ahora });
    } else {
      const barquinazo = p.detenido ? 0 : Math.abs(Math.sin((x + y) / CARRETA.pxPorBarquinazo)) * 2;
      this.suelo.fillStyle(COLOR.tinta, 0.28).fillEllipse(x, pies, CARRETA.sombra, 14);
      dibujo.setPosition(x, pies + 4 - barquinazo).setDepth(pies);
      if (Math.abs(direccion.x) > 0.2) dibujo.setFlipX(direccion.x < 0);
    }
    if (p.vida < p.vidaMaxima) dibujarVida(this.marcas, x, pies, p.vida / p.vidaMaxima, false);
  }

  /** Deja de seguirlo y devuelve el dibujo, para desvanecerlo. */
  soltar(id: number): Phaser.GameObjects.Image | null {
    const figura = this.figuras.get(id);
    this.figuras.delete(id);
    return figura?.dibujo ?? null;
  }

  private crear({ id, unidad, tramo }: Protegido): Figura {
    const caminante =
      unidad === 'carreta'
        ? null
        : new Caminante(this.escena, unidad, vistaHacia(tramo.direccion.x, tramo.direccion.y) ?? 'este', id);
    const figura = { caminante, dibujo: caminante?.dibujo ?? this.escena.add.image(0, 0, CARRETA.clave).setOrigin(0.5, 1) };
    this.figuras.set(id, figura);
    return figura;
  }
}
