import * as Phaser from 'phaser';
import { oleadasCortas, PIES_BAJO_CAMINO } from '../datos/ajustes';
import type { Nivel } from '../datos/batallas/nivel';
import { catalogo } from '../datos/catalogo';
import { BASE_EDIFICIO } from '../datos/edificios';
import { EFECTOS } from '../datos/efectos';
import { nivelesEnObra } from '../datos/batallas/niveles';
import { tamanoDe, type Tamano } from '../datos/mapas/mapa';
import { textos } from '../datos/textos/es';
import {
  alcanza,
  Mision,
  type Canon,
  type Enemigo,
  type EventoMision,
  type Orden,
  type Pabellon,
  type Productor,
  type Protegido,
  type Tropa,
} from '../sim/mision';
import type { IdHeroe, Punto, Recurso, Recursos, TipoProduccion } from '../sim/tipos';
import { AvisoIngresos } from '../ui/avisoIngresos';
import { AvisosLejanos } from '../ui/avisosLejanos';
import { BotonZoom } from '../ui/botonZoom';
import { BarraRecursos, cargarBarraRecursos, claveIcono } from '../ui/barraRecursos';
import { cargarBotonesColoniales, crearBotonColonial, type BotonColonial } from '../ui/botonColonial';
import { COLOR, letra, PAPEL, PESO, PROFUNDIDAD, TACTIL, TAMANO, TINTA } from '../ui/estilo';
import type { TramoDeCalle } from '../ui/calle';
import { MarcarPunto } from '../ui/marcarPunto';
import { cargarMensaje, Mensaje } from '../ui/mensaje';
import { MenuCircular, type OpcionMenu } from '../ui/menuCircular';
import { cargarAncla, dibujarAncla, MoverTropa } from '../ui/moverTropa';
import { PanelConstruccion } from '../ui/panelConstruccion';
import { cargarCartas, CartasTutorial } from '../ui/carta';
import { BOTON_EFECTOS, BOTON_EMPEZAR, BOTON_SALIR } from '../ui/posiciones';
import { abrirRecuadro } from '../ui/recuadro';
import { progreso } from '../registro/progreso';
import { ajustesConVentaja, avisoDeVentaja } from '../registro/ventajas';
import { Ambiente } from './ambiente';
import { Cadencia } from './cadencia';
import { Camara } from './camara';
import { Caminante } from './caminante';
import { Curvas } from './curvas';
import { alTerminarEpisodio } from './abrirEpisodio';
import { cargarCaravana, Caravana } from './caravana';
import { cargarDecorado, dibujarDecorado } from './decorado';
import { cargarHeroe, dibujarAliento, FiguraDelHeroe } from './heroe';
import { dibujarLlama, Fuego } from './fuego';
import { cargarMuros, crearMuro, PuntoDeMuro } from './muros';
import { BotonEspecial } from '../ui/botonEspecial';
import { crearDepuracion } from './depuracion';
import { EfectosCombate } from './efectosCombate';
import { dibujarOnda, dibujarSombra, dibujarVida } from './figuras';
import { claveArtilleria } from './emplazamiento';
import { cargarLotes, claveEdificio, IMAGEN_ENTERA, Lote } from './lotes';
import { opciones } from './opciones';
import { Vigia } from './peligros';
import { QuemaDelPuente } from './quemaDelPuente';
import { dibujarMartillo } from './senales';
import { musicaDe } from './musica';
import { cargarSonidos, Sonido } from './sonido';
import { cargarSprites, crearSprite, usarFiltroPixelArt } from './sprites';
import { VeloDeSuceso } from './sucesos';
import { vistaHacia } from './vistas';

type Dibujo = Caminante['dibujo'];

const hacia = (desde: Punto, hasta: Punto): Punto => ({ x: hasta.x - desde.x, y: hasta.y - desde.y });

interface Accion {
  readonly dibujar: OpcionMenu<unknown>['dibujar'];
  readonly etiqueta: () => string;
  readonly mensajeAlTocar: () => string;
  readonly disponible: () => boolean;
  readonly orden?: Orden;
  readonly alCumplir?: () => void;
  readonly alTocar?: () => void;
}

const DURACION_DESVANECIDO = 600;
const DURACION_FUNDIDO_PUERTA = 300;
const PX_FUNDIDO_ENEMIGO = 20;
const AGUA = { hondura: 15, pxHastaLaOrilla: 30 } as const;
const DURACION_AVISO = 4000;
const JINETE_DEL_BOTON = { x: -6, pies: 24, escala: 0.8 } as const;
const SIN_RETRASO: Punto = { x: 0, y: 0 };
const FUEGO_DE_EDIFICIO = { ancho: 80, alto: 50, msEntreLlamas: 22 } as const;
const PLACA_PREVIA = 'placa-previa';
const TECHO_MENU = 97;
const PISO_MENU = 652;
const SUBIDA_AVISO_PRODUCCION = 40;
const SEGUNDOS_ENTRE_ENTREGAS = catalogo.reglas.segundosEntreEntregas;

export class EscenaMision extends Phaser.Scene {
  private nivel!: Nivel;
  private mision!: Mision;
  private grupoElegido: number | null = null;
  private cadencia!: Cadencia;
  private reloj = 0;
  private pasoDeCurva = 0;
  private pasoAlAlcanzar = 0;
  private velocidad = 1;
  private pausada = false;
  private soldados = new Map<number, Caminante>();
  private desvanecidos: { dibujo: Dibujo; resta: number }[] = [];
  private efectos!: EfectosCombate;
  private desvios = new Map<number, Punto>();
  private plantados = new Map<number, { retraso: Punto; plantado: Punto | null }>();
  private ambiente!: Ambiente;
  private curvas!: Curvas;
  private sombras!: Phaser.GameObjects.Graphics;
  private marcas!: Phaser.GameObjects.Graphics;
  private puestos: Lote[] = [];
  private puntosDeMuro: PuntoDeMuro[] = [];
  private botonHeroe: BotonEspecial | null = null;
  private botonColumna: BotonEspecial | null = null;
  private figuraDelHeroe: FiguraDelHeroe | null = null;
  private msHeroeElegido = 0;
  private retaguardia: Lote[] = [];
  private producciones = 0;
  private disparos = 0;
  private canonazos = 0;
  private cargas = 0;
  private barra!: BarraRecursos;
  private mensaje!: Mensaje;
  private aviso = { texto: '', resta: 0 };
  private menu: {
    vista: { actualizar(): void; destruir(): void };
    texto: () => string;
  } | null = null;
  private vuelos = new Set<Phaser.Tweens.TweenChain>();
  private botonVelocidad!: BotonColonial;
  private botonPausa!: BotonColonial;
  private botonSalir!: BotonColonial;
  private botonEfectos!: BotonColonial;
  private botonEmpezar: BotonColonial | null = null;
  private cartas!: CartasTutorial;
  private avisoIngresos!: AvisoIngresos;
  private avisosLejanos!: AvisosLejanos;
  private vigia!: Vigia;
  private camara!: Camara;
  private botonZoom!: BotonZoom;
  private recuadroAbierto = false;
  private yaChocaron = false;
  private yaPasoUno = false;
  private quema: QuemaDelPuente | null = null;
  private caravana!: Caravana;
  private fuegos = new Map<number, Fuego>();
  private velo!: VeloDeSuceso;
  private sonido!: Sonido;

  constructor() {
    super('mision');
  }

  init({ nivel }: { nivel: Nivel }): void {
    this.nivel = nivel;
    const oleadas = opciones.oleadasCortas ? oleadasCortas : nivel.oleadas;
    this.mision = new Mision({ ...nivel, oleadas }, catalogo, ajustesConVentaja(nivel, progreso), opciones.semilla ?? Date.now());
    this.curvas = new Curvas(nivel);
    this.grupoElegido = null;
    this.botonEmpezar = null;
    this.quema = null;
    this.fuegos = new Map();
    this.recuadroAbierto = false;
    this.cadencia = new Cadencia();
    this.reloj = 0;
    this.yaChocaron = false;
    this.yaPasoUno = false;
    this.velocidad = 1;
    this.pausada = false;
    this.soldados = new Map();
    this.desvanecidos = [];
    this.desvios = new Map();
    this.plantados = new Map();
    this.aviso = { texto: '', resta: 0 };
    this.menu = null;
    this.vuelos = new Set();
    this.producciones = 0;
    this.disparos = 0;
    this.canonazos = 0;
    this.cargas = 0;
    this.msHeroeElegido = 0;
    delete this.game.canvas.dataset.disparos;
    delete this.game.canvas.dataset.canonazos;
    delete this.game.canvas.dataset.cargas;
    delete this.game.canvas.dataset.placa;
    delete this.game.canvas.dataset.produjo;
    delete this.game.canvas.dataset.resultado;
    delete this.game.canvas.dataset.pregunta;
  }

  preload(): void {
    cargarDecorado(this, this.nivel);
    cargarSprites(this);
    cargarBotonesColoniales(this);
    cargarBarraRecursos(this);
    cargarMensaje(this);
    cargarCartas(this);
    cargarAncla(this);
    cargarLotes(this);
    cargarSonidos(this);
    if (this.nivel.marcha) cargarCaravana(this);
    if (this.nivel.fortificable) cargarMuros(this);
    if (this.nivel.heroe) cargarHeroe(this, this.nivel.heroe);
  }

  create(): void {
    usarFiltroPixelArt(this);
    this.camara = new Camara(this, this.nivel, {
      puedeMover: () => this.puedeMoverLaCamara,
      puedeMoverConElBorde: () => this.menu === null || this.eligeLugar,
      alMover: () => {
        if (!this.eligeLugar) this.cerrarMenu();
      },
    });
    this.ambiente = new Ambiente(this, this.nivel, dibujarDecorado(this, this.nivel));
    this.sombras = this.add.graphics().setDepth(PROFUNDIDAD.suelo);
    this.marcas = this.add.graphics().setDepth(PROFUNDIDAD.marcas);
    this.efectos = new EfectosCombate(this, this.marcas);
    this.caravana = new Caravana(this, this.sombras, this.marcas);
    this.velo = new VeloDeSuceso(this, this.mapa);
    this.sonido = new Sonido(this, progreso.efectos, this.mapa.ancho);
    this.crearLotes();
    this.crearMuros();
    this.crearInterfaz();
    this.crearHeroe();
    this.crearColumna();
    this.avisoIngresos = new AvisoIngresos(this, this.nivel, this.camara);
    this.avisosLejanos = new AvisosLejanos(this, this.camara);
    this.vigia = new Vigia(this.nivel);
    this.botonZoom = new BotonZoom(this, () => this.camara.alternarZoom());
    this.cartas = new CartasTutorial(this, this.nivel, this.mision, progreso, this.camara, () =>
      this.curvas.trazar(this.nivel.ingresos[0]!),
    );
    if (this.mision.estado === 'preparacion') this.crearPreparacion();
    this.avisar(avisoDeVentaja(this.nivel, progreso));
    this.mostrarPlacaPrevia();

    const guia = crearDepuracion(this, this.nivel).setVisible(opciones.depuracion);
    this.input.keyboard?.on(`${Phaser.Input.Keyboard.Events.KEY_DOWN}D`, () => guia.setVisible(!guia.visible));
    this.publicarEstado();
  }

  private mostrarPlacaPrevia(): void {
    const { id, placaPrevia } = this.nivel;
    const musica = musicaDe(this);
    if (!placaPrevia || progreso.pasoVisto(id, PLACA_PREVIA)) {
      musica.irA('batalla');
      return;
    }
    musica.irA('placa-previa');
    const { titulo, detalle, texto } = placaPrevia;
    const { dataset } = this.game.canvas;
    dataset.placa = PLACA_PREVIA;
    this.recuadroAbierto = true;
    const seguir = () => {
      progreso.marcarPaso(id, PLACA_PREVIA);
      musica.irA('batalla');
      delete dataset.placa;
      this.recuadroAbierto = false;
      cerrar();
    };
    const cerrar = abrirRecuadro(this, {
      titulo,
      detalle,
      placa: texto,
      filas: [[{ tipo: 'principal', texto: textos.seguir, alTocar: seguir }]],
      alCerrar: seguir,
    });
  }

  override update(_: number, deltaReal: number): void {
    this.camara.avanzar(deltaReal);
    if (!this.pausada && !this.recuadroAbierto) this.avanzarCartas(deltaReal);
    this.acomodarBotones();
    const { detiene } = this.cartas;
    this.tweens.paused = detiene;
    const delta = detiene ? 0 : deltaReal;
    this.reloj += delta;
    this.pasoDeCurva = (EFECTOS.pxPorSegundoDeCurva * delta * this.velocidad) / 1000;
    this.pasoAlAlcanzar = (EFECTOS.pxPorSegundoAlAlcanzar * delta * this.velocidad) / 1000;
    const ahora = this.reloj;
    const enMarcha = !this.pausada && this.corre() && !detiene;
    const eventos = this.cadencia.avanzar(this.mision, delta, this.velocidad, !enMarcha);
    eventos.forEach((e) => this.atender(e));
    this.sonido.avanzar(delta, this.pausada || this.cartas.aLaVista, eventos, this.mision);
    this.avisarPrimerChoque();
    this.ambiente.avanzar(this.pausada ? 0 : delta);
    this.sombras.clear();
    this.marcas.clear();
    this.actualizarHeroe(delta);
    this.actualizarColumna();
    const obraAbierta = !this.mision.obraCerrada;
    for (const lote of [...this.puestos, ...this.retaguardia]) lote.ofrecer(obraAbierta);
    this.puntosDeMuro.forEach((p, i) => p.actualizar(this.mision.muros.find((m) => m.punto === i), obraAbierta));
    if (this.quema) this.quema.avanzar(delta, ahora, this.sombras);
    else this.dibujarSoldados(ahora);
    this.dibujarGrupoElegido();
    this.dibujarFuegos(enMarcha ? delta * this.velocidad : 0);
    this.velo.avanzar(this.mision.suceso?.tipo ?? null, this.pausada ? 0 : delta);
    this.puestos.forEach((lote, i) => {
      const canon = this.mision.canones.find((c) => c.puesto === i);
      lote.actualizar(ahora, enMarcha ? delta : 0, canon !== undefined && canon.vida <= 0);
    });
    this.dibujarResistencia();
    this.retaguardia.forEach((lote, i) => {
      const danado = this.mision.productores.some((p) => p.lote === i && p.danado);
      lote.actualizar(ahora, enMarcha ? delta : 0, danado);
    });
    this.desvanecer(this.pausada ? 0 : delta);
    this.efectos.avanzar(this.pausada ? 0 : delta);
    this.actualizarTextos(delta);
    this.avisarIngresos();
    this.avisarPeligros(delta);
  }

  private get mapa(): Tamano {
    return tamanoDe(this.nivel);
  }

  private get puedeMoverLaCamara(): boolean {
    const juega = this.corre() || this.mision.estado === 'preparacion';
    return juega && !this.recuadroAbierto && !this.cartas.aLaVista && !this.cartas.detiene;
  }

  private avisarPeligros(delta: number): void {
    const peligros = this.vigia.mirar(delta, this.mision);
    const avisa = this.mision.estado === 'en-curso' && this.puedeMoverLaCamara;
    this.game.canvas.dataset.peligros = this.avisosLejanos.mostrar(avisa ? peligros : []);
  }

  private avisarIngresos(): void {
    const tapado = this.cartas.aLaVista || this.recuadroAbierto;
    const grupos = tapado ? [] : this.mision.gruposPorVenir;
    this.avisoIngresos.mostrar(grupos, this.reloj / 1000);
    this.game.canvas.dataset.vienen = grupos.map((g) => `${g.ingreso}:${g.unidad}:${g.cantidad}`).join(',');
  }

  private avanzarCartas(delta: number): void {
    this.cartas.avanzar(delta, this.menu !== null);
    if (this.game.canvas.dataset.carta !== this.cartas.abierta) this.publicarEstado();
  }

  private acomodarBotones(): void {
    const { estado, gruposPorColocar } = this.mision;
    const preparando = estado === 'preparacion';
    const arriba = !this.quema && !this.cartas.aLaVista;
    this.botonEmpezar?.mostrar(preparando && arriba && gruposPorColocar === 0);
    this.botonVelocidad.mostrar(!preparando && arriba);
    this.botonPausa.mostrar(!preparando && arriba);
    this.botonPausa.cambiarTexto(this.pausada || estado === 'entre-oleadas' ? textos.seguir : textos.pausa);
    this.botonEfectos.mostrar(this.pausada && arriba);
    this.botonZoom.actualizar(arriba && (this.camara.mapaGrande || !this.camara.alejada), this.camara.alejada);
    this.botonSalir.mostrar(!this.quema && !this.eligeLugar && (preparando || this.pausada || estado === 'entre-oleadas'));
  }

  private get eligeLugar(): boolean {
    const vista = this.menu?.vista;
    return vista instanceof MoverTropa || vista instanceof MarcarPunto;
  }

  private avisarPrimerChoque(): void {
    if (!this.nivel.tropaPrestada || this.yaChocaron) return;
    if (!this.mision.enemigos.some((e) => e.frenadoPor !== null)) return;
    this.yaChocaron = true;
    this.avisar(textos.prestada.choque);
  }

  private avisarPrimerFiltrado(): void {
    if (this.nivel.tropaPrestada && this.mision.filtrados > 0 && !this.yaPasoUno) {
      this.yaPasoUno = true;
      this.avisar(textos.prestada.paso(this.nivel.limiteFiltrados));
    }
  }

  private corre(): boolean {
    return this.mision.estado === 'en-curso' || this.mision.estado === 'entre-oleadas';
  }

  private atender(evento: EventoMision): void {
    if (evento.tipo === 'disparo' || evento.tipo === 'golpe') {
      const soldado = this.soldados.get(evento.id);
      if (soldado) this.efectos.atacar(evento, soldado);
      if (evento.tipo === 'disparo') this.game.canvas.dataset.disparos = String(++this.disparos);
      return;
    }
    if (evento.tipo === 'carga') {
      this.game.canvas.dataset.cargas = String(++this.cargas);
      return;
    }
    if (evento.tipo === 'canonazo') {
      this.efectos.tirarCanon(evento, this.puestos[evento.puesto]!.disparar(evento.hasta));
      this.game.canvas.dataset.canonazos = String(++this.canonazos);
      return;
    }
    if (evento.tipo === 'produccion') {
      this.anunciarProduccion(evento.lote, evento.recurso, evento.cantidad);
    } else if (evento.tipo === 'oleada-superada') {
      this.avisar(textos.entreOleadas.ayuda(evento.ayuda));
      for (const r of Object.keys(evento.ayuda) as Recurso[]) this.barra.latir(r);
    } else if (evento.tipo === 'fin') {
      this.terminar();
    } else if (evento.tipo === 'suceso') {
      this.avisar(textos.sucesos[evento.suceso].enCurso);
    } else {
      this.despedir(evento.id);
      if (evento.tipo === 'filtrado') this.avisarPrimerFiltrado();
      if (evento.tipo === 'desercion') this.avisar(textos.desercion);
      if (evento.tipo === 'perdido' && this.nivel.marcha?.unidad === 'carreta') this.avisar(textos.carretaPerdida);
    }
    this.publicarEstado();
  }

  private crearLotes(): void {
    this.puestos = this.nivel.puestos.map(
      (centro, i) => new Lote(this, centro, 'lote-tropa', () => this.tocarPuesto(i), this.nivel.puestosDeCanon?.includes(i)),
    );
    this.retaguardia = this.nivel.retaguardia.map(
      (centro, i) => new Lote(this, centro, 'lote-produccion', () => this.tocarRetaguardia(i)),
    );
  }

  private crearMuros(): void {
    this.puntosDeMuro = !this.nivel.fortificable
      ? []
      : this.nivel.muros.map((centro, i) => new PuntoDeMuro(this, centro, this.mision.rumboEn(centro), () => this.tocarMuro(i)));
  }

  private crearHeroe(): void {
    const { heroe, lugarDelHeroe } = this.nivel;
    this.botonHeroe = heroe
      ? new BotonEspecial(this, {
          nombre: textos.heroes[heroe].nombre,
          dibujarIcono: ({ x, y }) => this.add.image(x, y, claveIcono('oleada')).setScale(1.5),
          alTocar: () => this.tocarHeroe(heroe),
        })
      : null;
    this.figuraDelHeroe = heroe && lugarDelHeroe ? new FiguraDelHeroe(this, heroe, lugarDelHeroe) : null;
  }

  private tocarHeroe(heroe: IdHeroe): void {
    if (this.msHeroeElegido > 0) {
      this.msHeroeElegido = 0;
      this.cumplir({ tipo: 'alentar' }, () => this.avisar(textos.heroes[heroe].enCurso));
      return;
    }
    this.cerrarMenu();
    this.msHeroeElegido = DURACION_AVISO;
    this.avisar(textos.heroes[heroe].explica(this.mision.heroe?.segundos ?? 0));
  }

  private actualizarHeroe(delta: number): void {
    const { mision } = this;
    this.msHeroeElegido = Math.max(0, this.msHeroeElegido - delta);
    const { segundosDeAliento, alientosLibres } = mision;
    this.botonHeroe?.actualizar({
      visible: this.corre() || this.cartas.aLaVista,
      quedan: alientosLibres,
      sirve: alientosLibres > 0 || segundosDeAliento > 0,
      elegido: this.msHeroeElegido > 0,
      parteEnCurso: segundosDeAliento / (mision.heroe?.segundos ?? 1),
    });
    this.figuraDelHeroe?.actualizar(this.reloj / 1000, segundosDeAliento > 0, this.sombras);
  }

  private crearColumna(): void {
    this.botonColumna = this.nivel.columna
      ? new BotonEspecial(this, {
          nombre: textos.columna.nombre,
          dibujarIcono: ({ x, y }) => crearSprite(this, 'jinete_criollo', 'este', x + JINETE_DEL_BOTON.x, y + JINETE_DEL_BOTON.pies, JINETE_DEL_BOTON.escala),
          alTocar: () => this.tocarColumna(),
        })
      : null;
  }

  private tocarColumna(): void {
    const yaElegia = this.menu?.vista instanceof MarcarPunto;
    this.cerrarMenu();
    if (yaElegia) return;
    const motivo = this.mision.rechazoDeColumna;
    if (motivo) {
      this.avisar(textos.rechazos[motivo]);
      return;
    }
    const vista = new MarcarPunto(this, {
      mapa: this.mapa,
      tramos: this.calles(),
      textoCancelar: textos.columna.cancelar,
      alTocar: (a) => this.mandarColumna(a),
      alCancelar: () => this.cerrarMenu(),
    });
    this.menu = { vista, texto: () => textos.columna.marcar };
  }

  private mandarColumna(a: Punto): void {
    const respuesta = this.mision.ordenar({ tipo: 'mandar-columna', a });
    if (!respuesta.ok && respuesta.motivo === 'fuera-del-camino') {
      if (this.menu) this.menu.texto = () => textos.rechazos[respuesta.motivo];
      return;
    }
    this.avisar(respuesta.ok ? textos.columna.enCurso : textos.rechazos[respuesta.motivo]);
    this.publicarEstado();
    this.cerrarMenu();
  }

  private actualizarColumna(): void {
    const { columnasLibres, segundosDeColumna, rechazoDeColumna } = this.mision;
    this.botonColumna?.actualizar({
      visible: this.corre() || this.cartas.aLaVista,
      quedan: columnasLibres,
      sirve: rechazoDeColumna === null || segundosDeColumna > 0,
      elegido: this.menu?.vista instanceof MarcarPunto,
      parteEnCurso: segundosDeColumna / (this.nivel.columna?.segundos ?? 1),
    });
  }

  private calles(): TramoDeCalle[] {
    const { tramos, nodos } = this.nivel;
    return tramos.map(({ desde, hasta }) => [nodos[desde]!, nodos[hasta]!]);
  }

  private crearInterfaz(): void {
    this.barra = new BarraRecursos(this, (nombre) => this.avisar(nombre), this.nivel.recursos, this.nivel.marcha ? 'salvados' : 'filtrados');
    this.mensaje = new Mensaje(this);
    const profundidad = PROFUNDIDAD.barra;
    this.botonVelocidad = crearBotonColonial(this, {
      tipo: 'chico',
      x: 1098,
      y: 51,
      texto: textos.velocidad(1),
      profundidad,
      alTocar: () => {
        this.velocidad = this.velocidad === 1 ? 2 : 1;
        this.botonVelocidad.cambiarTexto(textos.velocidad(this.velocidad));
      },
    });
    this.botonPausa = crearBotonColonial(this, {
      tipo: 'chico-azul',
      x: 1214,
      y: 51,
      texto: textos.pausa,
      profundidad,
      alTocar: () => {
        if (this.mision.estado === 'entre-oleadas') this.seguir();
        else this.alternarPausa();
      },
    });
    this.botonSalir = crearBotonColonial(this, {
      ...BOTON_SALIR,
      texto: textos.salir,
      profundidad,
      alTocar: () => this.salir(),
    });
    const { efectos } = textos.opciones;
    this.botonEfectos = crearBotonColonial(this, {
      ...BOTON_EFECTOS,
      texto: efectos(progreso.efectos),
      profundidad,
      alTocar: () => {
        progreso.ponerEfectos(!progreso.efectos);
        this.sonido.activar(progreso.efectos);
        this.botonEfectos.cambiarTexto(efectos(progreso.efectos));
      },
    });
  }

  private hayBatallaEnCurso(): boolean {
    const { estado, oleada, pabellones, productores, canones, muros } = this.mision;
    return estado === 'en-curso' || (estado === 'entre-oleadas' && oleada + pabellones.length + productores.length + canones.length + muros.length > 0);
  }

  private salir(): void {
    const { enObra } = this;
    const alMapa = () => (enObra ? this.scene.start('inicio') : alTerminarEpisodio(this, this.nivel.id, false));
    if (!this.hayBatallaEnCurso()) {
      alMapa();
      return;
    }
    this.cerrarMenu();
    this.recuadroAbierto = true;
    const { dataset } = this.game.canvas;
    dataset.pregunta = 'salir';
    const { titulo, detalle, quedarse, alInicio } = textos.dejarBatalla;
    const quedarme = () => {
      this.recuadroAbierto = false;
      delete dataset.pregunta;
      cerrar();
    };
    const cerrar = abrirRecuadro(this, {
      titulo: enObra ? alInicio : titulo,
      detalle,
      filas: [
        [
          { tipo: 'principal', texto: quedarse, alTocar: quedarme },
          { tipo: 'secundario', texto: textos.salir, alTocar: alMapa },
        ],
      ],
      alCerrar: quedarme,
    });
  }

  private get enObra(): boolean {
    return nivelesEnObra.includes(this.nivel);
  }

  private seguir(): void {
    this.cumplir({ tipo: 'seguir' }, () => {
      this.aviso.resta = 0;
    });
  }

  private crearPreparacion(): void {
    this.botonEmpezar = crearBotonColonial(this, {
      ...BOTON_EMPEZAR,
      texto: textos.prestada.empezar,
      profundidad: PROFUNDIDAD.barra,
      alTocar: () => this.empezar(),
    });
    this.nivel.reuniones?.forEach(({ x, y }, puesto) => {
      this.add
        .zone(x, y, TACTIL, TACTIL)
        .setInteractive()
        .on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => {
          if (this.mision.grupos.includes(puesto)) this.tocarGrupoPrestado(puesto);
        });
    });
  }

  private empezar(): void {
    this.grupoElegido = null;
    this.cumplir({ tipo: 'empezar' });
  }

  private tocarGrupoPrestado(puesto: number): void {
    const { mision, grupoElegido } = this;
    if (mision.estado !== 'preparacion') return;
    if (mision.grupos.includes(puesto)) {
      this.grupoElegido = grupoElegido === puesto ? null : puesto;
      return;
    }
    this.grupoElegido = null;
    this.cumplir(
      grupoElegido === null
        ? { tipo: 'colocar', puesto }
        : { tipo: 'mover', desde: grupoElegido, hasta: puesto },
      () => this.retirarSoldados(),
    );
    this.puestos.forEach((lote, i) => lote.atenuar(mision.grupos.includes(i)));
  }

  private dibujarGrupoElegido(): void {
    const puesto = this.grupoElegido;
    if (puesto === null) return;
    this.marcas.lineStyle(6, COLOR.resaltado);
    for (const { x, y } of [this.nivel.puestos[puesto]!, this.nivel.reuniones?.[puesto] ?? this.nivel.puestos[puesto]!]) {
      this.marcas.strokeRoundedRect(x - 50, y - 50, 100, 100, 12);
    }
  }

  private alternarPausa(): void {
    if (this.mision.estado !== 'en-curso') return;
    this.pausada = !this.pausada;
    for (const vuelo of this.vuelos) {
      if (this.pausada) vuelo.pause();
      else vuelo.resume();
    }
    this.publicarEstado();
  }

  private tocarPuesto(puesto: number): void {
    if (this.nivel.tropaPrestada) {
      this.tocarGrupoPrestado(puesto);
      return;
    }
    const lote = this.puestos[puesto]!;
    const pabellon = this.mision.pabellones.find((p) => p.puesto === puesto);
    if (pabellon) {
      this.abrirMenuPabellon(lote, pabellon);
      return;
    }
    const canon = this.mision.canones.find((c) => c.puesto === puesto);
    if (canon) {
      this.abrirMenuCanon(lote, canon);
      return;
    }
    if (this.obraImposible(puesto)) return;
    this.abrirMenu(lote, () => (this.nivel.puestosDeCanon?.includes(puesto) ? textos.elegirPuesto : textos.elegirTropa), [
      ...this.nivel.pabellones.map((tipo) => {
        const { costo } = catalogo.pabellones[tipo];
        const tropa = this.mision.tropaDe(tipo);
        return this.accionConCosto(textos.tropas[tropa], costo, {
          dibujar: (c) => [new Caminante(this, tropa, 'sur').dibujo.setPosition(c.x, c.y + 36)],
          orden: { tipo: 'construir', puesto, pabellon: tipo },
          alCumplir: () => {
            lote.construir(tipo);
            lote.mostrarNivel(tipo, 1);
          },
        });
      }),
      this.accionEmplazar(lote, puesto),
    ]);
  }

  private obraImposible(puesto?: number): boolean {
    const quemado = puesto !== undefined && this.mision.quemados.has(puesto);
    if (!quemado && !this.mision.obraCerrada) return false;
    this.cerrarMenu();
    this.avisar(textos.rechazos[quemado ? 'puesto-quemado' : 'obra-cerrada']);
    return true;
  }

  private accionQuemar(lote: Lote, edificio: Pabellon | Canon): Accion[] {
    const { puesto } = edificio;
    if (!this.mision.quedoAtras(puesto)) return [];
    const explica = () => textos.quemar.explica(this.mision.devolucion(edificio).madera ?? 0);
    return [
      {
        dibujar: (c) => [dibujarLlama(this, c)],
        etiqueta: () => textos.quemar.accion,
        mensajeAlTocar: explica,
        disponible: () => true,
        orden: { tipo: 'quemar', puesto },
        alCumplir: () => {
          lote.vaciar();
          lote.atenuar(true);
          const { x, y } = lote.centro;
          const { ancho, alto, msEntreLlamas } = FUEGO_DE_EDIFICIO;
          this.fuegos.set(puesto, new Fuego(this, { x: x - ancho / 2, y: y - alto / 2, ancho, alto }, msEntreLlamas));
          this.avisar(textos.quemar.enCurso);
        },
      },
    ];
  }

  private dibujarFuegos(delta: number): void {
    for (const [puesto, fuego] of this.fuegos) {
      const arde = this.mision.incendios.some((i) => i.puesto === puesto);
      if (arde && delta > 0) fuego.encender(delta);
      fuego.avanzar(delta);
      if (!arde && fuego.apagado) this.fuegos.delete(puesto);
    }
  }

  private accionEmplazar(lote: Lote, puesto: number): Accion {
    if (!this.nivel.puestosDeCanon) {
      return {
        dibujar: (c) => [this.dibujarCanon(c).setAlpha(0.6)],
        etiqueta: () => textos.proximamente,
        mensajeAlTocar: () => textos.artilleriaPronto,
        disponible: () => false,
      };
    }
    if (!this.nivel.puestosDeCanon.includes(puesto)) {
      return {
        dibujar: (c) => [this.dibujarCanon(c).setAlpha(0.6)],
        etiqueta: () => textos.artilleria,
        mensajeAlTocar: () => textos.rechazos['sin-emplazamiento'],
        disponible: () => false,
      };
    }
    return this.accionConCosto(textos.artilleria, this.mision.costoCanon(), {
      dibujar: (c) => [this.dibujarCanon(c)],
      orden: { tipo: 'emplazar', puesto },
      alCumplir: () => {
        lote.construir('artilleria');
        lote.mostrarNivel('artilleria', 1);
      },
    });
  }

  private tocarMuro(punto: number): void {
    const { mision } = this;
    const { niveles, levantar, estado, roto, sano, atacado } = textos.muro;
    const lugar = { centro: this.nivel.muros[punto]! };
    const muro = mision.muros.find((m) => m.punto === punto);
    if (!muro) {
      if (this.obraImposible()) return;
      this.abrirMenu(lugar, () => levantar, [
        this.accionConCosto(niveles[0]!, catalogo.muro.costoPorNivel[0]!, {
          dibujar: (c) => [this.dibujarMuroEnMenu(c, 1)],
          orden: { tipo: 'levantar-muro', punto },
        }),
      ]);
      return;
    }
    const resiste = () => Math.ceil((100 * Math.max(0, muro.vida)) / muro.vidaMaxima);
    const costo = mision.costoMejorarMuro(muro);
    const puedeMejorar = () => muro.vida > 0 && costo !== null && alcanza(mision.recursos, costo);
    const puedeReparar = () =>
      muro.vida < muro.vidaMaxima && !mision.atacado(muro) && alcanza(mision.recursos, mision.costoRepararMuro(muro));
    this.abrirMenu(lugar, () => (muro.vida > 0 ? estado(niveles[muro.nivel - 1]!, resiste()) : roto), [
      {
        dibujar: (c) => [this.dibujarMuroEnMenu(c, Math.min(niveles.length, muro.nivel + 1))],
        etiqueta: () => (costo ? textos.mejorar : textos.nivelMaximo),
        mensajeAlTocar: () => {
          if (!costo) return textos.nivelMaximo;
          if (muro.vida <= 0) return textos.rechazos['muro-roto'];
          return puedeMejorar() ? textos.cuesta(niveles[muro.nivel]!, costo) : textos.noAlcanza(costo);
        },
        disponible: puedeMejorar,
        orden: { tipo: 'mejorar-muro', punto },
      },
      {
        dibujar: ({ x, y }) => [dibujarMartillo(this, x, y)],
        etiqueta: () => textos.reparar,
        mensajeAlTocar: () => {
          if (muro.vida >= muro.vidaMaxima) return sano;
          if (mision.atacado(muro)) return atacado;
          const pide = mision.costoRepararMuro(muro);
          return puedeReparar() ? textos.repara(pide) : textos.noAlcanza(pide);
        },
        disponible: puedeReparar,
        orden: { tipo: 'reparar-muro', punto },
      },
    ]);
  }

  private dibujarMuroEnMenu({ x, y }: Punto, nivel: number): Phaser.GameObjects.Image {
    return crearMuro(this, nivel, x, y + 16).setScale(0.6);
  }

  private abrirMenuCanon(lote: Lote, canon: Canon): void {
    const { puesto } = canon;
    const roto = canon.vida <= 0;
    const estado = () =>
      canon.vida <= 0
        ? textos.canonDanado
        : this.mision.hostigado(canon)
          ? textos.canonHostigado
          : textos.estadoCanon(canon.nivel, Math.ceil((100 * canon.vida) / canon.vidaMaxima));
    this.abrirMenu(lote, estado, [
      roto
        ? this.accionReparar(canon, { tipo: 'reparar-canon', puesto })
        : this.accionMejorar(canon, { tipo: 'mejorar', puesto }, () => lote.mostrarNivel('artilleria', canon.nivel)),
      this.accionVender(canon, { tipo: 'vender', puesto }, () => lote.vaciar()),
      ...this.accionQuemar(lote, canon),
    ]);
    this.acompanarMenu(this.dibujarZonasDeTiro(canon));
  }

  private dibujarZonasDeTiro(canon: Canon): Phaser.GameObjects.Graphics {
    const { alcanceMinimo, gradosDeTiro } = catalogo.artilleria;
    const alcance = this.mision.alcanceCanon(canon);
    const abertura = Phaser.Math.DegToRad(gradosDeTiro);
    const zonas = this.add.graphics().setDepth(PROFUNDIDAD.marcas);
    for (const rumbo of [0, Math.PI]) {
      const trazar = () =>
        zonas
          .beginPath()
          .arc(canon.x, canon.y, alcance, rumbo - abertura, rumbo + abertura)
          .arc(canon.x, canon.y, alcanceMinimo, rumbo + abertura, rumbo - abertura, true)
          .closePath();
      zonas.fillStyle(COLOR.papel, 0.22);
      trazar().fillPath();
      zonas.lineStyle(9, COLOR.tinta, 0.5);
      trazar().strokePath();
      zonas.lineStyle(5, COLOR.papel);
      trazar().strokePath();
    }
    return zonas;
  }

  private acompanarMenu(pieza: Phaser.GameObjects.GameObject): void {
    if (!this.menu) return;
    const { vista } = this.menu;
    this.menu.vista = {
      actualizar: () => vista.actualizar(),
      destruir: () => {
        vista.destruir();
        pieza.destroy();
      },
    };
  }

  private accionRetirada(pabellon: Pabellon): Accion[] {
    const { mision } = this;
    if (!this.nivel.retiradaFingida || mision.retiradaUsada) return [];
    const disponible = () => mision.puedeFingirRetirada(pabellon);
    return [
      {
        dibujar: (c) => [this.dibujarVuelta(c)],
        etiqueta: () => textos.retirada.accion,
        mensajeAlTocar: () => (disponible() ? textos.retirada.explica : textos.rechazos['nadie-los-sigue']),
        disponible,
        orden: { tipo: 'fingir-retirada', puesto: pabellon.puesto },
        alCumplir: () => this.avisar(textos.retirada.enCurso),
      },
    ];
  }

  private dibujarVuelta({ x, y }: Punto): Phaser.GameObjects.Graphics {
    const g = this.add.graphics({ x, y }).lineStyle(7, COLOR.tinta);
    g.beginPath().arc(2, 0, 15, -Math.PI / 2, Math.PI / 2).strokePath();
    g.lineBetween(2, 15, -16, 15).lineBetween(2, -15, -8, -15);
    return g.fillStyle(COLOR.tinta).fillTriangle(-24, -15, -7, -27, -7, -3);
  }

  private dibujarResistencia(): void {
    for (const { x, y, vida, vidaMaxima } of this.mision.canones) {
      if (vida > 0 && vida < vidaMaxima) dibujarVida(this.marcas, x, y + BASE_EDIFICIO['lote-tropa'], vida / vidaMaxima, false);
    }
    for (const { x, y, vida, vidaMaxima } of this.mision.muros) {
      if (vida > 0 && vida < vidaMaxima) dibujarVida(this.marcas, x, y + PIES_BAJO_CAMINO, vida / vidaMaxima, false);
    }
  }

  private abrirMenuPabellon(lote: Lote, pabellon: Pabellon): void {
    const { mision } = this;
    const { puesto } = pabellon;
    const estado = () =>
      pabellon.sinRecursos
        ? textos.sinReemplazos
        : textos.estadoTropa(textos.tropas[mision.tropaDe(pabellon.tipo)], pabellon.nivel, this.presentes(puesto), mision.dotacion(pabellon));
    this.abrirMenu(lote, estado, [
      this.accionMejorar(pabellon, { tipo: 'mejorar', puesto }, () =>
        lote.mostrarNivel(pabellon.tipo, pabellon.nivel),
      ),
      this.accionVender(pabellon, { tipo: 'vender', puesto }, () => {
        lote.vaciar();
        this.retirarSoldados();
      }),
      {
        dibujar: (c) => [this.add.image(c.x, c.y, 'ancla')],
        etiqueta: () => textos.moverTropa,
        mensajeAlTocar: estado,
        disponible: () => true,
        alTocar: () => this.elegirAncla(pabellon),
      },
      ...this.accionConvertir(lote, pabellon),
      ...this.accionRetirada(pabellon),
      ...this.accionQuemar(lote, pabellon),
    ]);
    this.acompanarMenu(dibujarAncla(this, mision.puntoDelAncla(pabellon)));
    const alcance = this.dibujarAlcanceDeTiro(pabellon);
    if (alcance) this.acompanarMenu(alcance);
  }

  private dibujarAlcanceDeTiro(pabellon: Pabellon): Phaser.GameObjects.Graphics | null {
    const alcance = this.mision.alcanceDeTiro(pabellon);
    if (alcance === null) return null;
    const { x, y } = this.mision.puntoDelAncla(pabellon);
    return this.add
      .graphics()
      .setDepth(PROFUNDIDAD.marcas)
      .fillStyle(COLOR.papel, 0.22)
      .fillCircle(x, y, alcance)
      .lineStyle(9, COLOR.tinta, 0.5)
      .strokeCircle(x, y, alcance)
      .lineStyle(5, COLOR.papel)
      .strokeCircle(x, y, alcance);
  }

  private mostrarAlcanceUnRato(pabellon: Pabellon): void {
    const alcance = this.dibujarAlcanceDeTiro(pabellon);
    if (!alcance) return;
    this.avisar(textos.tiranDeLejos);
    this.tweens.add({ targets: alcance, alpha: 0, delay: DURACION_AVISO, duration: DURACION_FUNDIDO_PUERTA, onComplete: () => alcance.destroy() });
  }

  private accionConvertir(lote: Lote, pabellon: Pabellon): Accion[] {
    const { mision } = this;
    const conversion = mision.conversionDe(pabellon);
    if (!conversion) return [];
    const { a, costo } = conversion;
    const tropa = mision.tropaDe(a);
    const disponible = () => alcanza(mision.recursos, costo);
    return [
      {
        dibujar: (c) => [new Caminante(this, tropa, 'sur').dibujo.setPosition(c.x, c.y + 36)],
        etiqueta: () => textos.convertir,
        mensajeAlTocar: () => (disponible() ? textos.convierte(textos.tropas[tropa], costo) : textos.noAlcanza(costo)),
        disponible,
        orden: { tipo: 'convertir', puesto: pabellon.puesto },
        alCumplir: () => {
          lote.construir(a);
          lote.mostrarNivel(a, pabellon.nivel);
          this.mostrarAlcanceUnRato(pabellon);
        },
      },
    ];
  }

  private elegirAncla(pabellon: Pabellon): void {
    this.cerrarMenu();
    const { mision, nivel } = this;
    const { puesto } = pabellon;
    const vista = new MoverTropa(this, {
      centro: nivel.puestos[puesto]!,
      mapa: this.mapa,
      tramos: this.calles(),
      radio: () => mision.radioDelAncla(pabellon),
      radioSiguiente: () => mision.radioDelAnclaSiguiente(pabellon),
      ancla: () => mision.puntoDelAncla(pabellon),
      textoListo: textos.listo,
      alTocar: (a) => {
        const { ok } = mision.ordenar({ tipo: 'mover-tropa', puesto, a });
        this.publicarEstado();
        return ok;
      },
      alCerrar: () => this.cerrarMenu(),
    });
    this.menu = { vista, texto: () => textos.tocarCalle };
  }

  private abrirMenuProductor(lote: Lote, productor: Productor): void {
    const { mision } = this;
    const { tipo, lote: numero } = productor;
    const estado = () =>
      productor.danado
        ? textos.danado
        : textos.rinde(
            mision.cantidadPorEntrega(productor),
            SEGUNDOS_ENTRE_ENTREGAS,
            mision.cantidadPorOleada(productor),
          );
    this.abrirMenu(lote, estado, [
      productor.danado
        ? this.accionReparar(productor, { tipo: 'reparar-lote', lote: numero })
        : this.accionMejorar(productor, { tipo: 'mejorar-lote', lote: numero }),
      this.accionVender(productor, { tipo: 'vender-lote', lote: numero }, () => lote.vaciar()),
      {
        dibujar: (c) => this.dibujarRinde(c, catalogo.produccion[tipo].recurso, mision.cantidadPorEntrega(productor)),
        etiqueta: () => textos.nivel(productor.nivel),
        mensajeAlTocar: estado,
        disponible: () => !productor.danado,
      },
    ]);
  }

  private accionMejorar(edificio: Pabellon | Productor | Canon, orden: Orden, alCumplir?: () => void): Accion {
    const { mision } = this;
    const costo = mision.costoMejora(edificio);
    const alcanzaPara = () => costo !== null && alcanza(mision.recursos, costo);
    return {
      dibujar: ({ x, y }) => [this.add.image(x, y, 'banderin', IMAGEN_ENTERA)],
      etiqueta: () => (costo ? textos.mejorar : textos.nivelMaximo),
      mensajeAlTocar: () => {
        if (!costo) return textos.nivelMaximo;
        return alcanzaPara() ? textos.mejora(edificio.nivel + 1, costo) : textos.noAlcanza(costo);
      },
      disponible: alcanzaPara,
      orden,
      ...(alCumplir && { alCumplir }),
    };
  }

  private accionReparar(edificio: Productor | Canon, orden: Orden): Accion {
    const costo = this.mision.costoReparar(edificio);
    const disponible = () => alcanza(this.mision.recursos, costo);
    return {
      dibujar: ({ x, y }) => [dibujarMartillo(this, x, y)],
      etiqueta: () => textos.reparar,
      mensajeAlTocar: () => (disponible() ? textos.repara(costo) : textos.noAlcanza(costo)),
      disponible,
      orden,
    };
  }

  private accionVender(edificio: Pabellon | Productor | Canon, orden: Orden, alCumplir: () => void): Accion {
    const vuelve = () => this.mision.devolucion(edificio);
    return {
      dibujar: (c) => this.dibujarRinde(c, 'madera', vuelve().madera ?? 0),
      etiqueta: () => textos.vender,
      mensajeAlTocar: () => textos.devuelveMadera(vuelve().madera ?? 0),
      disponible: () => true,
      orden,
      alCumplir,
    };
  }

  private tocarRetaguardia(numero: number): void {
    if (!this.corre()) return;
    const lote = this.retaguardia[numero]!;
    const productor = this.mision.productores.find((p) => p.lote === numero);
    if (productor) {
      this.abrirMenuProductor(lote, productor);
      return;
    }
    if (this.obraImposible()) return;
    const panel = new PanelConstruccion<TipoProduccion>(this, {
      titulo: textos.elegirEdificio,
      textoCerrar: textos.cerrar,
      textoConstruir: textos.construir,
      textoConfirmar: textos.confirmar,
      recursos: () => this.mision.recursos,
      fichas: this.nivel.produccion.map((tipo) => {
        const { costo, recurso, cantidadPorNivel, cantidadPorOleada } = catalogo.produccion[tipo];
        return {
          valor: tipo,
          nombre: textos.produccion[tipo],
          imagen: claveEdificio(tipo),
          costo,
          recurso,
          rinde: [
            textos.cadaCuanto(cantidadPorNivel[0] ?? 0, SEGUNDOS_ENTRE_ENTREGAS),
            textos.porOleada(cantidadPorOleada?.[0] ?? 0),
          ],
        };
      }),
      alConfirmar: (tipo) =>
        this.cumplir({ tipo: 'producir', lote: numero, edificio: tipo }, () => lote.construir(tipo)),
      alCerrar: () => this.cerrarMenu(),
    });
    this.menu = { vista: panel, texto: () => '' };
  }

  private cumplir(orden: Orden, alCumplir?: () => void): void {
    const respuesta = this.mision.ordenar(orden);
    if (respuesta.ok) {
      this.sonido.cumplida(orden, this.lugarDe(orden).x);
      alCumplir?.();
    } else this.avisar(textos.rechazos[respuesta.motivo]);
    this.publicarEstado();
    this.cerrarMenu();
  }

  private lugarDe(orden: Orden): Punto {
    if ('puesto' in orden) return this.nivel.puestos[orden.puesto]!;
    if ('lote' in orden) return this.nivel.retaguardia[orden.lote]!;
    if ('punto' in orden) return this.nivel.muros[orden.punto]!;
    return { x: this.mapa.ancho / 2, y: this.mapa.alto / 2 };
  }

  private accionConCosto(
    nombre: string,
    costo: Partial<Recursos>,
    resto: Pick<Accion, 'dibujar' | 'orden' | 'alCumplir'>,
  ): Accion {
    const disponible = () => alcanza(this.mision.recursos, costo);
    return {
      ...resto,
      etiqueta: () => nombre,
      mensajeAlTocar: () => (disponible() ? textos.cuesta(nombre, costo) : textos.noAlcanza(costo)),
      disponible,
    };
  }

  private dibujarCanon({ x, y }: Punto): Phaser.GameObjects.Image {
    return this.add.image(x, y - 10, claveArtilleria('canon'));
  }

  private dibujarRinde({ x, y }: Punto, recurso: Recurso, cantidad: number) {
    return [
      this.add.image(x, y - 14, claveIcono(recurso)),
      this.add.text(x, y + 18, textos.suma(cantidad), letra(TAMANO.barra, TINTA, PESO.titulo)).setOrigin(0.5),
    ];
  }

  private abrirMenu(lote: Pick<Lote, 'centro'>, ayuda: () => string, acciones: readonly Accion[]): void {
    if (!this.corre()) return;
    const circular = new MenuCircular<Accion>(this, {
      centro: this.camara.aPantalla(lote.centro),
      techo: TECHO_MENU,
      piso: PISO_MENU,
      textoCerrar: textos.cerrar,
      textoConfirmar: textos.confirmar,
      opciones: acciones.map((a) => ({
        valor: a,
        etiqueta: a.etiqueta,
        dibujar: a.dibujar,
        disponible: a.disponible,
        soloInforma: !a.orden && !a.alTocar,
        sinConfirmar: a.alTocar !== undefined,
      })),
      alElegir: (a) => {
        if (this.menu) this.menu.texto = a.mensajeAlTocar;
      },
      alConfirmar: (a) => {
        a.alTocar?.();
        if (!a.orden) return;
        this.cumplir(a.orden, a.alCumplir);
      },
      alCerrar: () => this.cerrarMenu(),
    });
    this.menu = { vista: circular, texto: ayuda };
  }

  private retirarSoldados(): void {
    const presentes = new Set([...this.mision.tropas, ...this.mision.enemigos].map((u) => u.id));
    for (const id of [...this.soldados.keys()]) if (!presentes.has(id)) this.despedir(id);
  }

  private despedir(id: number): void {
    const soldado = this.soldados.get(id);
    this.soldados.delete(id);
    this.curvas.olvidar(id);
    this.desvios.delete(id);
    const dibujo = soldado?.dibujo ?? this.caravana.soltar(id);
    if (!dibujo) return;
    this.tweens.killTweensOf(dibujo);
    this.desvanecidos.push({ dibujo, resta: DURACION_DESVANECIDO });
  }

  private cerrarMenu(): void {
    this.menu?.vista.destruir();
    this.menu = null;
  }

  private anunciarProduccion(lote: number, recurso: Recurso, cantidad: number): void {
    const terreno = this.retaguardia[lote];
    if (!terreno) return;
    this.game.canvas.dataset.produjo = String(++this.producciones);
    const icono = this.add.image(-24, 0, claveIcono(recurso));
    const texto = this.add
      .text(0, 0, textos.suma(cantidad), {
        ...letra(TAMANO.ayuda, PAPEL, PESO.titulo),
        stroke: TINTA,
        strokeThickness: 6,
      })
      .setOrigin(0, 0.5);
    const desde = this.camara.aPantalla({ x: terreno.centro.x, y: terreno.techo });
    const y = Math.max(desde.y + 30, TECHO_MENU + 20 + SUBIDA_AVISO_PRODUCCION);
    const cartel = this.add.container(desde.x, y, [icono, texto]).setDepth(PROFUNDIDAD.barra + 1);
    const contador = this.barra.centroIcono(recurso);
    const vuelo = this.tweens.chain({
      targets: cartel,
      tweens: [
        { y: y - SUBIDA_AVISO_PRODUCCION, duration: 600, ease: 'Quad.easeOut' },
        {
          x: contador.x + 24,
          y: contador.y,
          duration: 700,
          ease: 'Cubic.easeInOut',
        },
      ],
      onComplete: () => {
        cartel.destroy();
        this.vuelos.delete(vuelo);
        this.barra.latir(recurso);
      },
    });
    this.vuelos.add(vuelo);
  }

  private dibujarSoldados(ahora: number): void {
    const { tropas, enemigos, canones, protegidos } = this.mision;
    for (const p of protegidos) this.caravana.dibujar(p, this.enCurva(p, this.interpolar(p)), ahora);
    for (const t of tropas) {
      const rival = enemigos.find((e) => e.id === (t.frenaA ?? t.apunta?.blanco));
      this.dibujarSoldado(t, t.tipo, rival ? hacia(t, rival) : this.mision.frente(t.puesto), ahora);
    }
    if (this.mision.estado === 'victoria') enemigos.forEach((e) => this.despedir(e.id));
    else for (const e of enemigos) {
      const rival = [...tropas, ...protegidos, ...canones].find((b) => b.id === (e.frenadoPor ?? e.apunta?.blanco ?? e.acosa));
      this.dibujarSoldado(e, e.unidad, rival ? hacia(e, rival) : e.tramo.direccion, ahora);
    }
  }

  private interpolar(u: Tropa | Enemigo | Protegido): Punto {
    const { parte } = this.cadencia;
    return { x: Phaser.Math.Linear(u.xPrevio, u.x, parte), y: Phaser.Math.Linear(u.yPrevio, u.y, parte) };
  }

  private dibujarSoldado(u: Tropa | Enemigo, unidad: string, mira: Punto, ahora: number): void {
    const empuje = this.efectos.desvio(u.id);
    const ataque = this.efectos.rumboDeAtaque(u.id);
    const enCalle = this.enCurva(u, this.interpolar(u));
    const suelo = this.plantarAlAtacar(u.id, enCalle, ataque !== null);
    const x = suelo.x + empuje.x;
    const pies = suelo.y + empuje.y + PIES_BAJO_CAMINO;
    const paso = { x: u.x - u.xPrevio, y: u.y - u.yPrevio };
    const avance = Math.hypot(paso.x, paso.y) > 0.01 ? paso : null;
    const enPuerta = 'formado' in u && !u.formado;
    let soldado = this.soldados.get(u.id);
    if (!soldado || soldado.unidad !== unidad) {
      const inicial = avance ?? mira;
      const reemplaza = soldado !== undefined;
      soldado?.dibujo.destroy();
      soldado = new Caminante(this, unidad, vistaHacia(inicial.x, inicial.y) ?? 'sur', u.id);
      this.soldados.set(u.id, soldado);
      if (!reemplaza && (enPuerta || this.mision.estado === 'preparacion')) this.aparecer(soldado.dibujo);
    }
    soldado.mover({ x, pies, avance, miraQuieto: mira, ahoraMs: ahora, apunta: u.apunta !== null, ataque });
    if (this.nivel.agua && 'tramo' in u) {
      soldado.dibujo.setAlpha(Math.min(1, u.distanciaRecorrida / PX_FUNDIDO_ENEMIGO));
    }
    const hundido = this.hondura(x);
    soldado.hundir(hundido);
    const { alpha } = soldado.dibujo;
    if ('formado' in u && this.mision.segundosDeAliento > 0) dibujarAliento(this.sombras, x, pies, ahora / 1000);
    if (hundido > 0) dibujarOnda(this.marcas, x, pies - hundido, this.ambiente.segundos + u.id * 0.37, alpha);
    else dibujarSombra(this.sombras, x, pies, alpha);
    if (u.vida < u.vidaMaxima) dibujarVida(this.marcas, x, pies, u.vida / u.vidaMaxima, 'tramo' in u);
  }

  private hondura(x: number): number {
    const { agua } = this.nivel;
    if (!agua || x >= agua.hastaX) return 0;
    return AGUA.hondura * Math.min(1, (agua.hastaX - x) / AGUA.pxHastaLaOrilla);
  }

  private plantarAlAtacar(id: number, en: Punto, ataca: boolean): Punto {
    const { retraso, plantado } = this.plantados.get(id) ?? { retraso: SIN_RETRASO, plantado: null };
    if (ataca) {
      const lugar = plantado ?? { x: en.x + retraso.x, y: en.y + retraso.y };
      this.plantados.set(id, { retraso: hacia(en, lugar), plantado: lugar });
      return lugar;
    }
    const largo = Math.hypot(retraso.x, retraso.y);
    if (largo <= this.pasoAlAlcanzar) {
      this.plantados.delete(id);
      return en;
    }
    const queda = 1 - this.pasoAlAlcanzar / largo;
    const menor = { x: retraso.x * queda, y: retraso.y * queda };
    this.plantados.set(id, { retraso: menor, plantado: null });
    return { x: en.x + menor.x, y: en.y + menor.y };
  }

  private enCurva(u: Tropa | Enemigo | Protegido, en: Punto): Punto {
    if (!('tramo' in u)) return en;
    let meta = { x: 0, y: 0 };
    if (!('enCamino' in u) || u.enCamino) {
      const { x: dx, y: dy } = u.desplazamiento;
      const centro = { x: en.x - dx, y: en.y - dy };
      const suave = this.curvas.suavizar(u, centro);
      meta = hacia(centro, suave);
    }
    const antes = this.desvios.get(u.id) ?? meta;
    const falta = hacia(antes, meta);
    const largo = Math.hypot(falta.x, falta.y);
    const parte = largo > 0 ? Math.min(1, this.pasoDeCurva / largo) : 1;
    const desvio = { x: antes.x + falta.x * parte, y: antes.y + falta.y * parte };
    this.desvios.set(u.id, desvio);
    return { x: en.x + desvio.x, y: en.y + desvio.y };
  }

  private aparecer(targets: Dibujo): void {
    this.tweens.add({ targets, alpha: { from: 0, to: 1 }, duration: DURACION_FUNDIDO_PUERTA });
  }

  private desvanecer(delta: number): void {
    for (const d of this.desvanecidos) {
      d.resta -= delta;
      const alfa = Math.max(0, d.resta / DURACION_DESVANECIDO);
      d.dibujo.setAlpha(alfa);
      dibujarSombra(this.sombras, d.dibujo.x, d.dibujo.y, alfa);
      if (d.resta <= 0) d.dibujo.destroy();
    }
    this.desvanecidos = this.desvanecidos.filter((d) => d.resta > 0);
  }

  private actualizarTextos(delta: number): void {
    const { mision, barra } = this;
    const { objetivo } = this.nivel;
    if ('minimo' in objetivo) barra.mostrar('salvados', textos.mision.salvados(mision.salvados, objetivo.minimo));
    else barra.mostrar('filtrados', textos.mision.filtrados(mision.filtrados, this.nivel.limiteFiltrados));
    for (const r of this.nivel.recursos) barra.mostrar(r, String(mision.recursos[r]));
    const { oleada, oleadaConNombre } = textos.mision;
    const textoOleada = this.nivel.recursos.length > 0 ? oleadaConNombre : oleada;
    const total = mision.definicion.oleadas.length;
    const queda = mision.segundosDeOleada;
    barra.mostrar(
      'oleada',
      queda === null ? textoOleada(mision.oleada, total) : textos.mision.oleadaConReloj(mision.oleada, total, Math.ceil(queda)),
    );

    for (const pabellon of mision.pabellones) {
      const { puesto } = pabellon;
      const dotacion = mision.dotacion(pabellon);
      const presentes = this.presentes(puesto);
      this.puestos[puesto]?.mostrarCartel(presentes < dotacion && !this.quema ? `${presentes}/${dotacion}` : '');
    }

    for (const canon of mision.canones) {
      const sinCubrir = canon.vida > 0 && mision.hostigado(canon);
      this.puestos[canon.puesto]?.mostrarCartel(sinCubrir ? textos.sinCubrir : '');
    }

    this.menu?.vista.actualizar();
    if (!this.recuadroAbierto && !this.cartas.aLaVista) this.aviso.resta -= delta;
    let texto = '';
    if (this.quema) texto = '';
    else if (this.menu) texto = this.menu.texto();
    else if (this.cartas.aLaVista) texto = '';
    else if (this.aviso.resta > 0) texto = this.aviso.texto;
    else if (this.pausada) texto = this.nivel.tropaPrestada ? textos.prestada.enPausa : textos.enPausa;
    else if (mision.estado === 'preparacion') texto = this.ayudaPreparacion();
    else if (mision.estado === 'entre-oleadas') {
      texto = mision.oleada === 0 ? textos.entreOleadas.primera : textos.entreOleadas.superada;
    } else if (mision.sucesoAnunciado) {
      texto = textos.sucesos[mision.sucesoAnunciado].anuncio;
    } else if (mision.segundosHastaOleada > 0) {
      texto = textos.entreOleadas.llegan(Math.ceil(mision.segundosHastaOleada));
    }
    this.mensaje.mostrar(texto);
    const { dataset } = this.game.canvas;
    if (dataset.mensaje !== texto) dataset.mensaje = texto;
  }

  private ayudaPreparacion(): string {
    const { colocar, mover, listo } = textos.prestada;
    if (this.grupoElegido !== null) return mover;
    return this.mision.gruposPorColocar > 0 ? colocar(this.mision.gruposPorColocar) : listo;
  }

  private presentes(puesto: number): number {
    return this.mision.tropas.filter((t) => t.puesto === puesto).length;
  }

  private avisar(texto: string): void {
    this.aviso = { texto, resta: DURACION_AVISO };
  }

  private terminar(): void {
    this.cerrarMenu();
    if (this.mision.estado === 'victoria' && !this.enObra) progreso.marcarGanado(this.nivel.id);
    const { quema } = this.nivel;
    if (this.mision.estado !== 'victoria' || !quema) {
      this.mostrarResultado();
      return;
    }
    const retirados = this.mision.tropas.flatMap(({ id, x, y }) => {
      const caminante = this.soldados.get(id);
      return caminante ? [{ caminante, x, y }] : [];
    });
    this.quema = new QuemaDelPuente(this, this.nivel, quema, retirados, () => this.mostrarResultado());
  }

  private mostrarResultado(): void {
    const { estado, filtrados, salvados, totalProtegidos } = this.mision;
    const gano = estado === 'victoria';
    const { limiteFiltrados, objetivo, placa } = this.nivel;
    const reiniciar = { texto: textos.mision.reiniciar, alTocar: () => this.scene.restart({ nivel: this.nivel }) };
    const alInicio = { texto: textos.alInicio, alTocar: () => this.scene.start('inicio') };
    const alMapa = {
      texto: textos.alMapa,
      alTocar: () => alTerminarEpisodio(this, this.nivel.id, gano),
    };
    const siguiente = this.enObra ? alInicio : alMapa;
    const otra = this.enObra ? reiniciar : alInicio;
    const contar: (n: number, tope: number, minimo: number) => string = textos.objetivos[objetivo.tipo][gano ? 'victoria' : 'derrota'];
    const logro = objetivo.tipo === 'salvar' ? textos.retiradaCubierta : textos.victoria;
    this.game.canvas.dataset.resultado = estado;
    abrirRecuadro(this, {
      titulo: gano ? logro : textos.derrota,
      detalle: 'minimo' in objetivo ? contar(salvados, totalProtegidos, objetivo.minimo) : contar(filtrados, limiteFiltrados, 0),
      ...(gano && placa && { placa: placa.texto }),
      filas: [
        [
          { tipo: 'principal', ...(gano ? siguiente : reiniciar) },
          { tipo: 'secundario', ...(gano ? otra : siguiente) },
        ],
      ],
    });
  }

  private publicarEstado(): void {
    const { dataset } = this.game.canvas;
    dataset.estado = this.pausada ? 'pausa' : this.mision.estado;
    dataset.nivel = this.nivel.id;
    dataset.carta = this.cartas.abierta;
    dataset.renglones = String(this.cartas.renglones);
    dataset.oleada = String(this.mision.oleada);
    dataset.filtrados = String(this.mision.filtrados);
    dataset.salvados = String(this.mision.salvados);
    dataset.perdidos = String(this.mision.perdidos);
    dataset.desertores = String(this.mision.desertores);
    dataset.caravana = this.mision.pabellones
      .map((p) => p.puesto)
      .filter((puesto) => this.mision.quedoAtras(puesto))
      .join(',');
    dataset.quemados = [...this.mision.quemados].join(',');
    dataset.suceso = this.mision.suceso?.tipo ?? '';
    dataset.grupos = this.mision.grupos.map((g) => g + 1).join(',');
    dataset.pabellones = String(this.mision.pabellones.length);
    dataset.tropas = this.mision.pabellones.map((p) => p.tipo).join(',');
    dataset.niveles = this.mision.pabellones.map((p) => p.nivel).join(',');
    dataset.anclas = this.mision.pabellones
      .map((p) => this.mision.puntoDelAncla(p))
      .map(({ x, y }) => `${Math.round(x)},${Math.round(y)}`)
      .join(' ');
    dataset.armas = String(this.mision.recursos.armas);
    dataset.canones = String(this.mision.canones.length);
    dataset.nivelesCanon = this.mision.canones.map((c) => c.nivel).join(',');
    dataset.rotos = String(this.mision.canones.filter((c) => c.vida <= 0).length);
    dataset.muros = this.mision.muros.map((m) => `${m.punto}:${m.nivel}`).join(',');
    dataset.vidaMuros = this.mision.muros.map((m) => Math.max(0, Math.ceil((100 * m.vida) / m.vidaMaxima))).join(',');
    dataset.alientos = String(this.mision.alientosUsados);
    dataset.columnas = String(this.mision.columnasUsadas);
    dataset.jinetes = String(this.mision.tropas.filter((t) => t.puesto === null).length);
    dataset.retirada = this.mision.retiradaUsada ? 'usada' : '';
    dataset.productores = String(this.mision.productores.length);
    dataset.danados = String(this.mision.productores.filter((p) => p.danado).length);
  }
}
