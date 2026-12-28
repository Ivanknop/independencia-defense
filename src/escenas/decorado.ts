import * as Phaser from 'phaser';
import type { Nivel } from '../datos/batallas/nivel';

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

export function dibujarDecorado(escena: Phaser.Scene, nivel: Nivel): void {
  escena.add.image(0, 0, clave(nivel, 'fondo')).setOrigin(0, 0).setDepth(-1);
  for (const { imagen, x, base, profundidad } of nivel.decorado) {
    escena.add.image(x, base, clave(nivel, imagen)).setOrigin(0, 1).setDepth(profundidad);
  }
}
