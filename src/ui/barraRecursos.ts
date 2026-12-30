import * as Phaser from 'phaser';
import { textos } from '../datos/textos/es';
import type { Punto, Recurso } from '../sim/tipos';
import { letra, PAPEL, PROFUNDIDAD, TACTIL, TAMANO } from './estilo';

/** El primero de la barra: lo que decide la batalla. */
export type Cuenta = 'filtrados' | 'salvados';
export type Dato = Cuenta | Recurso | 'oleada';

const ICONO = 32;
type BordesIzquierdos = readonly (readonly [Exclude<Dato, Cuenta> | 'cuenta', number])[];

interface Formato {
  readonly imagen: string;
  readonly iconos: BordesIzquierdos;
  readonly fin: number;
  readonly recorte?: { readonly punta: number };
}

const COMPLETA: Formato = {
  imagen: 'barra-recursos',
  iconos: [
    ['cuenta', 30],
    ['caudales', 196],
    ['madera', 336],
    ['armas', 476],
    ['vestuario', 616],
    ['oleada', 772],
  ],
  fin: 1024,
};
const DOS_RECURSOS: Formato = {
  imagen: 'barra-corta',
  iconos: [
    ['cuenta', 30],
    ['madera', 200],
    ['armas', 330],
    ['oleada', 452],
  ],
  fin: 664,
};
const TRES_RECURSOS: Formato = {
  imagen: 'barra-recursos',
  iconos: [
    ['cuenta', 30],
    ['caudales', 196],
    ['madera', 336],
    ['armas', 476],
    ['oleada', 616],
  ],
  fin: 868,
  recorte: { punta: 60 },
};
const SIN_RECURSOS: Formato = {
  imagen: 'barra-recursos',
  iconos: [
    ['cuenta', 30],
    ['oleada', 196],
  ],
  fin: 350,
  recorte: { punta: 60 },
};

const elegirFormato = (recursos: readonly Recurso[]): Formato =>
  [SIN_RECURSOS, DOS_RECURSOS, TRES_RECURSOS].find(({ iconos }) => {
    const mostrados = iconos.map(([dato]): string => dato);
    return mostrados.length === recursos.length + 2 && recursos.every((r) => mostrados.includes(r));
  }) ?? COMPLETA;

const MARGEN = 14;
const ICONOS: readonly Dato[] = ['filtrados', 'salvados', 'caudales', 'madera', 'armas', 'vestuario', 'oleada'];

export const claveIcono = (dato: Dato) => `icono-${dato}`;

export function cargarBarraRecursos(escena: Phaser.Scene): void {
  for (const nombre of ['barra-recursos', 'barra-corta', ...ICONOS.map(claveIcono)]) {
    if (!escena.textures.exists(nombre)) escena.load.image(nombre, `assets/ui/${nombre}.png`);
  }
}

export class BarraRecursos {
  private readonly numeros = new Map<Dato, Phaser.GameObjects.Text>();
  private readonly iconos = new Map<Dato, Phaser.GameObjects.Image>();

  constructor(
    private readonly escena: Phaser.Scene,
    alTocar: (nombre: string) => void,
    recursos: readonly Recurso[],
    cuenta: Cuenta = 'filtrados',
  ) {
    const profundidad = PROFUNDIDAD.barra;
    const { imagen, iconos: datos, fin: finBarra, recorte } = elegirFormato(recursos);
    const fondo = escena.add.image(6, 5, imagen).setOrigin(0).setDepth(profundidad);
    if (recorte) {
      const { width, height } = fondo;
      const { punta } = recorte;
      fondo.setCrop(0, 0, finBarra - punta, height);
      escena.add
        .image(6 + finBarra - width, 5, imagen)
        .setOrigin(0)
        .setDepth(profundidad)
        .setCrop(width - punta, 0, punta, height);
    }
    datos.forEach(([lugar, x], i) => {
      const dato = lugar === 'cuenta' ? cuenta : lugar;
      const centro = { x: x + ICONO / 2, y: 20 + ICONO / 2 };
      this.iconos.set(dato, escena.add.image(centro.x, centro.y, claveIcono(dato)).setDepth(profundidad));
      const numero = escena.add
        .text(x + ICONO + 10, 20 + ICONO / 2, '', letra(TAMANO.barra, PAPEL))
        .setOrigin(0, 0.5)
        .setDepth(profundidad);
      this.numeros.set(dato, numero);

      const fin = (datos[i + 1]?.[1] ?? finBarra) - MARGEN;
      escena.add
        .zone(x - MARGEN, 0, fin - x + MARGEN, TACTIL)
        .setOrigin(0)
        .setDepth(profundidad)
        .setInteractive({ useHandCursor: true })
        .on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => alTocar(textos.datos[dato]));
    });
  }

  centroIcono(dato: Dato): Punto {
    const { x, y } = this.iconos.get(dato)!;
    return { x, y };
  }

  latir(dato: Dato): void {
    const piezas = [this.iconos.get(dato)!, this.numeros.get(dato)!];
    this.escena.tweens.killTweensOf(piezas);
    for (const p of piezas) p.setScale(1);
    this.escena.tweens.add({
      targets: piezas,
      scale: 1.25,
      duration: 130,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
  }

  mostrar(dato: Dato, valor: string): void {
    this.numeros.get(dato)?.setText(valor);
  }
}
