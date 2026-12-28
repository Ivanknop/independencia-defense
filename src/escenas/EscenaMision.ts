import * as Phaser from 'phaser';
import { ajustes, oleadasCortas, PIES_BAJO_CAMINO } from '../datos/ajustes';
import { incursion } from '../datos/batallas/incursion';
import { catalogo } from '../datos/catalogo';
import { RECORTE_CANON } from '../datos/edificios';
import { textos } from '../datos/textos/es';
import {
  alcanza,
  Mision,
  PASOS_POR_SEGUNDO,
  type Enemigo,
  type EventoMision,
  type Orden,
  type Pabellon,
  type Productor,
  type Tropa,
} from '../sim/mision';
import type { Punto, Recurso, Recursos, TipoProduccion, TipoTropa } from '../sim/tipos';
import { BarraRecursos, cargarBarraRecursos, claveIcono } from '../ui/barraRecursos';
import { cargarBotonesColoniales, crearBotonColonial, type BotonColonial } from '../ui/botonColonial';
import { COLOR, letra, PAPEL, PESO, PROFUNDIDAD, TAMANO, TINTA } from '../ui/estilo';
import { cargarMensaje, Mensaje } from '../ui/mensaje';
import { MenuCircular, type OpcionMenu } from '../ui/menuCircular';
import { PanelConstruccion } from '../ui/panelConstruccion';
import { abrirRecuadro } from '../ui/recuadro';
import { Caminante } from './caminante';
import { cargarDecorado, dibujarDecorado } from './decorado';
import { crearDepuracion } from './depuracion';
import { dibujarSombra, dibujarVida } from './figuras';
import { cargarLotes, claveEdificio, IMAGEN_ENTERA, Lote } from './lotes';
import { opciones } from './opciones';
import { cargarSprites, prepararSprites, vistaHacia } from './sprites';

type Dibujo = Caminante['dibujo'];

const hacia = (desde: Punto, hasta: Punto): Punto => ({ x: hasta.x - desde.x, y: hasta.y - desde.y });

/** Una opción del menú circular. Sin orden, solo informa. */
interface Accion {
  readonly dibujar: OpcionMenu<unknown>['dibujar'];
  readonly etiqueta: () => string;
  /** Lo que dice el mensaje al tocarla. */
  readonly texto: () => string;
  readonly disponible: () => boolean;
  readonly orden?: Orden;
  readonly alCumplir?: () => void;
}

const MS_POR_PASO = 1000 / PASOS_POR_SEGUNDO;
/** Tras una demora larga (por ejemplo, otra pestaña) la misión no se adelanta de golpe. */
const DEMORA_MAXIMA = 250;
const DURACION_DESVANECIDO = 600;
const DURACION_DISPARO = 120;
/** Fundido de la tropa al aparecer en la puerta. */
const FUNDIDO_PUERTA = 300;
const DURACION_AVISO = 4000;
/** Franja libre para el menú circular, entre los botones de arriba y el mensaje. */
const BAJO_BARRA = 97;
const SOBRE_MENSAJE = 652;
/** Cuánto sube el aviso de producción antes de desvanecerse. */
const SUBIDA = 40;
/** Segundos entre entregas de cada edificio. */
const ENTREGA = catalogo.reglas.segundosEntreEntregas;
const RECURSOS: readonly Recurso[] = ['caudales', 'madera', 'armas', 'vestuario'];
const TROPAS: readonly TipoTropa[] = ['infanteria', 'cazadores'];
const PRODUCCION: readonly TipoProduccion[] = ['estancia', 'aserradero', 'armeria', 'tienda'];

/** Lee la simulación y la dibuja. Los cambios se piden con órdenes. */
export class EscenaMision extends Phaser.Scene {
  private mision!: Mision;
  private acumulado = 0;
  private velocidad = 1;
  private pausada = false;
  private soldados = new Map<number, Caminante>();
  private desvanecidos: { dibujo: Dibujo; resta: number }[] = [];
  private disparos: { desde: Punto; hasta: Punto; resta: number }[] = [];
  private sombras!: Phaser.GameObjects.Graphics;
  /** Barras de vida y disparos: van sobre los edificios y se rehacen en cada cuadro. */
  private marcas!: Phaser.GameObjects.Graphics;
  private puestos: Lote[] = [];
  private retaguardia: Lote[] = [];
  private producciones = 0;
  private barra!: BarraRecursos;
  private mensaje!: Mensaje;
  private aviso = { texto: '', resta: 0 };
  private menu: {
    vista: { actualizar(): void; destruir(): void };
    texto: () => string;
  } | null = null;
  /** Recursos en camino a la barra. */
  private vuelos = new Set<Phaser.Tweens.TweenChain>();
  private botonVelocidad!: BotonColonial;
  private botonPausa!: BotonColonial;
  private botonSalir!: BotonColonial;

  constructor() {
    super('mision');
  }

  init(): void {
    const oleadas = opciones.oleadasCortas ? oleadasCortas : incursion.oleadas;
    this.mision = new Mision({ ...incursion, oleadas }, catalogo, ajustes, opciones.semilla ?? Date.now());
    this.acumulado = 0;
    this.velocidad = 1;
    this.pausada = false;
    this.soldados = new Map();
    this.desvanecidos = [];
    this.disparos = [];
    this.aviso = { texto: '', resta: 0 };
    this.menu = null;
    this.vuelos = new Set();
    this.producciones = 0;
    delete this.game.canvas.dataset.produjo;
  }

  preload(): void {
    // Al reiniciar, las imágenes ya están en memoria
    if (!this.textures.exists('incursion-fondo')) cargarDecorado(this);
    cargarSprites(this);
    cargarBotonesColoniales(this);
    cargarBarraRecursos(this);
    cargarMensaje(this);
    cargarLotes(this);
  }

  create(): void {
    prepararSprites(this);
    dibujarDecorado(this);
    this.sombras = this.add.graphics().setDepth(PROFUNDIDAD.suelo);
    this.marcas = this.add.graphics().setDepth(PROFUNDIDAD.marcas);
    this.crearLotes();
    this.crearInterfaz();

    const guia = crearDepuracion(this, incursion).setVisible(opciones.depuracion);
    this.input.keyboard?.on(`${Phaser.Input.Keyboard.Events.KEY_DOWN}D`, () => guia.setVisible(!guia.visible));
    this.publicarEstado();
  }

  override update(ahora: number, delta: number): void {
    const enMarcha = !this.pausada && this.mision.estado === 'en-curso';
    if (enMarcha) {
      this.acumulado += Math.min(delta, DEMORA_MAXIMA) * this.velocidad;
      while (this.acumulado >= MS_POR_PASO) {
        this.acumulado -= MS_POR_PASO;
        this.mision.avanzar().forEach((e) => this.atender(e));
      }
    }
    this.sombras.clear();
    this.marcas.clear();
    this.dibujarSoldados(ahora);
    for (const lote of this.puestos) lote.actualizar(ahora);
    this.retaguardia.forEach((lote, i) => {
      const danado = this.mision.productores.some((p) => p.lote === i && p.danado);
      lote.actualizar(ahora, enMarcha ? delta : 0, danado);
    });
    this.desvanecer(this.pausada ? 0 : delta);
    this.dibujarDisparos(this.pausada ? 0 : delta);
    this.actualizarTextos(delta);
  }

  private atender(evento: EventoMision): void {
    if (evento.tipo === 'disparo') {
      this.disparos.push({ desde: evento.desde, hasta: evento.hasta, resta: DURACION_DISPARO });
      return;
    }
    if (evento.tipo === 'produccion') {
      this.anunciarProduccion(evento.lote, evento.recurso, evento.cantidad);
    } else if (evento.tipo === 'fin') {
      this.terminar();
    } else {
      this.despedir(evento.id);
    }
    this.publicarEstado();
  }

  private crearLotes(): void {
    this.puestos = incursion.puestos.map(
      (centro, i) => new Lote(this, centro, 'lote-tropa', () => this.tocarPuesto(i)),
    );
    this.retaguardia = incursion.retaguardia.map(
      (centro, i) => new Lote(this, centro, 'lote-produccion', () => this.tocarRetaguardia(i)),
    );
  }

  private crearInterfaz(): void {
    this.barra = new BarraRecursos(this, (nombre) => this.avisar(nombre));
    this.mensaje = new Mensaje(this);
    const profundidad = PROFUNDIDAD.barra;
    // Centros de las imágenes, que van en 1050,5; 1154,5 y 10,628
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
      alTocar: () => this.alternarPausa(),
    });
    this.botonSalir = crearBotonColonial(this, {
      tipo: 'medio',
      x: 98,
      y: 674,
      texto: textos.salir,
      profundidad,
      alTocar: () => this.scene.start('inicio'),
    });
    this.botonSalir.mostrar(false);
  }

  /** En pausa se puede construir: los lotes siguen respondiendo. */
  private alternarPausa(): void {
    if (this.mision.estado !== 'en-curso') return;
    this.pausada = !this.pausada;
    for (const vuelo of this.vuelos) {
      if (this.pausada) vuelo.pause();
      else vuelo.resume();
    }
    this.botonPausa.cambiarTexto(this.pausada ? textos.seguir : textos.pausa);
    this.botonSalir.mostrar(this.pausada);
    this.publicarEstado();
  }

  private tocarPuesto(puesto: number): void {
    const lote = this.puestos[puesto]!;
    const pabellon = this.mision.pabellones.find((p) => p.puesto === puesto);
    if (pabellon) {
      this.abrirMenuPabellon(lote, pabellon);
      return;
    }
    this.abrirMenu(lote, () => textos.elegirPabellon, [
      ...TROPAS.map((tipo) => {
        const { costo } = catalogo.pabellones[tipo];
        return this.accionConCosto(textos.tropas[tipo], costo, {
          dibujar: (c) => [new Caminante(this, tipo, 'sur').dibujo.setPosition(c.x, c.y + 36)],
          orden: { tipo: 'construir', puesto, pabellon: tipo },
          alCumplir: () => {
            lote.construir(tipo);
            lote.mostrarNivel(tipo, 1);
          },
        });
      }),
      {
        dibujar: (c) => [this.dibujarCanon(c)],
        etiqueta: () => textos.proximamente,
        texto: () => textos.artilleriaPronto,
        disponible: () => false,
      },
    ]);
  }

  /** Tropa actual, mejorar y vender. */
  private abrirMenuPabellon(lote: Lote, pabellon: Pabellon): void {
    const { mision } = this;
    const { puesto, tipo } = pabellon;
    const estado = () =>
      pabellon.sinRecursos
        ? textos.sinReemplazos
        : textos.estadoTropa(textos.tropas[tipo], pabellon.nivel, this.presentes(puesto), mision.dotacion(pabellon));
    this.abrirMenu(lote, estado, [
      this.accionMejorar(pabellon, { tipo: 'mejorar', puesto }, () => lote.mostrarNivel(tipo, pabellon.nivel)),
      this.accionVender(pabellon, { tipo: 'vender', puesto }, () => {
        lote.vaciar();
        this.retirarSoldados();
      }),
      {
        dibujar: (c) => [new Caminante(this, tipo, 'sur').dibujo.setPosition(c.x, c.y + 36)],
        etiqueta: () => textos.tropa(this.presentes(puesto), mision.dotacion(pabellon)),
        texto: estado,
        disponible: () => true,
      },
    ]);
  }

  /** Nivel, producción, mejorar y vender. */
  private abrirMenuProductor(lote: Lote, productor: Productor): void {
    const { mision } = this;
    const { tipo, lote: numero } = productor;
    const estado = () =>
      productor.danado ? textos.danado : textos.rinde(textos.produccion[tipo], mision.rinde(productor), ENTREGA);
    this.abrirMenu(lote, estado, [
      this.accionMejorar(productor, { tipo: 'mejorar-lote', lote: numero }),
      this.accionVender(productor, { tipo: 'vender-lote', lote: numero }, () => lote.vaciar()),
      {
        dibujar: (c) => this.dibujarRinde(c, catalogo.produccion[tipo].recurso, mision.rinde(productor)),
        etiqueta: () => textos.nivel(productor.nivel),
        texto: estado,
        disponible: () => !productor.danado,
      },
    ]);
  }

  private accionMejorar(edificio: Pabellon | Productor, orden: Orden, alCumplir?: () => void): Accion {
    const { mision } = this;
    const costo = mision.costoMejora(edificio);
    const alcanzaPara = () => costo !== null && alcanza(mision.recursos, costo);
    return {
      dibujar: ({ x, y }) => [this.add.image(x, y, 'banderin', IMAGEN_ENTERA)],
      etiqueta: () => (costo ? textos.mejorar : textos.nivelMaximo),
      texto: () => {
        if (!costo) return textos.nivelMaximo;
        return alcanzaPara() ? textos.mejora(edificio.nivel + 1, costo) : textos.noAlcanza(costo);
      },
      disponible: alcanzaPara,
      orden,
      ...(alCumplir && { alCumplir }),
    };
  }

  private accionVender(edificio: Pabellon | Productor, orden: Orden, alCumplir: () => void): Accion {
    const vuelve = () => this.mision.devolucion(edificio);
    return {
      dibujar: (c) => this.dibujarRinde(c, 'caudales', vuelve().caudales ?? 0),
      etiqueta: () => textos.vender,
      texto: () => textos.devuelve(vuelve()),
      disponible: () => true,
      orden,
      alCumplir,
    };
  }

  private tocarRetaguardia(numero: number): void {
    if (this.mision.estado !== 'en-curso') return;
    const lote = this.retaguardia[numero]!;
    const productor = this.mision.productores.find((p) => p.lote === numero);
    if (productor) {
      this.abrirMenuProductor(lote, productor);
      return;
    }
    const panel = new PanelConstruccion<TipoProduccion>(this, {
      titulo: textos.elegirEdificio,
      textoCerrar: textos.cerrar,
      textoConstruir: textos.construir,
      textoConfirmar: textos.confirmar,
      recursos: () => this.mision.recursos,
      fichas: PRODUCCION.map((tipo) => {
        const { costo, recurso, cantidad } = catalogo.produccion[tipo];
        return {
          valor: tipo,
          nombre: textos.produccion[tipo],
          imagen: claveEdificio(tipo),
          costo,
          recurso,
          rinde: textos.cadaCuanto(cantidad[0] ?? 0, ENTREGA),
        };
      }),
      alConfirmar: (tipo) =>
        this.cumplir({ tipo: 'producir', lote: numero, edificio: tipo }, () => lote.construir(tipo)),
      alCerrar: () => this.cerrarMenu(),
    });
    this.menu = { vista: panel, texto: () => '' };
  }

  /** Manda la orden, muestra el resultado y cierra el menú. */
  private cumplir(orden: Orden, alCumplir?: () => void): void {
    const respuesta = this.mision.ordenar(orden);
    if (respuesta.ok) alCumplir?.();
    else this.avisar(textos.rechazos[respuesta.motivo]);
    this.publicarEstado();
    this.cerrarMenu();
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
      texto: () => (disponible() ? textos.cuesta(nombre, costo) : textos.noAlcanza(costo)),
      disponible,
    };
  }

  /** El cañón, recortado de la imagen del pabellón y sin achicar. */
  private dibujarCanon({ x, y }: Punto): Phaser.GameObjects.Image {
    const clave = claveEdificio('artilleria');
    const { x: desdeX, y: desdeY, ancho, alto } = RECORTE_CANON;
    const textura = this.textures.get(clave);
    if (!textura.has('canon')) textura.add('canon', 0, desdeX, desdeY, ancho, alto);
    return this.add.image(x, y, clave, 'canon').setAlpha(0.6);
  }

  private dibujarRinde({ x, y }: Punto, recurso: Recurso, cantidad: number) {
    return [
      this.add.image(x, y - 14, claveIcono(recurso)),
      this.add.text(x, y + 18, textos.suma(cantidad), letra(TAMANO.barra, TINTA, PESO.titulo)).setOrigin(0.5),
    ];
  }

  private abrirMenu(lote: Lote, ayuda: () => string, acciones: readonly Accion[]): void {
    if (this.mision.estado !== 'en-curso') return;
    const circular = new MenuCircular<Accion>(this, {
      centro: lote.centro,
      techo: BAJO_BARRA,
      piso: SOBRE_MENSAJE,
      textoCerrar: textos.cerrar,
      textoConfirmar: textos.confirmar,
      opciones: acciones.map((a) => ({
        valor: a,
        etiqueta: a.etiqueta,
        dibujar: a.dibujar,
        disponible: a.disponible,
        soloInforma: !a.orden,
      })),
      alElegir: (a) => {
        if (this.menu) this.menu.texto = a.texto;
      },
      alConfirmar: (a) => {
        if (!a.orden) return;
        this.cumplir(a.orden, a.alCumplir);
      },
      alCerrar: () => this.cerrarMenu(),
    });
    this.menu = { vista: circular, texto: ayuda };
  }

  /** Al vender, la tropa de ese pabellón se desvanece. */
  private retirarSoldados(): void {
    const presentes = new Set([...this.mision.tropas, ...this.mision.enemigos].map((u) => u.id));
    for (const id of [...this.soldados.keys()]) if (!presentes.has(id)) this.despedir(id);
  }

  private despedir(id: number): void {
    const soldado = this.soldados.get(id);
    this.soldados.delete(id);
    if (!soldado) return;
    this.tweens.killTweensOf(soldado.dibujo);
    this.desvanecidos.push({ dibujo: soldado.dibujo, resta: DURACION_DESVANECIDO });
  }

  private cerrarMenu(): void {
    this.menu?.vista.destruir();
    this.menu = null;
  }

  /** El icono sube con su cantidad y vuela hasta el contador de la barra, que late una vez. */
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
    const y = Math.max(terreno.techo + 30, BAJO_BARRA + 20 + SUBIDA);
    const cartel = this.add.container(terreno.centro.x, y, [icono, texto]).setDepth(PROFUNDIDAD.barra + 1);
    const contador = this.barra.lugarDe(recurso);
    const vuelo = this.tweens.chain({
      targets: cartel,
      tweens: [
        { y: y - SUBIDA, duration: 600, ease: 'Quad.easeOut' },
        // El icono va corrido 24 a la izquierda del cartel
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
    const { tropas, enemigos } = this.mision;
    for (const t of tropas) {
      const rival = enemigos.find((e) => e.id === t.frenaA);
      // Quieta y sin rival, mira hacia donde viene el enemigo
      this.dibujarSoldado(t, t.tipo, rival ? hacia(t, rival) : this.mision.frente(t.puesto), ahora);
    }
    for (const e of enemigos) {
      const rival = tropas.find((t) => t.id === e.frenadoPor);
      this.dibujarSoldado(e, e.unidad, rival ? hacia(e, rival) : e.tramo.sentido, ahora);
    }
  }

  private dibujarSoldado(u: Tropa | Enemigo, unidad: string, mira: Punto, ahora: number): void {
    const parte = this.acumulado / MS_POR_PASO;
    const x = Phaser.Math.Linear(u.xPrevio, u.x, parte);
    const pies = Phaser.Math.Linear(u.yPrevio, u.y, parte) + PIES_BAJO_CAMINO;
    const paso = { x: u.x - u.xPrevio, y: u.y - u.yPrevio };
    const avance = Math.hypot(paso.x, paso.y) > 0.01 ? paso : null;
    const enPuerta = 'formado' in u && !u.formado;
    let soldado = this.soldados.get(u.id);
    if (!soldado) {
      const inicial = avance ?? mira;
      soldado = new Caminante(this, unidad, vistaHacia(inicial.x, inicial.y) ?? 'sur', u.id);
      this.soldados.set(u.id, soldado);
      if (enPuerta) this.tweens.add({ targets: soldado.dibujo, alpha: { from: 0, to: 1 }, duration: FUNDIDO_PUERTA });
    }
    // La profundidad son los pies: pasa por detrás o por delante de cada edificio según dónde pisa
    soldado.mover({ x, pies, avance, mira, ahora });
    dibujarSombra(this.sombras, x, pies, soldado.dibujo.alpha);
    if (u.vida < u.vidaMaxima) dibujarVida(this.marcas, x, pies, u.vida / u.vidaMaxima);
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

  private dibujarDisparos(delta: number): void {
    const alPecho = PIES_BAJO_CAMINO - 38;
    this.marcas.lineStyle(3, COLOR.tinta, 0.7);
    for (const d of this.disparos) {
      this.marcas.lineBetween(d.desde.x, d.desde.y + alPecho, d.hasta.x, d.hasta.y + alPecho);
      d.resta -= delta;
    }
    this.disparos = this.disparos.filter((d) => d.resta > 0);
  }

  private actualizarTextos(delta: number): void {
    const { mision, barra } = this;
    barra.mostrar('filtrados', textos.mision.filtrados(mision.filtrados, incursion.limiteFiltrados));
    for (const r of RECURSOS) barra.mostrar(r, String(mision.recursos[r]));
    barra.mostrar('oleada', textos.mision.oleada(mision.oleada, mision.definicion.oleadas.length));

    // El número de tropa se ve solo si falta gente
    for (const pabellon of mision.pabellones) {
      const { puesto } = pabellon;
      const dotacion = mision.dotacion(pabellon);
      const presentes = this.presentes(puesto);
      this.puestos[puesto]?.rotular(presentes < dotacion ? `${presentes}/${dotacion}` : '');
    }

    this.menu?.vista.actualizar();
    this.aviso.resta -= delta;
    let texto = '';
    if (this.menu) texto = this.menu.texto();
    else if (this.aviso.resta > 0) texto = this.aviso.texto;
    else if (this.pausada) texto = textos.enPausa;
    else if (mision.oleada === 0) texto = textos.ayudaInicial(Math.ceil(mision.segundosParaEmpezar));
    this.mensaje.mostrar(texto);
  }

  private presentes(puesto: number): number {
    return this.mision.tropas.filter((t) => t.puesto === puesto).length;
  }

  private avisar(texto: string): void {
    this.aviso = { texto, resta: DURACION_AVISO };
  }

  private terminar(): void {
    this.cerrarMenu();
    const { estado, filtrados } = this.mision;
    const gano = estado === 'victoria';
    const { limiteFiltrados } = incursion;
    abrirRecuadro(this, {
      titulo: gano ? textos.victoria : textos.derrota,
      detalle: gano
        ? textos.mision.detalleVictoria(filtrados, limiteFiltrados)
        : textos.mision.detalleDerrota(filtrados, limiteFiltrados),
      filas: [
        [
          { tipo: 'principal', texto: textos.mision.reiniciar, alTocar: () => this.scene.restart() },
          { tipo: 'secundario', texto: textos.alInicio, alTocar: () => this.scene.start('inicio') },
        ],
      ],
    });
  }

  /** Deja el estado a la vista de las pruebas de humo, que no pueden leer el lienzo. */
  private publicarEstado(): void {
    const { dataset } = this.game.canvas;
    dataset.estado = this.pausada ? 'pausa' : this.mision.estado;
    dataset.filtrados = String(this.mision.filtrados);
    dataset.pabellones = String(this.mision.pabellones.length);
    dataset.niveles = this.mision.pabellones.map((p) => p.nivel).join(',');
    dataset.productores = String(this.mision.productores.length);
    dataset.danados = String(this.mision.productores.filter((p) => p.danado).length);
  }
}
