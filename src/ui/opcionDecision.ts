import * as Phaser from 'phaser';
import type { IconoDecision, OpcionDecision } from '../datos/interludios/interludio';
import { claveArtilleria } from '../escenas/emplazamiento';
import { claveIcono } from './barraRecursos';
import type { BotonColonial } from './botonColonial';
import { COLOR, letra, PESO, TAMANO, TINTA } from './estilo';
import { OPCION_DECISION } from './posiciones';
import { escucharPulsacion } from './pulsacion';

export interface OpcionElegible extends BotonColonial {
  elegir: (elegida: boolean) => void;
}

interface Opciones {
  x: number;
  opcion: OpcionDecision;
  alTocar: () => void;
}

const ANCHO_ICONO = 144;
const ESCALA_ICONO = 2;
const PIXELES_VACIOS_SOBRE_EL_CANON = 10;
const MARGEN = 16;
const RADIO_MARCA = 13;

function dibujarIcono(escena: Phaser.Scene, x: number, y: number, icono: IconoDecision): Phaser.GameObjects.Image {
  const esCanon = icono === 'canon';
  const subida = esCanon ? PIXELES_VACIOS_SOBRE_EL_CANON * ESCALA_ICONO : 0;
  const clave = esCanon ? claveArtilleria('canon') : claveIcono(icono);
  const dibujo = escena.add.image(x, y - subida, clave).setScale(ESCALA_ICONO);
  dibujo.texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
  return dibujo;
}

export function crearOpcionDecision(escena: Phaser.Scene, { x, opcion, alTocar }: Opciones): OpcionElegible {
  const { y, ancho, alto } = OPCION_DECISION;
  const [izquierda, derecha, techo] = [x - ancho / 2, x + ancho / 2, y - alto / 2];
  const foco = escena.add
    .rectangle(x, y, ancho + 14, alto + 14)
    .setStrokeStyle(5, COLOR.alcance)
    .setVisible(false);
  const fondo = escena.add
    .rectangle(x, y, ancho, alto, COLOR.episodioLiberado)
    .setStrokeStyle(4, COLOR.tinta)
    .setInteractive({ useHandCursor: true });
  const marca = { x: derecha - MARGEN - RADIO_MARCA, y: techo + MARGEN + RADIO_MARCA };
  const aro = escena.add.circle(marca.x, marca.y, RADIO_MARCA, COLOR.papel).setStrokeStyle(3, COLOR.tinta);
  const punto = escena.add.circle(marca.x, marca.y, RADIO_MARCA - 6, COLOR.tinta).setVisible(false);
  const icono = dibujarIcono(escena, izquierda + ANCHO_ICONO / 2, y, opcion.icono);
  const xTexto = izquierda + ANCHO_ICONO;
  const titulo = escena.add
    .text(xTexto, marca.y, opcion.titulo, letra(TAMANO.tituloOpcion, TINTA, PESO.titulo))
    .setOrigin(0, 0.5);
  const detalle = escena.add.text(xTexto, techo + 62, opcion.detalle, {
    ...letra(TAMANO.detalle, TINTA),
    wordWrap: { width: derecha - MARGEN - xTexto },
  });
  let elegida = false;
  const colorear = (presionado: boolean) => {
    const enReposo = elegida ? COLOR.resaltado : COLOR.episodioLiberado;
    fondo.setFillStyle(presionado ? COLOR.papel : enReposo);
  };
  escucharPulsacion(fondo, colorear, alTocar);

  const visibles = [fondo, aro, icono, titulo, detalle];
  return {
    piezas: [fondo, titulo],
    activar: alTocar,
    marcar: (enFoco) => foco.setVisible(enFoco),
    elegir: (si) => {
      elegida = si;
      punto.setVisible(si);
      colorear(false);
    },
    cambiarTexto: (contenido) => titulo.setText(contenido),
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
