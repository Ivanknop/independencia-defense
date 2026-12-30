import * as Phaser from 'phaser';
import { partes } from '../datos/campana';
import { textos } from '../datos/textos/es';
import { episodiosLiberados, todosLosEpisodios, type Llegada } from '../registro/campana';
import { progreso } from '../registro/progreso';
import { abrirEpisodio } from './abrirEpisodio';
import { musicaDe } from './musica';
import { opciones } from './opciones';
import { preferencias } from './preferencias';
import { cargarBotonesColoniales, crearBotonColonial, type BotonColonial } from '../ui/botonColonial';
import { COLOR_PORTADA, letra, PESO, TAMANO } from '../ui/estilo';
import { abrirRecuadro, type OpcionesRecuadro } from '../ui/recuadro';
import { usarTeclado } from '../ui/teclado';
import { conMovimientoReducido } from './movimiento';

const CENTRO = 710;
const ENTRADA = {
  imagen: { delay: 0, duration: 450 },
  titulo: { delay: 350, duration: 450 },
  botones: { delay: 800, duration: 400 },
} as const;

type Visible = Phaser.GameObjects.Image | Phaser.GameObjects.Text | Phaser.GameObjects.Rectangle | Phaser.GameObjects.Graphics;

export class EscenaInicio extends Phaser.Scene {
  constructor() {
    super('inicio');
  }

  preload(): void {
    if (!this.textures.exists('portada')) this.load.image('portada', 'assets/portada/portada.webp');
    cargarBotonesColoniales(this);
  }

  create(): void {
    musicaDe(this).irA('inicio');
    const { width, height } = this.scale;
    const imagen = this.add.image(width / 2, height / 2, 'portada').setDisplaySize(width, height);
    const titulo = this.crearTitulo();
    const botones = this.crearBotones();
    this.entrar(imagen, titulo, botones);
  }

  private crearTitulo(): Visible[] {
    const { tinta, tintaTexto } = COLOR_PORTADA;
    const texto = (y: number, contenido: string, tamano: number, peso: string) =>
      this.add.text(CENTRO, y, contenido, letra(tamano, tintaTexto, peso)).setOrigin(0.5);
    const linea = (y: number, grosor: number) => this.add.rectangle(CENTRO, y, 500, grosor, tinta);
    return [
      texto(60, textos.portada.bajada, TAMANO.bajada, PESO.placa),
      texto(138, textos.titulo, TAMANO.portada, PESO.titulo).setLetterSpacing(2),
      linea(207.5, 3),
      linea(214.5, 1),
      texto(241, textos.portada.fechas, TAMANO.fechas, PESO.texto).setLetterSpacing(4),
    ];
  }

  private crearBotones(): BotonColonial[] {
    return [
      crearBotonColonial(this, {
        tipo: 'principal',
        x: 514,
        y: 654,
        texto: textos.jugar,
        profundidad: 1,
        alTocar: () => this.jugar(),
      }),
      crearBotonColonial(this, {
        tipo: 'medio',
        x: 764,
        y: 654,
        texto: textos.episodios.titulo,
        profundidad: 1,
        alTocar: () => this.abrirCampana(),
      }),
      crearBotonColonial(this, {
        tipo: 'medio',
        x: 960,
        y: 654,
        texto: textos.opciones.titulo,
        profundidad: 1,
        alTocar: () => this.abrirOpciones(),
      }),
    ];
  }

  private abrirCampana(): void {
    this.scene.start('campana', { motivo: 'entrar' } satisfies Llegada);
  }

  private jugar(): void {
    const { nivelPedido } = opciones;
    if (nivelPedido) this.scene.start('mision', { nivel: nivelPedido });
    else if (progreso.todoLiberado) this.abrirCampana();
    else abrirEpisodio(this, episodiosLiberados(todosLosEpisodios(partes), progreso).at(-1)!);
  }

  private entrar(imagen: Visible, titulo: Visible[], botones: BotonColonial[]): void {
    const grupos: [Visible[], { delay: number; duration: number }][] = [
      [[imagen], ENTRADA.imagen],
      [titulo, ENTRADA.titulo],
      [botones.flatMap((b) => [...b.piezas]), ENTRADA.botones],
    ];
    const { dataset } = this.game.canvas;
    dataset.estado = 'entrada';
    botones.forEach((b) => b.habilitar(false));

    let lista = false;
    const terminar = () => {
      if (lista) return;
      lista = true;
      this.tweens.killAll();
      for (const [piezas] of grupos) piezas.forEach((p) => p.setAlpha(1));
      botones.forEach((b) => b.habilitar(true));
      usarTeclado(this, botones);
      dataset.estado = 'inicio';
    };

    if (conMovimientoReducido()) {
      terminar();
      return;
    }
    for (const [piezas, tiempo] of grupos) {
      piezas.forEach((p) => p.setAlpha(0));
      this.tweens.add({ targets: piezas, alpha: 1, ...tiempo });
    }
    this.time.delayedCall(ENTRADA.botones.delay + ENTRADA.botones.duration, terminar);
    this.input.once(Phaser.Input.Events.POINTER_DOWN, terminar);
    this.input.keyboard?.once(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, terminar);
  }

  private abrirOpciones(): void {
    const { efectos, musica, lluvia, titulo, repetirTutorial, tutorialListo, cerrar } = textos.opciones;
    this.abrirPanel('opciones', (alCerrar) => ({
      titulo,
      filas: [
        [
          {
            tipo: 'secundario',
            texto: efectos(progreso.efectos),
            alTocar: (boton) => {
              progreso.ponerEfectos(!progreso.efectos);
              boton.cambiarTexto(efectos(progreso.efectos));
            },
          },
          {
            tipo: 'secundario',
            texto: musica(progreso.musica),
            alTocar: (boton) => {
              progreso.ponerMusica(!progreso.musica);
              musicaDe(this).prender(progreso.musica);
              boton.cambiarTexto(musica(progreso.musica));
            },
          },
        ],
        [
          {
            tipo: 'secundario',
            texto: lluvia(preferencias.lluvia),
            alTocar: (boton) => {
              preferencias.lluvia = !preferencias.lluvia;
              boton.cambiarTexto(lluvia(preferencias.lluvia));
            },
          },
          {
            tipo: 'secundario',
            texto: repetirTutorial,
            alTocar: (boton) => {
              progreso.olvidarPasos();
              boton.cambiarTexto(tutorialListo);
            },
          },
        ],
        [
          {
            tipo: 'secundario',
            texto: textos.creditos.titulo,
            alTocar: () => {
              alCerrar();
              this.abrirCreditos();
            },
          },
          { tipo: 'principal', texto: cerrar, alTocar: alCerrar },
        ],
      ],
    }));
  }

  private abrirCreditos(): void {
    const { titulo, detalle, texto, volver } = textos.creditos;
    this.abrirPanel(
      'creditos',
      (cerrar) => ({ titulo, detalle, placa: texto, filas: [[{ tipo: 'principal', texto: volver, alTocar: cerrar }]] }),
      () => this.abrirOpciones(),
    );
  }

  private abrirPanel(estado: string, armar: (cerrar: () => void) => OpcionesRecuadro, despues?: () => void): void {
    const { dataset } = this.game.canvas;
    const cerrar = () => {
      cerrarRecuadro();
      dataset.estado = 'inicio';
      despues?.();
    };
    const cerrarRecuadro = abrirRecuadro(this, { ...armar(cerrar), alCerrar: cerrar });
    dataset.estado = estado;
  }
}
