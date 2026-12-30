import * as Phaser from 'phaser';
import type { Tamano } from '../datos/mapas/mapa';
import type { Punto } from '../sim/tipos';
import { COLOR, PROFUNDIDAD } from './estilo';

const CALLE = { clave: 'calle-al-alcance', ancho: 62, opacidad: 0.42 } as const;

export type TramoDeCalle = readonly [Punto, Punto];

export function resaltarCalle(
  escena: Phaser.Scene,
  mapa: Tamano,
  tramos: readonly TramoDeCalle[],
  dentroDe?: Punto & { readonly radio: number },
): Phaser.GameObjects.Image {
  pintar(escena, mapa, tramos, dentroDe);
  return escena.add.image(0, 0, CALLE.clave).setOrigin(0).setDepth(PROFUNDIDAD.suelo);
}

function pintar(
  { textures }: Phaser.Scene,
  { ancho, alto }: Tamano,
  tramos: readonly TramoDeCalle[],
  dentroDe?: Punto & { readonly radio: number },
): void {
  const textura = textures.exists(CALLE.clave)
    ? (textures.get(CALLE.clave) as Phaser.Textures.CanvasTexture)
    : textures.createCanvas(CALLE.clave, ancho, alto);
  if (!textura) return;
  if (textura.width !== ancho || textura.height !== alto) textura.setSize(ancho, alto);
  const pincel = textura.context;
  pincel.clearRect(0, 0, ancho, alto);
  pincel.save();
  if (dentroDe) {
    pincel.beginPath();
    pincel.arc(dentroDe.x, dentroDe.y, dentroDe.radio, 0, Math.PI * 2);
    pincel.clip();
  }
  pincel.beginPath();
  for (const [a, b] of tramos) {
    pincel.moveTo(a.x, a.y);
    pincel.lineTo(b.x, b.y);
  }
  pincel.lineWidth = CALLE.ancho;
  pincel.lineCap = 'round';
  pincel.strokeStyle = Phaser.Display.Color.IntegerToColor(COLOR.alcance).rgba;
  pincel.globalAlpha = CALLE.opacidad;
  pincel.stroke();
  pincel.restore();
  textura.refresh();
}
