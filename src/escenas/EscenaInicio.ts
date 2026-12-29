import * as Phaser from 'phaser';
import { textos } from '../datos/textos/es';
import { opciones } from './opciones';
import { preferencias } from './preferencias';
import { cargarBotonesColoniales, crearBotonColonial, type BotonColonial } from '../ui/botonColonial';
import { COLOR_PORTADA, letra, PESO, TAMANO } from '../ui/estilo';
import { abrirRecuadro } from '../ui/recuadro';
import { usarTeclado } from '../ui/teclado';

const CENTRO = 710;
const ENTRADA = {
  imagen: { delay: 0, duration: 450 },
  titulo: { delay: 350, duration: 450 },
  botones: { delay: 800, duration: 400 },
} as const;

type Visible = Phaser.GameObjects.Image | Phaser.GameObjects.Text | Phaser.GameObjects.Rectangle | Phaser.GameObjects.Graphics;

export class EscenaInicio extends Phaser.Scene {
  private readonly sonido = { musica: true, efectos: true };

  constructor() {
    super('inicio');
  }

  preload(): void {
    if (!this.textures.exists('portada')) this.load.image('portada', 'assets/portada/portada.webp');
    cargarBotonesColoniales(this);
  }

  create(): void {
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
        x: 560,
        y: 654,
        texto: textos.jugar,
        profundidad: 1,
        alTocar: () => this.scene.start('mision', { nivel: opciones.nivel }),
      }),
      crearBotonColonial(this, {
        tipo: 'secundario',
        x: 860,
        y: 654,
        texto: textos.opciones.titulo,
        profundidad: 1,
        alTocar: () => this.abrirOpciones(),
      }),
    ];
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

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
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
    const { dataset } = this.game.canvas;
    const { musica, efectos, lluvia, titulo, aviso, cerrar } = textos.opciones;
    const alternar = (clave: 'musica' | 'efectos', etiqueta: (si: boolean) => string) => ({
      tipo: 'secundario' as const,
      texto: etiqueta(this.sonido[clave]),
      alTocar: (boton: BotonColonial) => {
        this.sonido[clave] = !this.sonido[clave];
        boton.cambiarTexto(etiqueta(this.sonido[clave]));
      },
    });
    const alternarLluvia = {
      tipo: 'secundario' as const,
      texto: lluvia(preferencias.lluvia),
      alTocar: (boton: BotonColonial) => {
        preferencias.lluvia = !preferencias.lluvia;
        boton.cambiarTexto(lluvia(preferencias.lluvia));
      },
    };
    const alCerrar = () => {
      cerrarRecuadro();
      dataset.estado = 'inicio';
    };
    const cerrarRecuadro = abrirRecuadro(this, {
      titulo,
      detalle: aviso,
      filas: [
        [alternar('musica', musica), alternar('efectos', efectos)],
        [alternarLluvia, { tipo: 'principal', texto: cerrar, alTocar: alCerrar }],
      ],
      alCerrar,
    });
    dataset.estado = 'opciones';
  }
}
