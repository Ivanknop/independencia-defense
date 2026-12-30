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
  placa?: string;
  filas: readonly (readonly BotonRecuadro[])[];
  alCerrar?: () => void;
}

const ANCHO = 760;
const ALTO_UNA_FILA = 360;
const HUECO_DETALLE = 60;
const ENTRE_BOTONES = 32;
const ENTRE_FILAS = 16;
const MARGEN_PLACA = 44;
const ANCHO_PLACA = ANCHO - MARGEN_PLACA * 2;

export function abrirRecuadro(escena: Phaser.Scene, o: OpcionesRecuadro): () => void {
  const { width, height } = escena.scale;
  const x = width / 2;
  const y = height / 2;
  const profundidad = PROFUNDIDAD.recuadro;
  const placa = o.placa
    ? escena.add
        .text(x, 0, o.placa, {
          ...letra(TAMANO.placa, TINTA, PESO.placa),
          align: 'center',
          wordWrap: { width: ANCHO_PLACA },
        })
        .setOrigin(0.5, 0)
    : null;
  const altoPlaca = placa ? placa.height + 16 : 0;
  const hueco = o.detalle ? 0 : HUECO_DETALLE;
  const alto = ALTO_UNA_FILA - hueco + altoPlaca + (o.filas.length - 1) * (ALTO_COLONIAL + ENTRE_FILAS);
  const techo = y - alto / 2;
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
  if (placa) piezas.push(placa.setY(techo - hueco + 196).setDepth(profundidad + 1));
  if (o.detalle) piezas.push(texto(160, o.detalle, TAMANO.detalle, PESO.texto));

  const botones = o.filas.flatMap((fila, f) =>
    fila.map(({ tipo, texto: contenido, alTocar }, i) => {
      const boton: BotonColonial = crearBotonColonial(escena, {
        tipo,
        x: x + (i - (fila.length - 1) / 2) * (ANCHO_COLONIAL + ENTRE_BOTONES),
        y: techo - hueco + altoPlaca + 270 + f * (ALTO_COLONIAL + ENTRE_FILAS),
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
