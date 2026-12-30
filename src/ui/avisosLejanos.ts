import type * as Phaser from 'phaser';
import type { Camara } from '../escenas/camara';
import { avisosLejanos, type Lado } from '../escenas/peligros';
import type { Punto } from '../sim/tipos';
import { COLOR, PROFUNDIDAD, TACTIL } from './estilo';
import { escucharPulsacion } from './pulsacion';

type Tramo = readonly [number, number];

const LADOS: Record<Lado, { readonly x: Tramo; readonly y: Tramo }> = {
  izquierda: { x: [56, 56], y: [160, 450] },
  derecha: { x: [1224, 1224], y: [246, 450] },
  arriba: { x: [170, 1110], y: [150, 150] },
  abajo: { x: [170, 1110], y: [560, 560] },
};
const FLECHA = { punta: 29, cuello: 2, cola: 25, medioAncho: 20, medioCuerpo: 8 } as const;

interface Aviso {
  readonly dibujo: Phaser.GameObjects.Graphics;
  readonly zona: Phaser.GameObjects.Zone;
  lugar: Punto | null;
}

const dentro = (n: number, [desde, hasta]: Tramo) => Math.min(hasta, Math.max(desde, n));

export class AvisosLejanos {
  private readonly avisos = new Map<Lado, Aviso>();

  constructor(
    escena: Phaser.Scene,
    private readonly camara: Camara,
  ) {
    for (const lado of Object.keys(LADOS) as Lado[]) {
      const dibujo = escena.add.graphics().setDepth(PROFUNDIDAD.barra).setVisible(false);
      const zona = escena.add.zone(0, 0, TACTIL, TACTIL).setDepth(PROFUNDIDAD.barra).setVisible(false);
      const aviso: Aviso = { dibujo, zona, lugar: null };
      dibujarFlecha(dibujo);
      zona.setInteractive({ useHandCursor: true });
      escucharPulsacion(
        zona,
        () => undefined,
        () => aviso.lugar && camara.ir(aviso.lugar),
      );
      this.avisos.set(lado, aviso);
    }
  }

  mostrar(peligros: readonly Punto[]): string {
    const { marco, vista } = this.camara;
    const lejanos = new Map(avisosLejanos(marco, vista, peligros).map(({ lado, lugar }) => [lado, lugar]));
    const publicados: string[] = [];
    for (const [lado, aviso] of this.avisos) {
      const lugar = lejanos.get(lado) ?? null;
      aviso.lugar = lugar;
      aviso.dibujo.setVisible(lugar !== null);
      aviso.zona.setVisible(lugar !== null);
      if (!lugar) continue;
      const meta = this.camara.aPantalla(lugar);
      const en = { x: dentro(meta.x, LADOS[lado].x), y: dentro(meta.y, LADOS[lado].y) };
      aviso.dibujo.setPosition(en.x, en.y).setRotation(Math.atan2(meta.y - en.y, meta.x - en.x));
      aviso.zona.setPosition(en.x, en.y);
      publicados.push(`${lado}:${Math.round(en.x)}:${Math.round(en.y)}`);
    }
    return publicados.join(',');
  }
}

function dibujarFlecha(g: Phaser.GameObjects.Graphics): void {
  const { punta, cuello, cola, medioAncho, medioCuerpo } = FLECHA;
  g.fillStyle(COLOR.aro).fillCircle(0, 0, TACTIL / 2 - 4);
  g.lineStyle(5, COLOR.aroFondo).strokeCircle(0, 0, TACTIL / 2 - 4);
  g.fillStyle(COLOR.aroFondo).fillTriangle(punta, 0, cuello, -medioAncho, cuello, medioAncho);
  g.fillRect(-cola, -medioCuerpo, cola + cuello, medioCuerpo * 2);
}
