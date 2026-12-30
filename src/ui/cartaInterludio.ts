import type * as Phaser from 'phaser';
import type { CartaInterludio, OpcionDecision } from '../datos/interludios/interludio';
import { textos } from '../datos/textos/es';
import { crearBotonColonial, type BotonColonial } from './botonColonial';
import { COLOR, letra, PESO, TAMANO, TINTA } from './estilo';
import { crearOpcionDecision } from './opcionDecision';
import { CARTA_DECISION, CARTA_INTERLUDIO, OPCION_DECISION } from './posiciones';
import { usarTeclado } from './teclado';

export interface OpcionesCartaInterludio {
  carta: CartaInterludio;
  orden: number;
  total: number;
  opciones: readonly OpcionDecision[];
  elegida: string | undefined;
  alElegir: (id: string) => void;
  alSeguir: () => void;
  alSaltear: () => void;
}

export interface VistaInterludio {
  readonly renglones: number;
  destruir: () => void;
}

export function crearCartaInterludio(escena: Phaser.Scene, o: OpcionesCartaInterludio): VistaInterludio {
  const { carta, opciones } = o;
  const { x, y, ancho, alto, margen, yBotones, xSeguir, xSaltear } = opciones.length > 0 ? CARTA_DECISION : CARTA_INTERLUDIO;
  const [izquierda, derecha, techo] = [x - ancho / 2 + margen, x + ancho / 2 - margen, y - alto / 2];
  const texto = escena.add.text(izquierda, techo + 72, carta.texto, {
    ...letra(TAMANO.detalle, TINTA),
    wordWrap: { width: ancho - margen * 2 },
  });
  const piezas: Phaser.GameObjects.GameObject[] = [
    escena.add.rectangle(x, y, ancho, alto, COLOR.papel).setStrokeStyle(4, COLOR.tinta),
    escena.add.rectangle(x, y, ancho - 16, alto - 16).setStrokeStyle(1.5, COLOR.tinta),
    escena.add
      .text(izquierda, techo + 42, carta.titulo, letra(TAMANO.tituloInterludio, TINTA, PESO.titulo))
      .setOrigin(0, 0.5),
    escena.add
      .text(derecha, techo + 42, textos.tutorial.numero(o.orden, o.total), letra(TAMANO.ayuda, TINTA))
      .setOrigin(1, 0.5),
    texto.setDepth(1),
  ];

  const boton = (tipo: 'principal' | 'secundario', en: number, contenido: string, alTocar: () => void) =>
    crearBotonColonial(escena, { tipo, x: en, y: yBotones, texto: contenido, profundidad: 1, alTocar });
  const botones: BotonColonial[] = [];
  if (opciones.length > 0) {
    let elegida = opciones.find((p) => p.id === o.elegida)?.id;
    const confirmar = boton('principal', xSeguir, textos.confirmar, () => {
      if (elegida) o.alSeguir();
    });
    const vistas = opciones.map((opcion, i) =>
      crearOpcionDecision(escena, {
        x: izquierda + OPCION_DECISION.ancho / 2 + i * (OPCION_DECISION.ancho + OPCION_DECISION.separacion),
        opcion,
        alTocar: () => {
          elegida = opcion.id;
          o.alElegir(opcion.id);
          mostrarElegida();
        },
      }),
    );
    const mostrarElegida = () => {
      vistas.forEach((v, i) => v.elegir(opciones[i]!.id === elegida));
      confirmar.mostrar(elegida !== undefined);
    };
    mostrarElegida();
    botones.push(...vistas, confirmar);
  } else {
    botones.push(boton('principal', xSeguir, textos.seguir, o.alSeguir));
    if (o.orden < o.total) botones.push(boton('secundario', xSaltear, textos.interludios.saltear, o.alSaltear));
  }
  const quitarTeclado = usarTeclado(escena, botones);

  return {
    renglones: texto.getWrappedText().length,
    destruir: () => {
      quitarTeclado();
      piezas.forEach((p) => p.destroy());
      botones.forEach((b) => b.destruir());
    },
  };
}
