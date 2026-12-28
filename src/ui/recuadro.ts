import type * as Phaser from 'phaser';
import {
  ALTO_COLONIAL,
  ANCHO_COLONIAL,
  crearBotonColonial,
  type BotonColonial,
  type TipoBoton,
} from './botonColonial';
import { COLOR, letra, PESO, PROFUNDIDAD, TAMANO, TINTA } from './estilo';
import { usarTeclado } from './teclado';

export interface BotonRecuadro {
  tipo: TipoBoton;
  texto: string;
  alTocar: (boton: BotonColonial) => void;
}

export interface OpcionesRecuadro {
  titulo: string;
  detalle?: string;
  /** Hasta dos botones por fila. */
  filas: readonly (readonly BotonRecuadro[])[];
  /** Qué hace la tecla Escape. */
  alCerrar?: () => void;
}

const ANCHO = 760;
const ALTO_UNA_FILA = 360;
const ENTRE_BOTONES = 32;
const ENTRE_FILAS = 16;

/** Recuadro central que tapa los toques al resto de la pantalla. Usa los botones coloniales. */
export function abrirRecuadro(escena: Phaser.Scene, o: OpcionesRecuadro): () => void {
  const { width, height } = escena.scale;
  const x = width / 2;
  const y = height / 2;
  const alto = ALTO_UNA_FILA + (o.filas.length - 1) * (ALTO_COLONIAL + ENTRE_FILAS);
  const techo = y - alto / 2;
  const profundidad = PROFUNDIDAD.recuadro;
  const texto = (dy: number, contenido: string, tamano: number, peso: string) =>
    escena.add
      .text(x, techo + dy, contenido, letra(tamano, TINTA, peso))
      .setOrigin(0.5)
      .setDepth(profundidad);

  const piezas: Phaser.GameObjects.GameObject[] = [
    escena.add.rectangle(x, y, width, height, COLOR.tinta, 0.6).setDepth(profundidad).setInteractive(),
    escena.add.rectangle(x, y, ANCHO, alto, COLOR.papel).setStrokeStyle(4, COLOR.tinta).setDepth(profundidad),
    texto(80, o.titulo, TAMANO.titulo, PESO.titulo),
  ];
  if (o.detalle) piezas.push(texto(160, o.detalle, TAMANO.detalle, PESO.texto));

  const botones = o.filas.flatMap((fila, f) =>
    fila.map(({ tipo, texto: contenido, alTocar }, i) => {
      const boton: BotonColonial = crearBotonColonial(escena, {
        tipo,
        x: x + (i - (fila.length - 1) / 2) * (ANCHO_COLONIAL + ENTRE_BOTONES),
        y: techo + 270 + f * (ALTO_COLONIAL + ENTRE_FILAS),
        texto: contenido,
        profundidad,
        alTocar: () => alTocar(boton),
      });
      return boton;
    }),
  );
  const quitarTeclado = usarTeclado(escena, botones, o.alCerrar);

  return () => {
    quitarTeclado();
    piezas.forEach((p) => p.destroy());
    botones.forEach((b) => b.destruir());
  };
}
