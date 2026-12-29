import type * as Phaser from 'phaser';
import type { BotonColonial } from './botonColonial';
import { COLOR, letra, PESO, TAMANO, TINTA } from './estilo';
import { escucharPulsacion } from './pulsacion';

export const FILA_EPISODIO = { ancho: 900, alto: 112 } as const;
const MARGEN = 36;

export interface OpcionesFila {
  x: number;
  y: number;
  titulo: string;
  estado: string;
  liberado: boolean;
  alTocar: () => void;
}

export function crearFilaEpisodio(escena: Phaser.Scene, o: OpcionesFila): BotonColonial {
  const { x, y, liberado, alTocar } = o;
  const { ancho, alto } = FILA_EPISODIO;
  const color = liberado ? COLOR.episodioLiberado : COLOR.episodioBloqueado;
  const foco = escena.add.rectangle(x, y, ancho + 16, alto + 16).setStrokeStyle(6, COLOR.foco).setVisible(false);
  const fondo = escena.add.rectangle(x, y, ancho, alto, color).setStrokeStyle(4, COLOR.tinta);
  const titulo = escena.add
    .text(x - ancho / 2 + MARGEN, y, o.titulo, letra(TAMANO.muestra, TINTA, PESO.titulo))
    .setOrigin(0, 0.5);
  const estado = escena.add
    .text(x + ancho / 2 - MARGEN, y, o.estado, letra(TAMANO.ayuda, TINTA))
    .setOrigin(1, 0.5);
  const piezas = [foco, fondo, titulo, estado];
  const habilitar = (habilitado: boolean) => {
    if (habilitado && liberado) fondo.setInteractive({ useHandCursor: true });
    else fondo.disableInteractive();
  };
  if (liberado) {
    habilitar(true);
    escucharPulsacion(
      fondo,
      (presionado) => fondo.setFillStyle(presionado ? COLOR.papel : color),
      alTocar,
    );
  }
  return {
    piezas,
    activar: alTocar,
    marcar: (elegido) => foco.setVisible(elegido),
    cambiarTexto: (texto) => estado.setText(texto),
    mostrar: (visible) => [fondo, titulo, estado].forEach((p) => p.setVisible(visible)),
    habilitar,
    destruir: () => piezas.forEach((p) => p.destroy()),
  };
}
