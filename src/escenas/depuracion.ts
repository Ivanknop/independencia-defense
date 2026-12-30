import type * as Phaser from 'phaser';
import type { Nivel } from '../datos/batallas/nivel';
import { tamanoDe } from '../datos/mapas/mapa';
import { textos } from '../datos/textos/es';
import { letra, PAPEL, PROFUNDIDAD, TAMANO, TINTA } from '../ui/estilo';

export function crearDepuracion(escena: Phaser.Scene, mision: Nivel): Phaser.GameObjects.Container {
  const g = escena.add.graphics();
  const piezas: Phaser.GameObjects.GameObject[] = [g];
  const rotulo = (x: number, y: number, texto: string) =>
    piezas.push(
      escena.add
        .text(x, y, texto, {
          ...letra(TAMANO.depuracion, PAPEL),
          backgroundColor: TINTA,
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5),
    );

  g.lineStyle(4, 0x1f4e9e);
  for (const { desde, hasta } of mision.tramos) {
    const a = mision.nodos[desde];
    const b = mision.nodos[hasta];
    if (a && b) g.lineBetween(a.x, a.y, b.x, b.y);
  }
  for (const [nombre, { x, y }] of Object.entries(mision.nodos)) {
    g.fillStyle(0x1f4e9e).fillCircle(x, y, 8);
    rotulo(Math.max(50, x), y - 24, nombre);
  }
  g.lineStyle(4, 0x2f6b3a);
  for (const { x, y } of [...mision.puestos, ...mision.retaguardia]) g.strokeCircle(x, y, 24);
  for (const { x, y } of mision.reuniones ?? []) g.strokeRect(x - 10, y - 10, 20, 20);
  g.fillStyle(0xb3261e, 0.8);
  for (const { x, y } of mision.muros ?? []) g.fillRect(x - 12, y - 36, 24, 72);
  g.fillStyle(0x7a2fa0, 0.8);
  for (const { x, y } of mision.azoteas) g.fillTriangle(x - 22, y + 18, x + 22, y + 18, x, y - 22);

  const { ancho, alto } = tamanoDe(mision);
  rotulo(ancho / 2, alto - 20, textos.mision.leyenda);
  return escena.add.container(0, 0, piezas).setDepth(PROFUNDIDAD.depuracion);
}
