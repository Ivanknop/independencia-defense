import type * as Phaser from 'phaser';
import type { EstadoEpisodio } from '../registro/campana';
import type { Punto } from '../sim/tipos';
import type { BotonColonial } from './botonColonial';
import { COLOR, letra, PAPEL, PESO, SELLO, TAMANO, TINTA } from './estilo';
import { escucharPulsacion } from './pulsacion';

export interface OpcionesSello extends Punto {
  numero: number;
  estado: EstadoEpisodio;
  etiqueta: string;
  alTocar: () => void;
}

export interface SelloNivel extends BotonColonial {
  elegir: (elegido: boolean) => void;
}

const { radio } = SELLO;
const RADIO_INSIGNIA = 19;
const RELLENO: Record<EstadoEpisodio, number> = {
  ganado: COLOR.aro,
  disponible: COLOR.episodioLiberado,
  bloqueado: COLOR.episodioBloqueado,
};

export function crearSelloNivel(escena: Phaser.Scene, o: OpcionesSello): SelloNivel {
  const { x, y, estado, alTocar } = o;
  const foco = escena.add.circle(x, y, radio + 20).setStrokeStyle(6, COLOR.alcance).setVisible(false);
  const eleccion = escena.add
    .circle(x, y, radio + 9, COLOR.resaltado)
    .setStrokeStyle(4, COLOR.tinta)
    .setVisible(false);
  const disco = escena.add
    .circle(x, y, radio, RELLENO[estado])
    .setStrokeStyle(5, COLOR.tinta)
    .setInteractive({ useHandCursor: true });
  const numero = escena.add
    .text(x, y, String(o.numero), letra(TAMANO.titulo, estado === 'ganado' ? PAPEL : TINTA, PESO.titulo))
    .setOrigin(0.5);
  const insignia = escena.add.graphics({ x: x + radio * 0.75, y: y - radio * 0.75 });
  dibujarInsignia(insignia, estado);
  const texto = escena.add.text(x, y + radio + 32, o.etiqueta, letra(TAMANO.ayuda, TINTA, PESO.titulo)).setOrigin(0.5);
  const cartel = escena.add
    .rectangle(x, y + radio + 32, texto.width + 28, 40, COLOR.papel)
    .setStrokeStyle(3, COLOR.tinta);
  texto.setDepth(1);

  escucharPulsacion(disco, (presionado) => disco.setScale(presionado ? 0.94 : 1), alTocar);

  const piezas = [foco, eleccion, disco, numero, insignia, cartel, texto];
  return {
    piezas: [insignia, cartel, texto, numero],
    activar: alTocar,
    marcar: (elegido) => foco.setVisible(elegido),
    elegir: (elegido) => eleccion.setVisible(elegido),
    cambiarTexto: (contenido) => texto.setText(contenido),
    mostrar: (visible) => [disco, numero, insignia, cartel, texto].forEach((p) => p.setVisible(visible)),
    habilitar: (habilitado) => {
      if (habilitado) disco.setInteractive();
      else disco.disableInteractive();
    },
    destruir: () => piezas.forEach((p) => p.destroy()),
  };
}

function dibujarInsignia(g: Phaser.GameObjects.Graphics, estado: EstadoEpisodio): void {
  if (estado === 'disponible') return;
  g.fillStyle(COLOR.papel).fillCircle(0, 0, RADIO_INSIGNIA);
  g.lineStyle(3, COLOR.tinta).strokeCircle(0, 0, RADIO_INSIGNIA);
  if (estado === 'ganado') {
    g.lineStyle(5, COLOR.tinta).beginPath();
    g.moveTo(-9, 0).lineTo(-2, 8).lineTo(10, -8).strokePath();
    return;
  }
  g.lineStyle(4, COLOR.tinta).beginPath();
  g.arc(0, -3, 6, Math.PI, 0).strokePath();
  g.fillStyle(COLOR.tinta).fillRect(-9, -3, 18, 13);
}
