import type * as Phaser from 'phaser';
import { PIES_BAJO_CAMINO } from '../datos/ajustes';
import type { VistaPropia } from '../datos/sprites';
import type { Protegido } from '../sim/mision';
import type { Punto } from '../sim/tipos';
import { COLOR } from '../ui/estilo';
import { Caminante } from './caminante';
import { dibujarSombra, dibujarVida } from './figuras';
import { vistaHacia, type Vista } from './vistas';

const CARRETA = { sombra: { este: 74, sur: 50, norte: 50 }, pxPorBarquinazo: 14 } as const;
const claveCarreta = (vista: VistaPropia) => `carreta-${vista}`;

export function cargarCaravana(escena: Phaser.Scene): void {
  for (const vista of ['sur', 'este', 'norte'] as const) {
    if (!escena.textures.exists(claveCarreta(vista))) escena.load.image(claveCarreta(vista), `assets/sprites/carreta/${vista}.png`);
  }
}

interface Figura {
  readonly dibujo: Phaser.GameObjects.Image;
  readonly caminante: Caminante | null;
  vista: Vista;
}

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
    const figura = this.figuras.get(p.id) ?? this.crear(p);
    const { dibujo, caminante } = figura;
    if (caminante) {
      this.suelo.lineStyle(3, COLOR.vidaPropia).strokeEllipse(x, pies, 34, 13);
      dibujarSombra(this.suelo, x, pies);
      caminante.mover({ x, pies, avance: p.detenido ? null : direccion, miraQuieto: direccion, ahoraMs: ahora });
    } else {
      const barquinazo = p.detenido ? 0 : Math.abs(Math.sin((x + y) / CARRETA.pxPorBarquinazo)) * 2;
      const hacia = vistaHacia(direccion.x, direccion.y, figura.vista) ?? figura.vista;
      figura.vista = hacia;
      const espejada = hacia === 'oeste';
      const vista = hacia === 'oeste' ? 'este' : hacia;
      this.suelo.fillStyle(COLOR.tinta, 0.28).fillEllipse(x, pies, CARRETA.sombra[vista], 14);
      dibujo.setTexture(claveCarreta(vista)).setFlipX(espejada).setPosition(x, pies + 4 - barquinazo).setDepth(pies);
    }
    if (p.vida < p.vidaMaxima) dibujarVida(this.marcas, x, pies, p.vida / p.vidaMaxima, false);
  }

  soltar(id: number): Phaser.GameObjects.Image | null {
    const figura = this.figuras.get(id);
    this.figuras.delete(id);
    return figura?.dibujo ?? null;
  }

  private crear({ id, unidad, tramo }: Protegido): Figura {
    const vista = vistaHacia(tramo.direccion.x, tramo.direccion.y) ?? 'este';
    const caminante =
      unidad === 'carreta'
        ? null
        : new Caminante(this.escena, unidad, vista, id);
    const figura: Figura = { caminante, vista, dibujo: caminante?.dibujo ?? this.escena.add.image(0, 0, claveCarreta('este')).setOrigin(0.5, 1) };
    this.figuras.set(id, figura);
    return figura;
  }
}
