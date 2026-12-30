import * as Phaser from 'phaser';
import type { Nivel } from '../datos/batallas/nivel';
import { tamanoDe } from '../datos/mapas/mapa';
import type { PiezaMecida } from './ambiente';

export const claveDecorado = ({ id }: Nivel, nombre: string) => `${id}-${nombre}`;

export function cargarDecorado(escena: Phaser.Scene, nivel: Nivel): void {
  const cargar = (nombre: string, archivo: string) => {
    if (!escena.textures.exists(claveDecorado(nivel, nombre))) escena.load.image(claveDecorado(nivel, nombre), archivo);
  };
  cargar('fondo', nivel.fondo);
  const quemado = nivel.quema ? [nivel.quema.quemado.imagen] : [];
  for (const nombre of new Set([...nivel.decorado.map((d) => d.imagen), ...quemado])) {
    cargar(nombre, `assets/mapas/${nivel.id}/${nombre}.png`);
  }
}

export function dibujarDecorado(escena: Phaser.Scene, nivel: Nivel): PiezaMecida[] {
  const mecidas: PiezaMecida[] = [];
  const { ancho, alto } = tamanoDe(nivel);
  escena.add.image(0, 0, claveDecorado(nivel, 'fondo')).setOrigin(0, 0).setDisplaySize(ancho, alto).setDepth(-1);
  for (const { imagen, x, base, profundidad, espejado = false, mecido } of nivel.decorado) {
    const pieza = escena.add.image(x, base, claveDecorado(nivel, imagen));
    pieza.setOrigin(0.5, 1).setX(x + pieza.width / 2);
    pieza.setDepth(profundidad).setFlipX(espejado);
    if (mecido) mecidas.push({ imagen: pieza, base });
  }
  return mecidas;
}
