import * as Phaser from 'phaser';
import type { Nivel } from '../datos/batallas/nivel';
import type { PiezaMecida } from './ambiente';

const clave = ({ id }: Nivel, nombre: string) => `${id}-${nombre}`;

export function cargarDecorado(escena: Phaser.Scene, nivel: Nivel): void {
  const cargar = (nombre: string, archivo: string) => {
    if (!escena.textures.exists(clave(nivel, nombre))) escena.load.image(clave(nivel, nombre), archivo);
  };
  cargar('fondo', nivel.fondo);
  for (const nombre of new Set(nivel.decorado.map((d) => d.imagen))) {
    cargar(nombre, `assets/mapas/${nivel.id}/${nombre}.png`);
  }
}

export function dibujarDecorado(escena: Phaser.Scene, nivel: Nivel): PiezaMecida[] {
  const mecidas: PiezaMecida[] = [];
  escena.add.image(0, 0, clave(nivel, 'fondo')).setOrigin(0, 0).setDepth(-1);
  for (const { imagen, x, base, profundidad, espejado = false, mecido } of nivel.decorado) {
    const pieza = escena.add.image(x, base, clave(nivel, imagen));
    pieza.setOrigin(0.5, 1).setX(x + pieza.width / 2);
    pieza.setDepth(profundidad).setFlipX(espejado);
    if (mecido) mecidas.push({ imagen: pieza, base });
  }
  return mecidas;
}
