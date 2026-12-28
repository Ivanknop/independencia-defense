import * as Phaser from 'phaser';
import { PROFUNDIDAD } from '../ui/estilo';

const POLVO = 'polvo';
const NUBES = 30;
const SOMBRA = { corrimiento: 6, difusion: 5, opacidad: 0.3 } as const;

/** El polvo se dibuja una sola vez, en una textura. */
export function prepararEfectos(escena: Phaser.Scene): void {
  if (escena.textures.exists(POLVO)) return;
  const lado = 32;
  const textura = escena.textures.createCanvas(POLVO, lado, lado);
  if (!textura) return;
  const pincel = textura.context;
  const difuso = pincel.createRadialGradient(lado / 2, lado / 2, 0, lado / 2, lado / 2, lado / 2);
  difuso.addColorStop(0, 'rgba(244, 230, 196, 1)');
  difuso.addColorStop(0.5, 'rgba(236, 217, 176, 0.75)');
  difuso.addColorStop(1, 'rgba(244, 230, 196, 0)');
  pincel.fillStyle = difuso;
  pincel.fillRect(0, 0, lado, lado);
  textura.refresh();
}

/** Rectángulo marrón de bordes difusos, corrido a la derecha. */
export function crearSombraEdificio(
  escena: Phaser.Scene,
  x: number,
  base: number,
  ancho: number,
  altoEdificio: number,
): Phaser.GameObjects.Image {
  const { corrimiento, difusion, opacidad } = SOMBRA;
  const alto = Math.round(altoEdificio * 0.6);
  const margen = difusion * 2;
  const clave = `sombra-${ancho}x${alto}`;
  if (!escena.textures.exists(clave)) {
    const textura = escena.textures.createCanvas(clave, ancho + margen * 2, alto + margen * 2);
    if (textura) {
      const pincel = textura.context;
      // Solo se ve la sombra: el rectángulo que la proyecta queda fuera de la textura.
      // `filter: blur` no anda en todos los celulares
      const lejos = textura.width * 2;
      pincel.shadowColor = `rgba(58, 38, 22, ${opacidad})`;
      pincel.shadowBlur = difusion;
      pincel.shadowOffsetX = lejos;
      pincel.fillRect(margen - lejos, margen, ancho, alto);
      textura.refresh();
    }
  }
  return escena.add
    .image(x + corrimiento, base + margen + 6, clave)
    .setOrigin(0.5, 1)
    .setDepth(PROFUNDIDAD.suelo);
}

/** Nubes chicas que salen de la base mientras dura la obra. */
export function levantarPolvo(escena: Phaser.Scene, x: number, base: number, ancho: number, duracion: number): void {
  for (let i = 0; i < NUBES; i++) {
    const lado = Phaser.Math.FloatBetween(-0.5, 0.5);
    const nube = escena.add
      .image(x + lado * ancho, base - Phaser.Math.Between(0, 8), POLVO)
      .setDepth(base + 1)
      .setScale(0.8)
      .setAlpha(0);
    escena.tweens.add({
      targets: nube,
      x: nube.x + lado * 50,
      y: nube.y - Phaser.Math.Between(10, 34),
      scale: Phaser.Math.FloatBetween(1.3, 2.4),
      alpha: { from: 1, to: 0 },
      delay: (i / NUBES) * duracion * 0.8,
      duration: 750,
      ease: 'Quad.easeOut',
      onComplete: () => nube.destroy(),
    });
  }
}
