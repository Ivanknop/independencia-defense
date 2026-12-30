import type * as Phaser from 'phaser';
import { PROFUNDIDAD } from './estilo';

const DEJA_ARRASTRAR = 'deja-arrastrar';

type ConProfundidad = Phaser.GameObjects.GameObject & { readonly depth?: number };

export const esDeInterfaz = ({ depth = 0 }: ConProfundidad): boolean => depth >= PROFUNDIDAD.interfaz;

export function dejarArrastrar(pieza: Phaser.GameObjects.GameObject): void {
  pieza.setData(DEJA_ARRASTRAR, true);
}

export const frenaElArrastre = (pieza: Phaser.GameObjects.GameObject): boolean =>
  esDeInterfaz(pieza) && !pieza.data?.get(DEJA_ARRASTRAR);
