import type * as Phaser from 'phaser';
import type { BotonColonial } from './botonColonial';
import { COLOR, letra, PESO, TAMANO, TINTA } from './estilo';
import { OPCION_DECISION } from './posiciones';
import { escucharPulsacion } from './pulsacion';

export interface OpcionElegible extends BotonColonial {
  elegir: (elegida: boolean) => void;
}

interface Opciones {
  x: number;
  y: number;
  texto: string;
  alTocar: () => void;
}

const MARGEN_MARCA = 32;
const RADIO_MARCA = 13;

export function crearOpcionDecision(escena: Phaser.Scene, { x, y, texto, alTocar }: Opciones): OpcionElegible {
  const { ancho, alto } = OPCION_DECISION;
  const foco = escena.add
    .rectangle(x, y, ancho + 14, alto + 14)
    .setStrokeStyle(5, COLOR.alcance)
    .setVisible(false);
  const fondo = escena.add
    .rectangle(x, y, ancho, alto, COLOR.episodioLiberado)
    .setStrokeStyle(4, COLOR.tinta)
    .setInteractive({ useHandCursor: true });
  const marcaX = x - ancho / 2 + MARGEN_MARCA;
  const aro = escena.add.circle(marcaX, y, RADIO_MARCA, COLOR.papel).setStrokeStyle(3, COLOR.tinta);
  const punto = escena.add.circle(marcaX, y, RADIO_MARCA - 6, COLOR.tinta).setVisible(false);
  const etiqueta = escena.add
    .text(marcaX + RADIO_MARCA + 12, y, texto, letra(TAMANO.ayuda, TINTA, PESO.titulo))
    .setOrigin(0, 0.5);
  let elegida = false;
  const colorear = (presionado: boolean) => {
    const enReposo = elegida ? COLOR.resaltado : COLOR.episodioLiberado;
    fondo.setFillStyle(presionado ? COLOR.papel : enReposo);
  };
  escucharPulsacion(fondo, colorear, alTocar);

  const visibles = [fondo, aro, etiqueta];
  return {
    piezas: [fondo, etiqueta],
    activar: alTocar,
    marcar: (enFoco) => foco.setVisible(enFoco),
    elegir: (si) => {
      elegida = si;
      punto.setVisible(si);
      colorear(false);
    },
    cambiarTexto: (contenido) => etiqueta.setText(contenido),
    mostrar: (visible) => {
      visibles.forEach((p) => p.setVisible(visible));
      punto.setVisible(visible && elegida);
    },
    habilitar: (habilitado) => {
      if (habilitado) fondo.setInteractive();
      else fondo.disableInteractive();
    },
    destruir: () => [foco, punto, ...visibles].forEach((p) => p.destroy()),
  };
}
