import * as Phaser from 'phaser';
import type { Nivel } from '../datos/batallas/nivel';
import { PROFUNDIDAD } from '../ui/estilo';
import { preferencias } from './preferencias';

export type PiezaMecida = { readonly imagen: Phaser.GameObjects.Image; readonly base: number };

const VAIVEN = { px: 2, grados: 1, segundos: 3.2, segundosExtraPorBote: 0.7 } as const;
const LLUVIA = {
  lado: 512,
  gotas: 70,
  largo: [14, 26],
  inclinacion: 0.22,
  pxPorSegundo: 620,
  opacidad: 0.3,
} as const;

function crearTexturaLluvia(escena: Phaser.Scene): string {
  const clave = 'lluvia';
  if (escena.textures.exists(clave)) return clave;
  const { lado, gotas, largo, inclinacion } = LLUVIA;
  const textura = escena.textures.createCanvas(clave, lado, lado);
  if (!textura) return clave;
  const pincel = textura.context;
  pincel.strokeStyle = 'rgb(226, 236, 242)';
  pincel.lineWidth = 1.2;
  for (let i = 0; i < gotas; i++) {
    const x = Math.random() * lado;
    const y = Math.random() * lado;
    const alto = Phaser.Math.FloatBetween(...largo);
    // Cada gota se repite en los bordes para que el mosaico no muestre cortes
    for (const dx of [0, lado]) {
      for (const dy of [0, -lado]) {
        pincel.beginPath();
        pincel.moveTo(x + dx, y + dy);
        pincel.lineTo(x + dx - alto * inclinacion, y + dy + alto);
        pincel.stroke();
      }
    }
  }
  textura.refresh();
  return clave;
}

export class Ambiente {
  segundos = 0;
  private readonly lluvia: Phaser.GameObjects.TileSprite | null = null;

  constructor(
    escena: Phaser.Scene,
    nivel: Nivel,
    private readonly mecidas: readonly PiezaMecida[],
  ) {
    if (!nivel.lluvia || !preferencias.lluvia) return;
    const { width, height } = escena.scale;
    this.lluvia = escena.add
      .tileSprite(0, 0, width, height, crearTexturaLluvia(escena))
      .setOrigin(0)
      .setAlpha(LLUVIA.opacidad)
      .setDepth(PROFUNDIDAD.lluvia);
  }

  avanzar(delta: number): void {
    this.segundos += delta / 1000;
    this.mecidas.forEach(({ imagen, base }, i) => {
      const fase = (this.segundos / (VAIVEN.segundos + i * VAIVEN.segundosExtraPorBote)) * Math.PI * 2 + i * 2;
      imagen.setY(base + Math.sin(fase) * VAIVEN.px).setAngle(Math.cos(fase) * VAIVEN.grados);
    });
    if (!this.lluvia) return;
    const caida = (this.segundos * LLUVIA.pxPorSegundo) % LLUVIA.lado;
    const vueltas = Math.floor((this.segundos * LLUVIA.pxPorSegundo) / LLUVIA.lado);
    this.lluvia.tilePositionY = -caida;
    this.lluvia.tilePositionX = ((caida + vueltas * LLUVIA.lado) * LLUVIA.inclinacion) % LLUVIA.lado;
  }
}
