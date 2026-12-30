import { alcanzados, elegirBlanco } from './artilleria';
import { crearAzar, type Azar } from './azar';
import { evaluar, OBJETIVO_COMUN, segundosPorOleada, type Objetivo } from './objetivo';
import { puntoEnTramo, Recorrido, type DefRecorrido, type Tramo, type Ubicacion } from './recorrido';
import {
  distancia,
  type Catalogo,
  type DefArma,
  type DefEnemigo,
  type DefHeroe,
  type DefProtegido,
  type IdHeroe,
  type IdProtegido,
  type IdSuceso,
  type Punto,
  type Recurso,
  type Recursos,
  type TipoEntrenable,
  type TipoProduccion,
  type TipoTropa,
} from './tipos';

export const PASOS_POR_SEGUNDO = 20;
const INFANTES_EN_CUADRO = 4;
const PX_EN_LINEA_RECTA = 40;
const PX_QUE_ADELANTA_PELEANDO = 400;
const SEGUNDOS_ENTRE_PROTEGIDOS = 0.8;
const PX_DE_TOLERANCIA_ANTE_MURO = 0.01;

const enPasos = (segundos: number) => Math.round(segundos * PASOS_POR_SEGUNDO);

export interface Tanda {
  readonly unidad: string;
  readonly cantidad: number;
  readonly segundosEntreUnidades: number;
  readonly evitaNodo?: string;
  /** Sin dato, entra por el primer ingreso del mapa. Las tandas de un mismo ingreso van una tras otra; las de ingresos distintos, a la vez. */
  readonly ingreso?: string;
}

export type Oleada = readonly Tanda[];

export interface TropaPrestada {
  readonly tipo: TipoTropa;
  readonly grupos: number;
  readonly soldadosPorGrupo: number;
}

export interface DefMapa extends DefRecorrido {
  readonly ingresos: readonly string[];
  readonly salidas: readonly string[];
  readonly puestos: readonly Punto[];
  /** Dónde forma la tropa de cada puesto. Sin dato, en el punto de calle más cercano. */
  readonly reuniones?: readonly Punto[];
  /** Índices de `puestos`. Sin dato, en el mapa no hay cañones. */
  readonly puestosDeCanon?: readonly number[];
  readonly retaguardia: readonly Punto[];
  readonly muros?: readonly Punto[];
}

export interface DefMision extends DefMapa {
  readonly limiteFiltrados: number;
  readonly objetivo?: Objetivo;
  readonly pabellones: readonly TipoEntrenable[];
  readonly conversiones?: readonly TipoEntrenable[];
  readonly retiradaFingida?: boolean;
  readonly fortificable?: boolean;
  readonly heroe?: IdHeroe;
  readonly produccion: readonly TipoProduccion[];
  readonly tropaPrestada?: TropaPrestada;
  readonly filtradosDanan?: boolean;
  readonly vecesVidaEnemigo?: number;
  readonly oleadas: readonly Oleada[];
  readonly marcha?: DefMarcha;
  /** Con la batalla en curso no se levanta ni se mejora nada. */
  readonly obraSoloAntes?: true;
  /** Se puede quemar lo que ya quedó detrás de la caravana. */
  readonly tierraArrasada?: true;
  /** Desde esa oleada, algún enemigo malherido se pasa de bando. */
  readonly desercionDesde?: number;
  /** Uno por oleada. */
  readonly sucesos?: readonly (IdSuceso | null)[];
  readonly columna?: DefColumna;
}

export interface DefColumna {
  readonly jinetes: number;
  /** Desde que entra hasta que emprende la vuelta. */
  readonly segundos: number;
  readonly usos: number;
  readonly usosPorOleada: number;
  readonly desdeOleada: number;
}

export interface DefMarcha {
  readonly unidad: IdProtegido;
  readonly grupos: readonly { readonly alSegundo: number; readonly ingreso: string; readonly cantidad: number }[];
  /** Los nodos por los que pasan. Sin dato, se sortea en cada bifurcación. */
  readonly ruta?: readonly string[];
}

export interface Ajustes {
  readonly segundosHastaOleada: number;
  readonly recursos: Recursos;
  readonly canonesGratis?: number;
}

interface Blanco extends Punto {
  readonly id: number;
  vida: number;
  vidaMaxima: number;
}

interface Unidad extends Blanco {
  x: number;
  y: number;
  xPrevio: number;
  yPrevio: number;
  pasosParaAtacar: number;
  pasosParaTirar: number;
  apunta: { readonly blanco: number; pasos: number } | null;
  sale: boolean;
}

export interface Tropa extends Unidad {
  tipo: TipoTropa;
  /** `null`, en la columna de caballería. */
  readonly puesto: number | null;
  readonly lugarEnFormacion: number;
  formado: boolean;
  enMarcha: boolean;
  frenaA: number | null;
  carga: { readonly blanco: number; readonly conImpulso: boolean } | null;
  pasosParaCargar: number;
  pasosFrenado: number;
}

export interface Enemigo extends Unidad {
  readonly unidad: string;
  readonly desplazamiento: Punto;
  readonly evitaNodo: string | undefined;
  tramo: Tramo;
  avanceEnTramo: number;
  distanciaRecorrida: number;
  falta: number;
  frenadoPor: number | null;
  enCamino: boolean;
  anteMuro: { readonly id: number; readonly golpea: boolean } | null;
  acosa: number | null;
  dudo: boolean;
}

export interface Protegido extends Blanco {
  readonly unidad: IdProtegido;
  readonly desplazamiento: Punto;
  x: number;
  y: number;
  xPrevio: number;
  yPrevio: number;
  tramo: Tramo;
  avanceEnTramo: number;
  falta: number;
  detenido: boolean;
}

export interface Incendio extends Punto {
  readonly puesto: number;
  pasos: number;
}

export interface GrupoPorVenir {
  readonly ingreso: string;
  readonly unidad: string;
  readonly cantidad: number;
}

interface Salida {
  readonly paso: number;
  readonly ingreso: string;
  readonly unidad: string;
  readonly evitaNodo: string | undefined;
}

interface Edificio {
  nivel: number;
  gastado: Partial<Recursos>;
}

export interface Pabellon extends Edificio {
  readonly puesto: number;
  tipo: TipoEntrenable;
  ancla: Ubicacion;
  pasosParaSalir: number | null;
  sinRecursos: boolean;
}

export interface Productor extends Edificio {
  readonly lote: number;
  readonly tipo: TipoProduccion;
  pasosParaEntregar: number;
  danado: boolean;
}

export interface Canon extends Edificio, Blanco {
  readonly puesto: number;
  pasosParaTirar: number;
}

export interface Muro extends Edificio, Blanco {
  readonly punto: number;
  readonly ubicacion: Ubicacion;
}

interface Retirada {
  readonly puesto: number;
  readonly reunion: Punto;
  readonly seguidores: Set<number>;
  pasos: number;
}

interface Columna {
  readonly ancla: Ubicacion;
  readonly borde: Punto;
  pasos: number;
}

export type EstadoMision = 'preparacion' | 'entre-oleadas' | 'en-curso' | 'victoria' | 'derrota';

export type Orden =
  | { tipo: 'colocar'; puesto: number }
  | { tipo: 'mover'; desde: number; hasta: number }
  | { tipo: 'empezar' }
  | { tipo: 'seguir' }
  | { tipo: 'construir'; puesto: number; pabellon: TipoEntrenable }
  | { tipo: 'emplazar'; puesto: number }
  | { tipo: 'reparar-canon'; puesto: number }
  | { tipo: 'fingir-retirada'; puesto: number }
  | { tipo: 'levantar-muro' | 'mejorar-muro' | 'reparar-muro'; punto: number }
  | { tipo: 'alentar' }
  | { tipo: 'mandar-columna'; a: Punto }
  | { tipo: 'quemar'; puesto: number }
  | { tipo: 'mejorar'; puesto: number }
  | { tipo: 'vender'; puesto: number }
  | { tipo: 'convertir'; puesto: number }
  | { tipo: 'mover-tropa'; puesto: number; a: Punto }
  | { tipo: 'producir'; lote: number; edificio: TipoProduccion }
  | { tipo: 'mejorar-lote'; lote: number }
  | { tipo: 'reparar-lote'; lote: number }
  | { tipo: 'vender-lote'; lote: number };

export type MotivoRechazo =
  | 'mision-terminada'
  | 'ya-empezo'
  | 'no-disponible'
  | 'sin-grupos'
  | 'faltan-grupos'
  | 'puesto-inexistente'
  | 'puesto-ocupado'
  | 'puesto-vacio'
  | 'sin-emplazamiento'
  | 'nivel-maximo'
  | 'fuera-de-alcance'
  | 'lote-inexistente'
  | 'lote-ocupado'
  | 'lote-vacio'
  | 'lote-sano'
  | 'retirada-usada'
  | 'nadie-los-sigue'
  | 'punto-inexistente'
  | 'muro-levantado'
  | 'sin-muro'
  | 'muro-roto'
  | 'muro-atacado'
  | 'heroe-gastado'
  | 'heroe-alentando'
  | 'sin-combate'
  | 'columna-gastada'
  | 'columna-en-campo'
  | 'columna-ya-cargo'
  | 'columna-no-llego'
  | 'fuera-del-camino'
  | 'obra-cerrada'
  | 'caravana-cerca'
  | 'puesto-quemado'
  | 'faltan-recursos';

export type Respuesta = { ok: true } | { ok: false; motivo: MotivoRechazo };

export type EventoMision =
  | { tipo: 'disparo'; id: number; desde: Punto; hasta: Punto }
  | { tipo: 'golpe'; id: number; contra: 'soldado' | 'muro' | 'protegido'; desde: Punto; hasta: Punto }
  | { tipo: 'carga'; id: number; desde: Punto; hasta: Punto }
  | { tipo: 'canonazo'; puesto: number; desde: Punto; hasta: Punto }
  | { tipo: 'baja'; id: number; bando: 'propio' | 'enemigo' }
  | { tipo: 'filtrado'; id: number }
  | { tipo: 'salvado' | 'perdido'; id: number }
  | { tipo: 'desercion'; id: number }
  | { tipo: 'jinete-se-fue'; id: number }
  | { tipo: 'suceso'; suceso: IdSuceso }
  | { tipo: 'produccion'; lote: number; recurso: Recurso; cantidad: number }
  | { tipo: 'oleada-superada'; ayuda: Partial<Recursos> }
  | { tipo: 'fin'; estado: EstadoMision };

export function alcanza(recursos: Recursos, costo: Partial<Recursos>): boolean {
  return (Object.keys(costo) as Recurso[]).every((r) => recursos[r] >= (costo[r] ?? 0));
}

function multiplicarCosto(costo: Partial<Recursos>, veces: number): Partial<Recursos> {
  return Object.fromEntries(Object.entries(costo).map(([r, n]) => [r, Math.floor(n * veces)]));
}

function sumar(a: Partial<Recursos>, b: Partial<Recursos>): Partial<Recursos> {
  const total = { ...a };
  for (const r of Object.keys(b) as Recurso[]) total[r] = (total[r] ?? 0) + (b[r] ?? 0);
  return total;
}

const OBRAS: readonly Orden['tipo'][] = [
  'construir',
  'emplazar',
  'producir',
  'mejorar',
  'mejorar-lote',
  'convertir',
  'levantar-muro',
  'mejorar-muro',
];

const loQueVuelve = ({ caudales = 0, madera = 0 }: Partial<Recursos>): Partial<Recursos> => ({ caudales, madera });

export class Mision {
  paso = 0;
  estado: EstadoMision;
  filtrados = 0;
  oleada = 0;
  bajasPropias = 0;
  bajasEnemigas = 0;
  readonly recursos: Recursos;
  readonly tropas: Tropa[] = [];
  readonly enemigos: Enemigo[] = [];
  readonly grupos: number[] = [];
  readonly pabellones: Pabellon[] = [];
  readonly productores: Productor[] = [];
  readonly canones: Canon[] = [];
  retirada: Retirada | null = null;
  retiradaUsada = false;
  readonly muros: Muro[] = [];
  alientosUsados = 0;
  columnasUsadas = 0;
  readonly protegidos: Protegido[] = [];
  salvados = 0;
  perdidos = 0;
  desertores = 0;
  readonly incendios: Incendio[] = [];
  readonly quemados = new Set<number>();
  suceso: { readonly tipo: IdSuceso; pasos: number } | null = null;

  private readonly recorrido: Recorrido;
  private readonly metas: ReadonlySet<string>;
  private readonly faltaDesde: ReadonlyMap<string, number>;
  private readonly reuniones: Ubicacion[];
  private readonly azar: Azar;
  private salidas: Salida[] = [];
  private oleadasLanzadas = 0;
  private pasoFinDeOleada = 0;
  private pasosDeAliento = 0;
  private columna: Columna | null = null;
  private columnasEnLaOleada = 0;
  private marchaPorSalir: { paso: number; ingreso: string }[] = [];
  private sucesoPorVenir: { readonly tipo: IdSuceso; readonly paso: number } | null = null;
  private canonesGratis: number;
  private proximoId = 1;
  private eventos: EventoMision[] = [];

  constructor(
    readonly definicion: DefMision,
    private readonly catalogo: Catalogo,
    private readonly ajustes: Ajustes,
    semilla: number,
  ) {
    this.estado = definicion.tropaPrestada ? 'preparacion' : 'entre-oleadas';
    this.recursos = { ...ajustes.recursos };
    this.canonesGratis = ajustes.canonesGratis ?? 0;
    this.recorrido = new Recorrido(definicion);
    this.metas = new Set(definicion.salidas);
    this.faltaDesde = this.recorrido.faltaHasta(this.metas);
    this.revisarCaminos();
    this.reuniones = this.separarReuniones();
    this.azar = crearAzar(semilla);
  }

  get segundosHastaOleada(): number {
    if (this.oleada === this.oleadasLanzadas) return 0;
    return ((this.salidas[0]?.paso ?? 0) - this.paso) / PASOS_POR_SEGUNDO;
  }

  get segundosDeOleada(): number | null {
    const segundos = this.segundosFijos;
    if (segundos === null) return null;
    const pasos = this.estado === 'entre-oleadas' ? enPasos(segundos) : this.pasoFinDeOleada - this.paso;
    return Math.max(0, pasos) / PASOS_POR_SEGUNDO;
  }

  private get segundosFijos(): number | null {
    return segundosPorOleada(this.definicion.objetivo ?? OBJETIVO_COMUN);
  }

  get obraCerrada(): boolean {
    return this.definicion.obraSoloAntes === true && this.estado === 'en-curso';
  }

  get totalProtegidos(): number {
    return this.definicion.marcha?.grupos.reduce((n, g) => n + g.cantidad, 0) ?? 0;
  }

  get sucesoAnunciado(): IdSuceso | null {
    return this.sucesoPorVenir?.tipo ?? null;
  }

  get heroe(): DefHeroe | null {
    const { heroe } = this.definicion;
    return heroe ? this.catalogo.heroes[heroe] : null;
  }

  get alientosLibres(): number {
    return (this.heroe?.usos ?? 0) - this.alientosUsados;
  }

  get segundosDeAliento(): number {
    return this.pasosDeAliento / PASOS_POR_SEGUNDO;
  }

  get columnasLibres(): number {
    return (this.definicion.columna?.usos ?? 0) - this.columnasUsadas;
  }

  get segundosDeColumna(): number {
    return (this.columna?.pasos ?? 0) / PASOS_POR_SEGUNDO;
  }

  get rechazoDeColumna(): MotivoRechazo | null {
    const { columna } = this.definicion;
    if (!columna) return 'no-disponible';
    if (this.columnasLibres <= 0) return 'columna-gastada';
    if (this.columna) return 'columna-en-campo';
    if (this.estado !== 'en-curso') return 'sin-combate';
    if (this.oleadasLanzadas < columna.desdeOleada) return 'columna-no-llego';
    return this.columnasEnLaOleada >= columna.usosPorOleada ? 'columna-ya-cargo' : null;
  }

  get gruposPorVenir(): GrupoPorVenir[] {
    const enCuenta = this.estado === 'en-curso' && this.oleada < this.oleadasLanzadas;
    if (this.estado !== 'entre-oleadas' && !enCuenta) return [];
    const tandas = this.definicion.oleadas[enCuenta ? this.oleadasLanzadas - 1 : this.oleadasLanzadas] ?? [];
    const grupos: { ingreso: string; unidad: string; cantidad: number }[] = [];
    for (const { ingreso = this.primerIngreso, unidad, cantidad } of tandas) {
      const grupo = grupos.find((g) => g.ingreso === ingreso && g.unidad === unidad);
      if (grupo) grupo.cantidad += cantidad;
      else grupos.push({ ingreso, unidad, cantidad });
    }
    return grupos;
  }

  private get primerIngreso(): string {
    return this.definicion.ingresos[0]!;
  }

  get gruposPorColocar(): number {
    return (this.definicion.tropaPrestada?.grupos ?? 0) - this.grupos.length;
  }

  ordenar(orden: Orden): Respuesta {
    if (this.estado === 'victoria' || this.estado === 'derrota') return { ok: false, motivo: 'mision-terminada' };
    if (orden.tipo === 'colocar' || orden.tipo === 'mover' || orden.tipo === 'empezar') return this.preparar(orden);
    if (orden.tipo === 'seguir') {
      if (this.estado !== 'entre-oleadas') return { ok: false, motivo: 'ya-empezo' };
      this.lanzarOleada();
      return { ok: true };
    }
    if (this.obraCerrada && OBRAS.includes(orden.tipo)) return { ok: false, motivo: 'obra-cerrada' };
    if (orden.tipo === 'quemar') return this.quemar(orden.puesto);
    if (orden.tipo === 'construir') return this.construir(orden);
    if (orden.tipo === 'emplazar') return this.emplazar(orden.puesto);
    if (orden.tipo === 'producir') return this.producir(orden);
    if (orden.tipo === 'alentar') return this.alentar();
    if (orden.tipo === 'mandar-columna') return this.mandarColumna(orden.a);
    if ('punto' in orden) {
      if (orden.tipo === 'levantar-muro') return this.levantarMuro(orden.punto);
      const muro = this.muros.find((m) => m.punto === orden.punto);
      if (!muro) return { ok: false, motivo: 'sin-muro' };
      return orden.tipo === 'mejorar-muro' ? this.mejorarMuro(muro) : this.repararMuro(muro);
    }
    if (orden.tipo === 'mejorar-lote' || orden.tipo === 'vender-lote' || orden.tipo === 'reparar-lote') {
      const productor = this.productores.find((p) => p.lote === orden.lote);
      if (!productor) return { ok: false, motivo: 'lote-vacio' };
      if (orden.tipo === 'mejorar-lote') return this.subirNivel(productor);
      if (orden.tipo === 'reparar-lote') return this.reparar(productor);
      this.reintegrar(productor);
      this.productores.splice(this.productores.indexOf(productor), 1);
      return { ok: true };
    }
    const canon = this.canones.find((c) => c.puesto === orden.puesto);
    if (canon) {
      if (orden.tipo === 'mejorar') return this.subirNivel(canon);
      if (orden.tipo === 'reparar-canon') return this.repararCanon(canon);
      if (orden.tipo !== 'vender') return { ok: false, motivo: 'no-disponible' };
      this.reintegrar(canon);
      this.canones.splice(this.canones.indexOf(canon), 1);
      return { ok: true };
    }
    const pabellon = this.pabellones.find((p) => p.puesto === orden.puesto);
    if (!pabellon) return { ok: false, motivo: 'puesto-vacio' };
    if (orden.tipo === 'reparar-canon') return { ok: false, motivo: 'no-disponible' };
    if (orden.tipo === 'fingir-retirada') return this.fingirRetirada(pabellon);
    if (orden.tipo === 'convertir') return this.convertir(pabellon);
    if (orden.tipo === 'mover-tropa') return this.moverTropa(pabellon, orden.a);
    return orden.tipo === 'mejorar' ? this.mejorar(pabellon) : this.vender(pabellon);
  }

  private preparar(orden: Extract<Orden, { tipo: 'colocar' | 'mover' | 'empezar' }>): Respuesta {
    const { tropaPrestada, puestos } = this.definicion;
    if (!tropaPrestada) return { ok: false, motivo: 'no-disponible' };
    if (this.estado !== 'preparacion') return { ok: false, motivo: 'ya-empezo' };
    if (orden.tipo === 'empezar') {
      if (this.gruposPorColocar > 0) return { ok: false, motivo: 'faltan-grupos' };
      this.lanzarOleada();
      return { ok: true };
    }
    if (orden.tipo === 'mover' && !this.grupos.includes(orden.desde)) return { ok: false, motivo: 'puesto-vacio' };
    const destino = orden.tipo === 'mover' ? orden.hasta : orden.puesto;
    if (!puestos[destino]) return { ok: false, motivo: 'puesto-inexistente' };
    if (this.grupos.includes(destino)) return { ok: false, motivo: 'puesto-ocupado' };
    if (orden.tipo === 'mover') this.retirarGrupo(orden.desde);
    else if (this.gruposPorColocar === 0) return { ok: false, motivo: 'sin-grupos' };
    this.formarGrupo(destino, tropaPrestada);
    return { ok: true };
  }

  private lanzarOleada(): void {
    const tandas = this.definicion.oleadas[this.oleadasLanzadas] ?? [];
    this.oleadasLanzadas++;
    this.columnasEnLaOleada = 0;
    const nuevas = programar(tandas, this.primerIngreso, this.ajustes.segundosHastaOleada, this.paso);
    this.salidas = [...this.salidas, ...nuevas].sort((a, b) => a.paso - b.paso);
    this.estado = 'en-curso';
    if (this.segundosFijos !== null) this.pasoFinDeOleada = this.paso + enPasos(this.segundosFijos);
    const suceso = this.definicion.sucesos?.[this.oleadasLanzadas - 1];
    if (suceso) this.sucesoPorVenir = { tipo: suceso, paso: this.paso + enPasos(this.catalogo.sucesos[suceso].demora) };
    if (this.oleadasLanzadas === 1) this.formarMarcha();
  }

  private formarGrupo(puesto: number, { tipo, soldadosPorGrupo }: TropaPrestada): void {
    this.grupos.push(puesto);
    const { vida } = this.catalogo.tropas[tipo];
    for (let lugar = 0; lugar < soldadosPorGrupo; lugar++) {
      const tropa = this.agregarTropa({ tipo, puesto, lugarEnFormacion: lugar, vida, en: { x: 0, y: 0 } });
      const { x, y } = this.lugarDe(tropa);
      Object.assign(tropa, { x, y, xPrevio: x, yPrevio: y, formado: true });
    }
  }

  private retirarGrupo(puesto: number): void {
    this.grupos.splice(this.grupos.indexOf(puesto), 1);
    this.retirarTropa(puesto);
  }

  private retirarTropa(puesto: number): void {
    for (const tropa of this.tropas.filter((t) => t.puesto === puesto)) {
      this.tropas.splice(this.tropas.indexOf(tropa), 1);
    }
  }

  private defDe(edificio: Pabellon | Productor | Canon): { readonly costo: Partial<Recursos> } {
    if (!('tipo' in edificio)) return this.catalogo.artilleria;
    return 'puesto' in edificio ? this.catalogo.pabellones[edificio.tipo] : this.catalogo.produccion[edificio.tipo];
  }

  costoMejora(edificio: Pabellon | Productor | Canon): Partial<Recursos> | null {
    const { costo } = this.defDe(edificio);
    const veces = this.catalogo.reglas.mejora.vecesCosto[edificio.nivel - 1];
    return veces === undefined ? null : multiplicarCosto(costo, veces);
  }

  devolucion({ gastado }: Edificio): Partial<Recursos> {
    return multiplicarCosto(gastado, this.catalogo.reglas.fraccionDevuelta);
  }

  costoCanon(): Partial<Recursos> {
    return this.canonesGratis > 0 ? {} : this.catalogo.artilleria.costo;
  }

  costoReparar(edificio: Productor | Canon): Partial<Recursos> {
    const { fraccionReparacion } = this.catalogo.reglas;
    const { costo } = this.defDe(edificio);
    return Object.fromEntries(Object.entries(costo).map(([r, n]) => [r, Math.ceil(n * fraccionReparacion)]));
  }

  cantidadPorOleada({ tipo, nivel }: Productor): number {
    return this.catalogo.produccion[tipo].cantidadPorOleada?.[nivel - 1] ?? 0;
  }

  cantidadPorEntrega({ tipo, nivel }: Productor): number {
    return this.catalogo.produccion[tipo].cantidadPorNivel[nivel - 1] ?? 0;
  }

  tropaDe(tipo: TipoEntrenable): TipoTropa {
    return this.catalogo.pabellones[tipo].tropa;
  }

  dotacion({ tipo, nivel }: Pabellon): number {
    return this.catalogo.pabellones[tipo].dotacion + (nivel - 1) * this.catalogo.reglas.mejora.soldadosExtra;
  }

  private subirNivel(edificio: Pabellon | Productor | Canon): Respuesta {
    const costo = this.costoMejora(edificio);
    if (!costo) return { ok: false, motivo: 'nivel-maximo' };
    if (!alcanza(this.recursos, costo)) return { ok: false, motivo: 'faltan-recursos' };
    this.pagar(costo);
    edificio.gastado = sumar(edificio.gastado, 'tipo' in edificio ? costo : loQueVuelve(costo));
    edificio.nivel++;
    return { ok: true };
  }

  private reparar(productor: Productor): Respuesta {
    if (!productor.danado) return { ok: false, motivo: 'lote-sano' };
    const costo = this.costoReparar(productor);
    if (!alcanza(this.recursos, costo)) return { ok: false, motivo: 'faltan-recursos' };
    this.pagar(costo);
    productor.danado = false;
    return { ok: true };
  }

  private repararCanon(canon: Canon): Respuesta {
    if (canon.vida > 0) return { ok: false, motivo: 'lote-sano' };
    const costo = this.costoReparar(canon);
    if (!alcanza(this.recursos, costo)) return { ok: false, motivo: 'faltan-recursos' };
    this.pagar(costo);
    canon.vida = canon.vidaMaxima;
    return { ok: true };
  }

  private reintegrar(edificio: Edificio): void {
    this.sumarRecursos(this.devolucion(edificio));
  }

  private mejorar(pabellon: Pabellon): Respuesta {
    const respuesta = this.subirNivel(pabellon);
    if (!respuesta.ok) return respuesta;
    for (const t of this.tropas.filter((t) => t.puesto === pabellon.puesto)) {
      const vida = this.vidaTropa(t.tipo, pabellon.nivel);
      t.vida += vida - t.vidaMaxima;
      t.vidaMaxima = vida;
    }
    return { ok: true };
  }

  private vender(pabellon: Pabellon): Respuesta {
    this.reintegrar(pabellon);
    this.pabellones.splice(this.pabellones.indexOf(pabellon), 1);
    this.retirarTropa(pabellon.puesto);
    this.soltarBloqueos();
    if (this.retirada?.puesto === pabellon.puesto) this.retirada = null;
    return { ok: true };
  }

  conversionDe({ tipo }: Pabellon): { a: TipoEntrenable; costo: Partial<Recursos> } | null {
    const { conversion } = this.catalogo.pabellones[tipo];
    return conversion && this.definicion.conversiones?.includes(conversion.a) ? conversion : null;
  }

  private convertir(pabellon: Pabellon): Respuesta {
    const conversion = this.conversionDe(pabellon);
    if (!conversion) return { ok: false, motivo: 'no-disponible' };
    const { a, costo } = conversion;
    if (!alcanza(this.recursos, costo)) return { ok: false, motivo: 'faltan-recursos' };
    this.pagar(costo);
    pabellon.gastado = sumar(pabellon.gastado, loQueVuelve(costo));
    pabellon.tipo = a;
    this.equiparConvertidos();
    return { ok: true };
  }

  private equiparConvertidos(): void {
    for (const { puesto, tipo, nivel } of this.pabellones) {
      const nueva = this.tropaDe(tipo);
      for (const t of this.tropas) {
        if (t.puesto !== puesto || t.tipo === nueva || t.frenaA !== null) continue;
        const vida = this.vidaTropa(nueva, nivel);
        t.vida *= vida / t.vidaMaxima;
        t.vidaMaxima = vida;
        t.tipo = nueva;
      }
    }
  }

  private radiosDelAncla({ tipo }: Pabellon): readonly number[] {
    return this.catalogo.pabellones[tipo].radioAnclaPorNivel ?? this.catalogo.reglas.radioAnclaPorNivel;
  }

  radioDelAncla(pabellon: Pabellon): number {
    return this.radiosDelAncla(pabellon)[pabellon.nivel - 1] ?? 0;
  }

  radioDelAnclaSiguiente(pabellon: Pabellon): number | null {
    return this.radiosDelAncla(pabellon)[pabellon.nivel] ?? null;
  }

  puntoDelAncla({ ancla }: Pabellon): Punto {
    return puntoEnTramo(ancla.tramo, ancla.avance);
  }

  private moverTropa(pabellon: Pabellon, a: Punto): Respuesta {
    const centro = this.definicion.puestos[pabellon.puesto]!;
    const radio = this.radioDelAncla(pabellon);
    const lugar = distancia(a, centro) <= radio ? this.recorrido.ubicarEnCirculo(a, centro, radio) : null;
    if (!lugar) return { ok: false, motivo: 'fuera-de-alcance' };
    pabellon.ancla = this.separarAncla(pabellon, lugar, centro, radio);
    for (const t of this.tropas) if (t.puesto === pabellon.puesto && t.formado) t.enMarcha = true;
    return { ok: true };
  }

  private separarAncla(pabellon: Pabellon, lugar: Ubicacion, centro: Punto, radio: number): Ubicacion {
    const { separacionFormaciones: minima } = this.catalogo.reglas;
    const pedido = puntoEnTramo(lugar.tramo, lugar.avance);
    const vecinas = this.pabellones.filter((p) => p !== pabellon).map((p) => p.ancla);
    const lejania = (u: Ubicacion) => distancia(pedido, puntoEnTramo(u.tramo, u.avance));
    const libres = [lugar, ...vecinas.flatMap((v) => [this.recorrido.correr(v, -minima), this.recorrido.correr(v, minima)])].filter(
      ({ tramo, avance }) => {
        const en = puntoEnTramo(tramo, avance);
        const lejosDeTodas = vecinas.every(
          (v) => this.recorrido.porCalle(en, puntoEnTramo(v.tramo, v.avance)).largo >= minima - 0.01,
        );
        return distancia(en, centro) <= radio + 0.01 && lejosDeTodas;
      },
    );
    const { tramo, avance } = libres.sort((a, b) => lejania(a) - lejania(b))[0] ?? lugar;
    return { tramo, avance };
  }

  private vidaTropa(tipo: TipoTropa, nivel: number): number {
    return this.catalogo.tropas[tipo].vida * (1 + (nivel - 1) * this.catalogo.reglas.mejora.aumentoVida);
  }

  private producir({ lote, edificio }: Extract<Orden, { tipo: 'producir' }>): Respuesta {
    if (!this.definicion.produccion.includes(edificio)) return { ok: false, motivo: 'no-disponible' };
    if (!this.definicion.retaguardia[lote]) return { ok: false, motivo: 'lote-inexistente' };
    if (this.productores.some((p) => p.lote === lote)) return { ok: false, motivo: 'lote-ocupado' };
    const { costo } = this.catalogo.produccion[edificio];
    if (!alcanza(this.recursos, costo)) return { ok: false, motivo: 'faltan-recursos' };

    this.pagar(costo);
    this.productores.push({
      lote,
      tipo: edificio,
      nivel: 1,
      gastado: costo,
      pasosParaEntregar: enPasos(this.catalogo.reglas.segundosEntreEntregas),
      danado: false,
    });
    return { ok: true };
  }

  private construir(orden: Extract<Orden, { tipo: 'construir' }>): Respuesta {
    if (!this.definicion.pabellones.includes(orden.pabellon)) return { ok: false, motivo: 'no-disponible' };
    if (!this.definicion.puestos[orden.puesto]) return { ok: false, motivo: 'puesto-inexistente' };
    if (this.hayEdificioEn(orden.puesto)) return { ok: false, motivo: 'puesto-ocupado' };
    if (this.quemados.has(orden.puesto)) return { ok: false, motivo: 'puesto-quemado' };
    const { costo } = this.catalogo.pabellones[orden.pabellon];
    if (!alcanza(this.recursos, costo)) return { ok: false, motivo: 'faltan-recursos' };

    this.pagar(costo);
    this.pabellones.push({
      puesto: orden.puesto,
      tipo: orden.pabellon,
      ancla: this.reuniones[orden.puesto]!,
      nivel: 1,
      gastado: costo,
      pasosParaSalir: null,
      sinRecursos: false,
    });
    return { ok: true };
  }

  private hayEdificioEn(puesto: number): boolean {
    return [...this.pabellones, ...this.canones].some((e) => e.puesto === puesto);
  }

  private emplazar(puesto: number): Respuesta {
    const { puestosDeCanon = [] } = this.definicion;
    if (puestosDeCanon.length === 0) return { ok: false, motivo: 'no-disponible' };
    const lugar = this.definicion.puestos[puesto];
    if (!lugar) return { ok: false, motivo: 'puesto-inexistente' };
    if (!puestosDeCanon.includes(puesto)) return { ok: false, motivo: 'sin-emplazamiento' };
    if (this.hayEdificioEn(puesto)) return { ok: false, motivo: 'puesto-ocupado' };
    if (this.quemados.has(puesto)) return { ok: false, motivo: 'puesto-quemado' };
    const costo = this.costoCanon();
    if (!alcanza(this.recursos, costo)) return { ok: false, motivo: 'faltan-recursos' };

    this.pagar(costo);
    this.canonesGratis = Math.max(0, this.canonesGratis - 1);
    const { resistencia } = this.catalogo.artilleria;
    this.canones.push({
      id: this.proximoId++,
      puesto,
      x: lugar.x,
      y: lugar.y,
      nivel: 1,
      gastado: loQueVuelve(costo),
      vida: resistencia,
      vidaMaxima: resistencia,
      pasosParaTirar: 0,
    });
    return { ok: true };
  }

  private levantarMuro(punto: number): Respuesta {
    const { fortificable, muros = [] } = this.definicion;
    if (!fortificable) return { ok: false, motivo: 'no-disponible' };
    const lugar = muros[punto];
    if (!lugar) return { ok: false, motivo: 'punto-inexistente' };
    if (this.muros.some((m) => m.punto === punto)) return { ok: false, motivo: 'muro-levantado' };
    const { costoPorNivel, vidaPorNivel } = this.catalogo.muro;
    const costo = costoPorNivel[0]!;
    if (!alcanza(this.recursos, costo)) return { ok: false, motivo: 'faltan-recursos' };
    this.pagar(costo);
    const vida = vidaPorNivel[0]!;
    this.muros.push({
      id: this.proximoId++,
      punto,
      ubicacion: this.recorrido.ubicarMasCercano(lugar),
      x: lugar.x,
      y: lugar.y,
      nivel: 1,
      gastado: costo,
      vida,
      vidaMaxima: vida,
    });
    return { ok: true };
  }

  costoMejorarMuro({ nivel }: Muro): Partial<Recursos> | null {
    return this.catalogo.muro.costoPorNivel[nivel] ?? null;
  }

  private mejorarMuro(muro: Muro): Respuesta {
    if (muro.vida <= 0) return { ok: false, motivo: 'muro-roto' };
    const costo = this.costoMejorarMuro(muro);
    if (!costo) return { ok: false, motivo: 'nivel-maximo' };
    if (!alcanza(this.recursos, costo)) return { ok: false, motivo: 'faltan-recursos' };
    this.pagar(costo);
    muro.gastado = sumar(muro.gastado, costo);
    const vidaMaxima = this.catalogo.muro.vidaPorNivel[muro.nivel]!;
    muro.vida += vidaMaxima - muro.vidaMaxima;
    muro.vidaMaxima = vidaMaxima;
    muro.nivel++;
    return { ok: true };
  }

  costoRepararMuro({ gastado, vida, vidaMaxima }: Muro): Partial<Recursos> {
    const veces = this.catalogo.reglas.fraccionReparacion * (1 - Math.max(0, vida) / vidaMaxima);
    return Object.fromEntries(Object.entries(gastado).map(([r, n]) => [r, Math.ceil(n * veces)]));
  }

  atacado(muro: Muro): boolean {
    return this.enemigos.some((e) => e.vida > 0 && e.frenadoPor === null && distancia(e, muro) <= this.catalogo.muro.distanciaAtacado);
  }

  private repararMuro(muro: Muro): Respuesta {
    if (muro.vida >= muro.vidaMaxima) return { ok: false, motivo: 'lote-sano' };
    if (this.atacado(muro)) return { ok: false, motivo: 'muro-atacado' };
    const costo = this.costoRepararMuro(muro);
    if (!alcanza(this.recursos, costo)) return { ok: false, motivo: 'faltan-recursos' };
    this.pagar(costo);
    muro.vida = muro.vidaMaxima;
    return { ok: true };
  }

  private muroAdelante({ tramo, avanceEnTramo }: Enemigo): { muro: Muro; px: number } | null {
    const enPie = this.muros.filter((m) => m.vida > 0);
    if (enPie.length === 0) return null;
    const { enemigos, distancia: primera, separacion } = this.catalogo.muro.fila;
    const lejos = primera + separacion * Math.ceil(this.enemigos.length / enemigos);
    let actual: Tramo | null = tramo;
    let recorrido = -avanceEnTramo;
    while (actual && recorrido <= lejos) {
      const [cerca] = enPie
        .filter((m) => m.ubicacion.tramo === actual && recorrido + m.ubicacion.avance >= 0)
        .sort((a, b) => a.ubicacion.avance - b.ubicacion.avance);
      if (cerca) return { muro: cerca, px: recorrido + cerca.ubicacion.avance };
      recorrido += actual.largo;
      actual = this.recorrido.unicaSalida(actual.hasta);
    }
    return null;
  }

  private formarAnteMuros(): ReadonlyMap<number, number> {
    const libres = new Map<number, number>();
    for (const e of this.enemigos) e.anteMuro = null;
    if (this.muros.length === 0) return libres;
    const { enemigos: porFila, distancia: primera, separacion, queGolpean } = this.catalogo.muro.fila;
    const colas = new Map<Muro, { e: Enemigo; px: number }[]>();
    for (const e of this.enemigos) {
      if (e.frenadoPor !== null || !e.enCamino) continue;
      const adelante = this.muroAdelante(e);
      if (!adelante) continue;
      const cola = colas.get(adelante.muro) ?? [];
      cola.push({ e, px: adelante.px });
      colas.set(adelante.muro, cola);
    }
    for (const [{ id }, cola] of colas) {
      cola.sort((a, b) => a.px - b.px || a.e.id - b.e.id);
      cola.forEach(({ e, px }, i) => {
        const fila = Math.floor(i / porFila);
        const libre = px - primera - fila * separacion;
        libres.set(e.id, Math.max(0, libre));
        if (libre <= PX_DE_TOLERANCIA_ANTE_MURO) e.anteMuro = { id, golpea: fila < queGolpean };
      });
    }
    return libres;
  }

  private hayMuroEntre(enemigo: Enemigo, tropa: Tropa): boolean {
    const adelante = this.muroAdelante(enemigo);
    if (!adelante) return false;
    const desde = { tramo: enemigo.tramo, avance: enemigo.avanceEnTramo };
    const hasta = this.recorrido.haciaAdelante(desde, this.recorrido.ubicarMasCercano(tropa), PX_QUE_ADELANTA_PELEANDO);
    return hasta !== null && hasta >= adelante.px;
  }

  private alentar(): Respuesta {
    const { heroe } = this;
    if (!heroe) return { ok: false, motivo: 'no-disponible' };
    if (this.estado !== 'en-curso') return { ok: false, motivo: 'sin-combate' };
    if (this.pasosDeAliento > 0) return { ok: false, motivo: 'heroe-alentando' };
    if (this.alientosLibres <= 0) return { ok: false, motivo: 'heroe-gastado' };
    this.alientosUsados++;
    this.pasosDeAliento = enPasos(heroe.segundos);
    return { ok: true };
  }

  private mandarColumna(a: Punto): Respuesta {
    const motivo = this.rechazoDeColumna;
    if (motivo) return { ok: false, motivo };
    const ancla = this.recorrido.ubicarMasCercano(a);
    const destino = puntoEnTramo(ancla.tramo, ancla.avance);
    const { pxHastaElCamino, separacionEnColumna } = this.catalogo.caballeria;
    if (distancia(a, destino) > pxHastaElCamino) return { ok: false, motivo: 'fuera-del-camino' };
    const { columna, nodos, ingresos, salidas } = this.definicion;
    const { jinetes, segundos } = columna!;
    const lejania = (borde: Punto) => this.recorrido.porCalle(destino, borde).largo;
    const borde = [...ingresos, ...salidas].map((n) => nodos[n]!).sort((p, q) => lejania(p) - lejania(q))[0]!;
    const { inicio, direccion } = this.recorrido.ubicarMasCercano(borde).tramo;
    const haciaAfuera = distancia(inicio, borde) === 0 ? -separacionEnColumna : separacionEnColumna;
    this.columnasUsadas++;
    this.columnasEnLaOleada++;
    this.columna = { ancla, borde, pasos: enPasos(segundos) };
    const { vida } = this.catalogo.tropas.jinete;
    for (let lugar = 0; lugar < jinetes; lugar++) {
      const en = { x: borde.x + direccion.x * haciaAfuera * lugar, y: borde.y + direccion.y * haciaAfuera * lugar };
      const jinete = this.agregarTropa({ tipo: 'jinete', puesto: null, lugarEnFormacion: lugar, vida, en });
      Object.assign(jinete, { formado: true, enMarcha: true });
    }
    return { ok: true };
  }

  private guiarColumna(): void {
    const { columna } = this;
    if (!columna) return;
    columna.pasos = Math.max(0, columna.pasos - 1);
    const jinetes = this.tropas.filter((t) => t.puesto === null);
    if (jinetes.length === 0) this.columna = null;
    else if (columna.pasos === 0) for (const jinete of jinetes) this.volverAlBorde(jinete, columna.borde);
  }

  private volverAlBorde(jinete: Tropa, borde: Punto): void {
    const rival = this.enemigos.find((e) => e.id === jinete.frenaA);
    if (rival) this.soltar(jinete, rival);
    jinete.carga = null;
    if (!this.caminar(jinete, borde, this.catalogo.tropas[jinete.tipo].velocidad)) return;
    this.tropas.splice(this.tropas.indexOf(jinete), 1);
    this.eventos.push({ tipo: 'jinete-se-fue', id: jinete.id });
  }

  quedoAtras(puesto: number): boolean {
    if (!this.definicion.tierraArrasada || this.marchaPorSalir.length > 0 || this.protegidos.length === 0) return false;
    const falta = this.faltaPorCaminar(this.reuniones[puesto]!);
    return this.protegidos.every((p) => p.falta < falta);
  }

  private quemar(puesto: number): Respuesta {
    if (!this.definicion.tierraArrasada) return { ok: false, motivo: 'no-disponible' };
    const pabellon = this.pabellones.find((p) => p.puesto === puesto);
    const canon = this.canones.find((c) => c.puesto === puesto);
    if (!pabellon && !canon) return { ok: false, motivo: 'puesto-vacio' };
    if (!this.quedoAtras(puesto)) return { ok: false, motivo: 'caravana-cerca' };
    if (pabellon) {
      this.reintegrar(pabellon);
      this.pabellones.splice(this.pabellones.indexOf(pabellon), 1);
      this.reuniones[puesto] = pabellon.ancla;
    }
    if (canon) {
      this.reintegrar(canon);
      this.canones.splice(this.canones.indexOf(canon), 1);
    }
    const { x, y } = this.definicion.puestos[puesto]!;
    this.quemados.add(puesto);
    this.incendios.push({ puesto, x, y, pasos: enPasos(this.catalogo.reglas.incendio.segundos) });
    return { ok: true };
  }

  private apagarIncendios(): void {
    for (const incendio of [...this.incendios]) {
      incendio.pasos--;
      if (incendio.pasos <= 0) this.incendios.splice(this.incendios.indexOf(incendio), 1);
    }
  }

  private formarMarcha(): void {
    const { marcha } = this.definicion;
    if (!marcha) return;
    this.marchaPorSalir = marcha.grupos
      .flatMap(({ alSegundo, ingreso, cantidad }) =>
        Array.from({ length: cantidad }, (_, i) => ({ paso: this.paso + enPasos(alSegundo + i * SEGUNDOS_ENTRE_PROTEGIDOS), ingreso })),
      )
      .sort((a, b) => a.paso - b.paso);
  }

  private seguirMarcha(nodo: string): Tramo {
    const { ruta } = this.definicion.marcha!;
    const tramo = ruta ? this.recorrido.tramoDeRuta(nodo, ruta) : this.recorrido.sortearTramo(nodo, this.azar);
    if (!tramo) throw new Error(`La marcha no tiene por dónde seguir desde ${nodo}.`);
    return tramo;
  }

  private sacarProtegidos(): void {
    const { marcha } = this.definicion;
    if (!marcha) return;
    while (this.marchaPorSalir[0] && this.marchaPorSalir[0].paso <= this.paso) {
      const tramo = this.seguirMarcha(this.marchaPorSalir.shift()!.ingreso);
      const { vida } = this.catalogo.protegidos[marcha.unidad];
      const desplazamiento = this.sortearDesvio();
      const x = tramo.inicio.x + desplazamiento.x;
      const y = tramo.inicio.y + desplazamiento.y;
      this.protegidos.push({
        id: this.proximoId++,
        unidad: marcha.unidad,
        desplazamiento,
        tramo,
        avanceEnTramo: 0,
        falta: this.faltaPorCaminar({ tramo, avance: 0 }),
        detenido: false,
        vida,
        vidaMaxima: vida,
        x,
        y,
        xPrevio: x,
        yPrevio: y,
      });
    }
  }

  private moverProtegidos(): void {
    for (const p of [...this.protegidos]) {
      const { velocidad, distanciaQueDetiene = 0 }: DefProtegido = this.catalogo.protegidos[p.unidad];
      p.xPrevio = p.x;
      p.yPrevio = p.y;
      p.detenido = this.enemigos.some((e) => e.frenadoPor === null && distancia(e, p) <= distanciaQueDetiene);
      if (p.detenido) continue;
      p.avanceEnTramo += velocidad / PASOS_POR_SEGUNDO;
      while (p.avanceEnTramo >= p.tramo.largo && !this.metas.has(p.tramo.hasta)) {
        p.avanceEnTramo -= p.tramo.largo;
        p.tramo = this.seguirMarcha(p.tramo.hasta);
      }
      p.falta = this.faltaPorCaminar({ tramo: p.tramo, avance: p.avanceEnTramo });
      const en = puntoEnTramo(p.tramo, p.avanceEnTramo);
      p.x = en.x + p.desplazamiento.x;
      p.y = en.y + p.desplazamiento.y;
      if (p.avanceEnTramo < p.tramo.largo) continue;
      this.protegidos.splice(this.protegidos.indexOf(p), 1);
      this.salvados++;
      this.eventos.push({ tipo: 'salvado', id: p.id });
    }
  }

  private pasarSucesos(): void {
    if (this.suceso && --this.suceso.pasos <= 0) this.suceso = null;
    if (!this.sucesoPorVenir || this.sucesoPorVenir.paso > this.paso) return;
    const { tipo } = this.sucesoPorVenir;
    this.sucesoPorVenir = null;
    this.suceso = { tipo, pasos: enPasos(this.catalogo.sucesos[tipo].segundos) };
    this.eventos.push({ tipo: 'suceso', suceso: tipo });
  }

  private get efectoDelSuceso() {
    return this.suceso ? this.catalogo.sucesos[this.suceso.tipo] : null;
  }

  puedeFingirRetirada({ puesto }: Pabellon): boolean {
    return this.estado === 'en-curso' && this.quienesSeguirian(puesto).length > 0;
  }

  private quienesSeguirian(puesto: number): Enemigo[] {
    const grupo = this.tropas.filter((t) => t.puesto === puesto && t.formado);
    const { alcancePersecucion } = this.catalogo.reglas;
    return this.enemigos.filter((e) =>
      e.frenadoPor === null
        ? grupo.some((t) => this.recorrido.porCalle(e, t).largo <= alcancePersecucion)
        : grupo.some((t) => t.id === e.frenadoPor),
    );
  }

  private fingirRetirada(pabellon: Pabellon): Respuesta {
    const { puesto } = pabellon;
    if (!this.definicion.retiradaFingida) return { ok: false, motivo: 'no-disponible' };
    if (this.retiradaUsada) return { ok: false, motivo: 'retirada-usada' };
    if (!this.puedeFingirRetirada(pabellon)) return { ok: false, motivo: 'nadie-los-sigue' };
    const seguidores = this.quienesSeguirian(puesto);
    for (const e of seguidores) this.atraer(e);
    for (const t of this.tropas) {
      if (t.puesto === puesto) Object.assign(t, { frenaA: null, sale: false, apunta: null, formado: false, enMarcha: false, carga: null });
    }
    this.retiradaUsada = true;
    this.retirada = {
      puesto,
      reunion: this.puntoDelAncla(pabellon),
      seguidores: new Set(seguidores.map((e) => e.id)),
      pasos: enPasos(this.catalogo.reglas.segundosRetiradaFingida),
    };
    return { ok: true };
  }

  private atraer(enemigo: Enemigo): void {
    Object.assign(enemigo, { frenadoPor: null, sale: false, apunta: null, enCamino: false });
  }

  private sostenerRetirada(): void {
    const { retirada } = this;
    if (!retirada) return;
    const { alcancePersecucion } = this.catalogo.reglas;
    for (const e of this.enemigos) {
      if (e.frenadoPor !== null || retirada.seguidores.has(e.id)) continue;
      if (this.recorrido.porCalle(e, retirada.reunion).largo > alcancePersecucion) continue;
      this.atraer(e);
      retirada.seguidores.add(e.id);
    }
    retirada.pasos--;
    const quedaAlguno = this.enemigos.some((e) => retirada.seguidores.has(e.id));
    if (retirada.pasos <= 0 || !quedaAlguno) this.retirada = null;
  }

  avanzar(): EventoMision[] {
    if (this.estado !== 'en-curso' && this.estado !== 'entre-oleadas') return [];
    this.eventos = [];
    this.paso++;

    for (const u of [...this.tropas, ...this.enemigos]) {
      u.xPrevio = u.x;
      u.yPrevio = u.y;
      u.pasosParaAtacar = Math.max(0, u.pasosParaAtacar - 1);
      u.pasosParaTirar = Math.max(0, u.pasosParaTirar - 1);
    }

    this.pasosDeAliento = Math.max(0, this.pasosDeAliento - 1);
    this.sostenerRetirada();
    this.pasarSucesos();
    this.apagarIncendios();
    this.sacarProtegidos();
    this.moverProtegidos();
    this.moverEnemigos();
    this.sacarEnemigos();
    if (this.estado === 'en-curso') this.entregarPorTiempo();
    this.entrenar();
    this.equiparConvertidos();
    this.guiarColumna();
    this.asignarBloqueos();
    this.actuarTropas();
    this.actuarArtilleria();
    this.actuarEnemigos();
    this.revisarDeserciones();
    this.retirarBajas();
    if (this.estado === 'en-curso') this.revisarOleada();
    return this.eventos;
  }

  private sacarEnemigos(): void {
    while (this.salidas[0] && this.salidas[0].paso <= this.paso) {
      const { unidad, ingreso, evitaNodo } = this.salidas.shift()!;
      this.oleada = this.oleadasLanzadas;
      const tramo = this.recorrido.sortearTramo(ingreso, this.azar, evitaNodo);
      if (!tramo) throw new Error(`Desde ${ingreso} no sale ningún tramo.`);
      const desplazamiento = this.sortearDesvio();
      const x = tramo.inicio.x + desplazamiento.x;
      const y = tramo.inicio.y + desplazamiento.y;
      const vida = this.defEnemigo(unidad).vida * (this.definicion.vecesVidaEnemigo ?? 1);
      this.enemigos.push({
        id: this.proximoId++,
        unidad,
        desplazamiento,
        evitaNodo,
        tramo,
        avanceEnTramo: 0,
        distanciaRecorrida: 0,
        falta: this.faltaPorCaminar({ tramo, avance: 0 }),
        frenadoPor: null,
        enCamino: true,
        anteMuro: null,
        acosa: null,
        dudo: false,
        vida,
        vidaMaxima: vida,
        ...listo(),
        x,
        y,
        xPrevio: x,
        yPrevio: y,
      });
    }
  }

  private faltaPorCaminar({ tramo, avance }: Ubicacion): number {
    return tramo.largo - avance + (this.faltaDesde.get(tramo.hasta) ?? 0);
  }

  private moverEnemigos(): void {
    const libres = this.formarAnteMuros();
    for (const e of [...this.enemigos]) {
      const def = this.defEnemigo(e.unidad);
      const velocidad = def.velocidad * (this.efectoDelSuceso?.vecesVelocidadEnemiga ?? 1);
      e.acosa = e.frenadoPor === null ? this.protegidoAMano(e, this.catalogo.armas[def.arma].alcance) : null;
      const rival = this.tropas.find((t) => t.id === e.frenadoPor);
      if (rival) {
        if (e.sale) this.perseguir(e, rival, velocidad);
        continue;
      }
      if (e.apunta || e.acosa !== null || this.retenidoPorFuego(e)) continue;
      if (this.retirada?.seguidores.has(e.id)) {
        const { x, y } = this.retirada.reunion;
        this.caminar(e, { x: x + e.desplazamiento.x, y: y + e.desplazamiento.y }, velocidad);
        continue;
      }
      if (!e.enCamino) {
        this.volverAlCamino(e, velocidad);
        continue;
      }
      const pasos = Math.min(velocidad / PASOS_POR_SEGUNDO, libres.get(e.id) ?? Infinity);
      e.avanceEnTramo += pasos;
      e.distanciaRecorrida += pasos;

      while (e.avanceEnTramo >= e.tramo.largo && !this.metas.has(e.tramo.hasta)) {
        const siguiente = this.recorrido.sortearTramo(e.tramo.hasta, this.azar, e.evitaNodo);
        if (!siguiente) throw new Error(`Desde ${e.tramo.hasta} no sale ningún tramo.`);
        e.avanceEnTramo -= e.tramo.largo;
        e.tramo = siguiente;
      }
      e.falta = this.faltaPorCaminar({ tramo: e.tramo, avance: e.avanceEnTramo });
      const en = puntoEnTramo(e.tramo, e.avanceEnTramo);
      e.x = en.x + e.desplazamiento.x;
      e.y = en.y + e.desplazamiento.y;

      if (e.avanceEnTramo >= e.tramo.largo) {
        this.enemigos.splice(this.enemigos.indexOf(e), 1);
        this.filtrados++;
        this.eventos.push({ tipo: 'filtrado', id: e.id });
        if (this.definicion.filtradosDanan) this.danarProductorAlAzar();
      }
    }
  }

  private protegidoAMano(e: Enemigo, alcance: number): number | null {
    return this.protegidos.find((p) => p.vida > 0 && distancia(p, e) <= alcance)?.id ?? null;
  }

  private retenidoPorFuego(e: Enemigo): boolean {
    const { radio } = this.catalogo.reglas.incendio;
    return this.incendios.some((i) => distancia(i, e) <= radio);
  }

  private entregarPorTiempo(): void {
    for (const productor of this.productores) {
      if (productor.danado) continue;
      productor.pasosParaEntregar--;
      if (productor.pasosParaEntregar > 0) continue;
      productor.pasosParaEntregar = enPasos(this.catalogo.reglas.segundosEntreEntregas);
      this.entregar(productor, this.cantidadPorEntrega(productor));
    }
  }

  private entregar({ lote, tipo }: Productor, cantidad: number): void {
    const { recurso } = this.catalogo.produccion[tipo];
    this.recursos[recurso] += cantidad;
    this.eventos.push({ tipo: 'produccion', lote, recurso, cantidad });
  }

  private danarProductorAlAzar(): void {
    const sanos = this.productores.filter((p) => !p.danado);
    if (sanos.length === 0) return;
    sanos[Math.floor(this.azar() * sanos.length)]!.danado = true;
  }

  private entrenar(): void {
    for (const pabellon of this.pabellones) {
      const def = this.catalogo.pabellones[pabellon.tipo];

      if (pabellon.pasosParaSalir === null) {
        const presentes = this.tropas.filter((t) => t.puesto === pabellon.puesto).length;
        const falta = presentes < this.dotacion(pabellon);
        pabellon.sinRecursos = falta && !alcanza(this.recursos, def.costoSoldado);
        if (!falta || pabellon.sinRecursos) continue;
        this.pagar(def.costoSoldado);
        pabellon.pasosParaSalir = enPasos(def.segundosEntrenamiento);
      }

      pabellon.pasosParaSalir--;
      if (pabellon.pasosParaSalir <= 0) {
        pabellon.pasosParaSalir = null;
        this.sumarTropa(pabellon);
      }
    }
  }

  private sumarTropa(pabellon: Pabellon): Tropa {
    const { puesto, tipo } = pabellon;
    const ocupados = this.tropas.filter((t) => t.puesto === puesto).map((t) => t.lugarEnFormacion);
    let lugar = 0;
    while (ocupados.includes(lugar)) lugar++;

    const en = this.puerta(puesto);
    const tropa = this.tropaDe(tipo);
    const vida = this.vidaTropa(tropa, pabellon.nivel);
    return this.agregarTropa({ tipo: tropa, puesto, lugarEnFormacion: lugar, vida, en });
  }

  private puerta(puesto: number): Punto {
    const { x, y } = this.definicion.puestos[puesto]!;
    const { puertaDesdePuesto } = this.catalogo.reglas;
    return { x: x + puertaDesdePuesto.x, y: y + puertaDesdePuesto.y };
  }

  private agregarTropa({
    tipo,
    puesto,
    lugarEnFormacion,
    vida,
    en: { x, y },
  }: Pick<Tropa, 'tipo' | 'puesto' | 'lugarEnFormacion' | 'vida'> & { en: Punto }): Tropa {
    const tropa: Tropa = {
      id: this.proximoId++,
      tipo,
      puesto,
      lugarEnFormacion,
      formado: false,
      enMarcha: false,
      frenaA: null,
      carga: null,
      pasosParaCargar: 0,
      pasosFrenado: 0,
      vida,
      vidaMaxima: vida,
      ...listo(),
      x,
      y,
      xPrevio: x,
      yPrevio: y,
    };
    this.tropas.push(tropa);
    return tropa;
  }

  private volverAlCamino(e: Enemigo, velocidad: number): void {
    const aca = this.recorrido.ubicarMasCercano(e);
    const dejo = { tramo: e.tramo, avance: e.avanceEnTramo };
    const adelanto = this.recorrido.haciaAdelante(dejo, aca, PX_QUE_ADELANTA_PELEANDO, e.evitaNodo);
    if (adelanto !== null) {
      e.distanciaRecorrida += adelanto;
      e.tramo = aca.tramo;
      e.avanceEnTramo = aca.avance;
      e.falta = this.faltaPorCaminar(aca);
    }
    const { x, y } = puntoEnTramo(e.tramo, e.avanceEnTramo);
    e.enCamino = this.caminar(e, { x: x + e.desplazamiento.x, y: y + e.desplazamiento.y }, velocidad);
  }

  private caminar(u: Unidad, destino: Punto, velocidad: number): boolean {
    if (distancia(u, destino) > PX_EN_LINEA_RECTA) {
      const nodo = this.recorrido.porCalle(u, destino).nodos.find((n) => distancia(u, n) > 0.01);
      if (nodo) {
        acercar(u, nodo, velocidad);
        return false;
      }
    }
    return acercar(u, destino, velocidad);
  }

  private perseguir(u: Unidad, rival: Unidad, velocidad: number): void {
    if (distancia(u, rival) > this.contacto) this.caminar(u, rival, velocidad);
  }

  private trabar(tropa: Tropa, enemigo: Enemigo, sale: 'tropa' | 'enemigo'): void {
    tropa.frenaA = enemigo.id;
    enemigo.frenadoPor = tropa.id;
    tropa.sale = sale === 'tropa';
    enemigo.sale = sale === 'enemigo';
    (tropa.sale ? tropa : enemigo).apunta = null;
    if (enemigo.sale) enemigo.enCamino = false;
  }

  private responderAlTiro(tropa: Tropa, enemigo: Enemigo, herido: 'tropa' | 'enemigo'): void {
    if (tropa.frenaA !== null || enemigo.frenadoPor !== null || !tropa.formado) return;
    if (this.catalogo.tropas[tropa.tipo].montada) return;
    if ((herido === 'tropa' ? tropa : enemigo).vida <= 0) return;
    if (this.hayMuroEntre(enemigo, tropa)) return;
    if (this.recorrido.porCalle(tropa, enemigo).largo > this.catalogo.reglas.alcancePersecucion) return;
    this.trabar(tropa, enemigo, herido);
  }

  private asignarBloqueos(): void {
    for (const tropa of this.tropas) {
      if (tropa.frenaA !== null || !tropa.formado || this.catalogo.tropas[tropa.tipo].montada) continue;
      const { tipo, enMarcha } = tropa;
      const radioBloqueo = enMarcha ? this.contacto : this.catalogo.tropas[tipo].radioBloqueo;
      const lugar = enMarcha ? tropa : this.lugarDe(tropa);
      const porCalle = radioBloqueo + 2 * this.catalogo.reglas.desvioMaximo;
      const enemigo = this.masAdelantado(
        (e) =>
          e.frenadoPor === null &&
          distancia(lugar, e) <= radioBloqueo &&
          this.recorrido.porCalle(lugar, e).largo <= porCalle,
      );
      if (enemigo) this.trabar(tropa, enemigo, 'tropa');
    }
  }

  private actuarTropas(): void {
    for (const tropa of this.tropas) {
      if (tropa.puesto === null && this.columna?.pasos === 0) continue;
      const def = this.catalogo.tropas[tropa.tipo];
      const arma = this.catalogo.armas[def.arma];
      const { vecesRitmoPropio: ritmo } = this.catalogo.reglas;
      const golpe = { dano: this.danoTropa(tropa), segundosEntreAtaques: def.segundosEntreAtaques / ritmo };
      const rival = this.enemigos.find((e) => e.id === tropa.frenaA);

      if (def.montada && tropa.formado && this.cabalgar(tropa, rival, golpe)) continue;
      if (rival) {
        if (tropa.sale) this.perseguir(tropa, rival, def.velocidad);
        this.pelear(tropa, rival, arma, golpe);
        continue;
      }
      if (this.retirada?.puesto === tropa.puesto) {
        this.caminar(tropa, this.puerta(tropa.puesto), def.velocidad);
        continue;
      }
      if (!tropa.formado) {
        this.salirALaCalle(tropa, def.velocidad);
        continue;
      }
      if (tropa.enMarcha) {
        tropa.enMarcha = !this.caminar(tropa, this.lugarDe(tropa), def.velocidad);
        continue;
      }
      const elegir = () =>
        this.masAdelantado((e) => e.vida > 0 && this.aTiro(tropa, e, arma));
      const apuntando = this.tirar(tropa, this.conRitmo(arma, ritmo), golpe.dano, this.enemigos, elegir, (e) =>
        this.responderAlTiro(tropa, e, 'enemigo'),
      );
      if (!apuntando) this.caminar(tropa, this.lugarDe(tropa), def.velocidad);
    }
  }

  private cabalgar(jinete: Tropa, trabado: Enemigo | undefined, golpe: { dano: number; segundosEntreAtaques: number }): boolean {
    const { alcance, pxDeCarga, segundosEntreCargas } = this.catalogo.caballeria;
    const { arma, velocidad } = this.catalogo.tropas[jinete.tipo];
    jinete.pasosParaCargar = Math.max(0, jinete.pasosParaCargar - 1);
    if (trabado) {
      this.pelear(jinete, trabado, this.catalogo.armas[arma], golpe);
      jinete.pasosFrenado--;
      if (jinete.pasosFrenado <= 0) this.soltar(jinete, trabado);
      return true;
    }
    if (jinete.carga) {
      const blanco = this.enemigos.find((e) => e.id === jinete.carga!.blanco && e.vida > 0);
      if (!blanco) {
        jinete.carga = null;
        return false;
      }
      if (distancia(jinete, blanco) > this.contacto) this.caminar(jinete, blanco, velocidad);
      else this.chocar(jinete, blanco, golpe.dano);
      return true;
    }
    if (jinete.enMarcha || jinete.pasosParaCargar > 0) return false;
    const elegidos = new Set(this.tropas.map((t) => t.carga?.blanco));
    const lugar = this.lugarDe(jinete);
    const aMano = (e: Enemigo) => e.vida > 0 && this.recorrido.porCalle(lugar, e).largo <= alcance;
    const blanco = this.masAdelantado((e) => !elegidos.has(e.id) && aMano(e)) ?? this.masAdelantado(aMano);
    if (!blanco) return false;
    jinete.carga = { blanco: blanco.id, conImpulso: this.recorrido.porCalle(jinete, blanco).largo >= pxDeCarga };
    jinete.pasosParaCargar = enPasos(segundosEntreCargas);
    this.eventos.push({ tipo: 'carga', id: jinete.id, ...entre(jinete, blanco) });
    return true;
  }

  private chocar(jinete: Tropa, enemigo: Enemigo, dano: number): void {
    const { vecesDano, segundosEntreCargas, segundosFrenado, probabilidadDeFreno } = this.catalogo.caballeria;
    this.danar(enemigo, dano * (jinete.carga!.conImpulso ? vecesDano : 1));
    this.eventos.push({ tipo: 'golpe', id: jinete.id, contra: 'soldado', ...entre(jinete, enemigo) });
    jinete.carga = null;
    jinete.enMarcha = false;
    jinete.pasosParaCargar = enPasos(segundosEntreCargas);
    jinete.pasosParaAtacar = enPasos(this.catalogo.tropas[jinete.tipo].segundosEntreAtaques);
    if (enemigo.vida <= 0 || enemigo.frenadoPor !== null) return;
    if (this.azar() >= probabilidadDeFreno[this.defEnemigo(enemigo.unidad).arma]) return;
    this.trabar(jinete, enemigo, 'tropa');
    jinete.pasosFrenado = enPasos(segundosFrenado);
  }

  private soltar(tropa: Tropa, enemigo: Enemigo): void {
    Object.assign(tropa, { frenaA: null, sale: false });
    Object.assign(enemigo, { frenadoPor: null, sale: false });
  }

  private salirALaCalle(tropa: Tropa, velocidad: number): void {
    const inicial = this.reuniones[tropa.puesto!]!;
    const movida = this.reunion(tropa.puesto) !== inicial;
    const destino = movida ? puntoEnTramo(inicial.tramo, inicial.avance) : this.lugarDe(tropa);
    if (!acercar(tropa, destino, velocidad)) return;
    tropa.formado = true;
    tropa.enMarcha = movida;
  }

  private actuarEnemigos(): void {
    if (this.efectoDelSuceso?.vecesVelocidadEnemiga !== undefined) {
      for (const e of this.enemigos) e.apunta = null;
      return;
    }
    for (const enemigo of this.enemigos) {
      const def = this.defEnemigo(enemigo.unidad);
      const arma = this.catalogo.armas[def.arma];
      const rival = this.tropas.find((t) => t.id === enemigo.frenadoPor);
      if (rival) {
        const montado = this.catalogo.tropas[rival.tipo].montada && def.arma === 'lanza';
        this.pelear(enemigo, rival, arma, montado ? { ...def, dano: def.dano * this.catalogo.caballeria.vecesDanoDeLanza } : def);
        continue;
      }
      if (this.retirada?.seguidores.has(enemigo.id)) continue;
      const masCerca = <T extends Blanco>(blancos: readonly T[]) =>
        blancos
          .filter((b) => b.vida > 0 && this.aTiro(enemigo, b, arma))
          .sort((a, b) => distancia(a, enemigo) - distancia(b, enemigo) || a.id - b.id)[0];
      const elegir = () => masCerca(this.tropas.filter((t) => t.formado)) ?? masCerca(this.protegidos) ?? masCerca(this.canones);
      const apuntando = this.tirar(enemigo, arma, def.dano, [...this.tropas, ...this.protegidos, ...this.canones], elegir, (blanco) => {
        if ('frenaA' in blanco) this.responderAlTiro(blanco, enemigo, 'tropa');
      });
      if (apuntando) continue;
      this.golpearMuro(enemigo, def);
      this.golpearProtegido(enemigo, def);
    }
  }

  private golpearProtegido(enemigo: Enemigo, { dano, segundosEntreAtaques }: DefEnemigo): void {
    const protegido = this.protegidos.find((p) => p.id === enemigo.acosa && p.vida > 0);
    if (!protegido || enemigo.frenadoPor !== null || enemigo.pasosParaAtacar > 0) return;
    this.danar(protegido, dano);
    enemigo.pasosParaAtacar = enPasos(segundosEntreAtaques);
    this.eventos.push({ tipo: 'golpe', id: enemigo.id, contra: 'protegido', ...entre(enemigo, protegido) });
  }

  private golpearMuro(enemigo: Enemigo, { dano, segundosEntreAtaques }: DefEnemigo): void {
    const { anteMuro } = enemigo;
    if (!anteMuro?.golpea || enemigo.frenadoPor !== null || enemigo.pasosParaAtacar > 0) return;
    const muro = this.muros.find((m) => m.id === anteMuro.id);
    if (!muro || muro.vida <= 0) return;
    this.danar(muro, dano * this.catalogo.muro.vecesDano);
    enemigo.pasosParaAtacar = enPasos(segundosEntreAtaques);
    this.eventos.push({ tipo: 'golpe', id: enemigo.id, contra: 'muro', ...entre(enemigo, muro) });
  }

  alcanceCanon({ nivel }: Canon): number {
    return this.catalogo.artilleria.alcancePorNivel[nivel - 1] ?? 0;
  }

  hostigado(canon: Canon): boolean {
    const { distanciaHostigado } = this.catalogo.artilleria;
    return this.enemigos.some(
      (e) =>
        e.vida > 0 &&
        e.frenadoPor === null &&
        e.anteMuro === null &&
        !this.retirada?.seguidores.has(e.id) &&
        distancia(e, canon) <= distanciaHostigado,
    );
  }

  private actuarArtilleria(): void {
    const { alcanceMinimo, radioDano, gradosDeTiro, dano, segundosRecargaPorNivel } = this.catalogo.artilleria;
    for (const canon of this.canones) {
      canon.pasosParaTirar = Math.max(0, canon.pasosParaTirar - 1);
      if (canon.vida <= 0 || canon.pasosParaTirar > 0 || this.hostigado(canon)) continue;
      const blanco = elegirBlanco(canon, this.enemigos, { alcance: this.alcanceCanon(canon), alcanceMinimo, radioDano, gradosDeTiro });
      if (!blanco) continue;
      canon.pasosParaTirar = enPasos(segundosRecargaPorNivel[canon.nivel - 1] ?? 0);
      for (const e of alcanzados(blanco, this.enemigos, radioDano)) this.danar(e, dano);
      this.eventos.push({ tipo: 'canonazo', puesto: canon.puesto, ...entre(canon, blanco) });
    }
  }

  private aTiro(u: Unidad, blanco: Blanco, { alcance, disparo }: DefArma): boolean {
    const lejos = distancia(u, blanco);
    return disparo !== null && lejos > alcance && lejos <= disparo.alcance * this.vecesAlcanceDelFusil;
  }

  private get vecesAlcanceDelFusil(): number {
    return this.efectoDelSuceso?.vecesAlcanceDelFusil ?? 1;
  }

  alcanceDeTiro({ tipo }: Pabellon): number | null {
    const { disparo } = this.catalogo.armas[this.catalogo.tropas[this.tropaDe(tipo)].arma];
    return disparo && disparo.alcance * this.vecesAlcanceDelFusil;
  }

  private pelear(u: Unidad, rival: Unidad, arma: DefArma, golpe: { dano: number; segundosEntreAtaques: number }): void {
    if (distancia(u, rival) <= arma.alcance) {
      u.apunta = null;
      if (u.pasosParaAtacar > 0) return;
      this.danar(rival, golpe.dano);
      u.pasosParaAtacar = enPasos(golpe.segundosEntreAtaques);
      this.eventos.push({ tipo: 'golpe', id: u.id, contra: 'soldado', ...entre(u, rival) });
    } else if (!u.sale) this.tirar(u, arma, golpe.dano, [rival], () => rival);
  }

  private conRitmo(arma: DefArma, veces: number): DefArma {
    const { disparo } = arma;
    return disparo ? { ...arma, disparo: { ...disparo, segundosRecarga: disparo.segundosRecarga / veces } } : arma;
  }

  private tirar<T extends Blanco>(
    u: Unidad,
    arma: DefArma,
    dano: number,
    posibles: readonly T[],
    elegir: () => T | undefined,
    alAcertar?: (blanco: T) => void,
  ): boolean {
    const { disparo } = arma;
    if (!disparo) return false;
    if (!u.apunta) {
      const blanco = u.pasosParaTirar === 0 ? elegir() : undefined;
      if (!blanco || !this.aTiro(u, blanco, arma)) return false;
      u.apunta = { blanco: blanco.id, pasos: enPasos(disparo.segundosApuntar) };
      return true;
    }
    const blanco = posibles.find((p) => p.id === u.apunta!.blanco);
    if (!blanco || blanco.vida <= 0 || !this.aTiro(u, blanco, arma)) {
      u.apunta = null;
      return false;
    }
    u.apunta.pasos--;
    if (u.apunta.pasos > 0) return true;
    u.apunta = null;
    u.pasosParaTirar = enPasos(disparo.segundosRecarga);
    this.danar(blanco, dano * disparo.vecesDano);
    this.eventos.push({ tipo: 'disparo', id: u.id, ...entre(u, blanco) });
    alAcertar?.(blanco);
    return true;
  }

  private danoTropa({ tipo, puesto }: Tropa): number {
    const nivel = this.pabellones.find((p) => p.puesto === puesto)?.nivel ?? 1;
    const aliento = this.pasosDeAliento > 0 ? this.heroe!.vecesDano : 1;
    return aliento * this.catalogo.tropas[tipo].dano * (1 + (nivel - 1) * this.catalogo.reglas.mejora.aumentoDano);
  }

  private revisarDeserciones(): void {
    const { desercionDesde } = this.definicion;
    if (desercionDesde === undefined || this.oleada < desercionDesde) return;
    const { parteDeVida, probabilidad } = this.catalogo.reglas.desercion;
    for (const e of [...this.enemigos]) {
      if (e.dudo || e.vida <= 0 || e.vida >= e.vidaMaxima * parteDeVida) continue;
      e.dudo = true;
      if (this.azar() < probabilidad) this.pasarseDeBando(e);
    }
  }

  private pasarseDeBando(e: Enemigo): void {
    const cuantos = (p: Pabellon) => this.tropas.filter((t) => t.puesto === p.puesto).length;
    const lejania = (p: Pabellon) => distancia(e, this.definicion.puestos[p.puesto]!);
    const pabellon = this.pabellones
      .filter((p) => !this.catalogo.tropas[this.tropaDe(p.tipo)].montada && cuantos(p) < this.dotacion(p))
      .sort((a, b) => lejania(a) - lejania(b))[0];
    if (!pabellon) return;
    this.enemigos.splice(this.enemigos.indexOf(e), 1);
    this.soltarBloqueos();
    const tropa = this.sumarTropa(pabellon);
    const { x, y } = e;
    const vida = tropa.vidaMaxima * this.catalogo.reglas.desercion.vidaAlPasarse;
    Object.assign(tropa, { x, y, xPrevio: x, yPrevio: y, vida, formado: true, enMarcha: true });
    this.desertores++;
    this.eventos.push({ tipo: 'desercion', id: e.id });
  }

  private retirarBajas(): void {
    for (const { id } of this.protegidos.filter((p) => p.vida <= 0)) {
      this.protegidos.splice(this.protegidos.findIndex((p) => p.id === id), 1);
      this.perdidos++;
      this.eventos.push({ tipo: 'perdido', id });
    }
    for (const { id } of this.enemigos.filter((e) => e.vida <= 0)) {
      this.enemigos.splice(
        this.enemigos.findIndex((e) => e.id === id),
        1,
      );
      this.bajasEnemigas++;
      this.eventos.push({ tipo: 'baja', id, bando: 'enemigo' });
    }
    for (const { id } of this.tropas.filter((t) => t.vida <= 0)) {
      this.tropas.splice(this.tropas.findIndex((t) => t.id === id), 1);
      this.bajasPropias++;
      this.eventos.push({ tipo: 'baja', id, bando: 'propio' });
    }
    this.soltarBloqueos();
  }

  private soltarBloqueos(): void {
    for (const tropa of this.tropas) {
      if (!this.enemigos.some((e) => e.id === tropa.frenaA)) {
        tropa.frenaA = null;
        tropa.sale = false;
      }
    }
    for (const enemigo of this.enemigos) {
      if (!this.tropas.some((t) => t.id === enemigo.frenadoPor)) {
        enemigo.frenadoPor = null;
        enemigo.sale = false;
      }
    }
  }

  private revisarOleada(): void {
    const { objetivo = OBJETIVO_COMUN, limiteFiltrados, oleadas } = this.definicion;
    const avance = evaluar(objetivo, {
      filtrados: this.filtrados,
      limiteFiltrados,
      quedanEnemigos: this.salidas.length > 0 || this.enemigos.length > 0,
      quedanOleadas: this.oleadasLanzadas < oleadas.length,
      vencioElTiempo: this.segundosFijos !== null && this.paso >= this.pasoFinDeOleada,
      salvados: this.salvados,
      enCamino: this.protegidos.length + this.marchaPorSalir.length,
    });
    if (avance === 'sigue') return;
    if (avance === 'oleada-superada') {
      this.cerrarOleada();
      if (this.segundosFijos !== null) this.lanzarOleada();
      return;
    }
    this.estado = avance;
    this.eventos.push({ tipo: 'fin', estado: avance });
  }

  private cerrarOleada(): void {
    this.estado = 'entre-oleadas';
    const { ayudaVecinos: ayuda } = this.catalogo.reglas;
    this.sumarRecursos(ayuda);
    this.reponerTropa();
    this.eventos.push({ tipo: 'oleada-superada', ayuda });
    for (const productor of this.productores) {
      const cantidad = this.cantidadPorOleada(productor);
      if (!productor.danado && cantidad > 0) this.entregar(productor, cantidad);
    }
  }

  private reponerTropa(): void {
    for (const tropa of this.tropas) tropa.vida = tropa.vidaMaxima;
    for (const pabellon of this.pabellones) {
      if (pabellon.pasosParaSalir !== null) {
        this.sumarRecursos(this.catalogo.pabellones[pabellon.tipo].costoSoldado);
        pabellon.pasosParaSalir = null;
      }
      const presentes = this.tropas.filter((t) => t.puesto === pabellon.puesto).length;
      for (let i = presentes; i < this.dotacion(pabellon); i++) this.sumarTropa(pabellon);
    }
  }

  private sumarRecursos(cuanto: Partial<Recursos>): void {
    for (const r of Object.keys(cuanto) as Recurso[]) this.recursos[r] += cuanto[r] ?? 0;
  }

  private pagar(costo: Partial<Recursos>): void {
    for (const r of Object.keys(costo) as Recurso[]) this.recursos[r] -= costo[r] ?? 0;
  }

  private danar(blanco: Blanco, dano: number): void {
    const aguante = 'formado' in blanco && this.pasosDeAliento > 0 ? this.heroe!.vecesVida : 1;
    blanco.vida -= (dano / aguante) * (1 + (this.azar() * 2 - 1) * this.catalogo.reglas.variacionDano);
  }

  private masAdelantado(cumple: (e: Enemigo) => boolean): Enemigo | undefined {
    let mejor: Enemigo | undefined;
    for (const e of this.enemigos) {
      if (cumple(e) && (!mejor || e.falta < mejor.falta)) mejor = e;
    }
    return mejor;
  }

  private defEnemigo(unidad: string): DefEnemigo {
    const def = this.catalogo.enemigos[unidad];
    if (!def) throw new Error(`Falta ${unidad} en el catálogo de enemigos.`);
    return def;
  }

  private sortearDesvio(): Punto {
    const { desvioMaximo, desvioMaximoAbajo } = this.catalogo.reglas;
    const angulo = this.azar() * Math.PI * 2;
    const radio = Math.sqrt(this.azar()) * desvioMaximo;
    return { x: Math.cos(angulo) * radio, y: Math.min(desvioMaximoAbajo, Math.sin(angulo) * radio) };
  }

  private revisarCaminos(): void {
    const { ingresos, oleadas } = this.definicion;
    for (const { ingreso: pedido = this.primerIngreso } of oleadas.flat()) {
      if (!ingresos.includes(pedido)) throw new Error(`Una oleada entra por ${pedido}, que no es un ingreso.`);
    }
    for (const nodo of ingresos.flatMap((i) => [...this.recorrido.alcanzables(i, this.metas)])) {
      if (![...this.recorrido.alcanzables(nodo, this.metas)].some((n) => this.metas.has(n))) {
        throw new Error(`Desde ${nodo} no se llega a ninguna salida.`);
      }
    }
  }

  private separarReuniones(): Ubicacion[] {
    const { separacionFormaciones: minima } = this.catalogo.reglas;
    const { puestos, reuniones = puestos } = this.definicion;
    const listas: Ubicacion[] = [];
    const cerca = (a: Ubicacion, b: Ubicacion) =>
      this.recorrido.porCalle(puntoEnTramo(a.tramo, a.avance), puntoEnTramo(b.tramo, b.avance)).largo;
    const separacion = (u: Ubicacion) => Math.min(Infinity, ...listas.map((otra) => cerca(u, otra)));
    for (const punto of reuniones) {
      const pedida = this.recorrido.ubicarMasCercano(punto);
      let elegida = pedida;
      for (let px = 0; separacion(elegida) < minima - 0.01 && px <= minima * reuniones.length; px += minima / 4) {
        const lados = [this.recorrido.correr(pedida, -px), this.recorrido.correr(pedida, px)];
        elegida = lados.sort((a, b) => separacion(b) - separacion(a))[0]!;
      }
      listas.push({ tramo: elegida.tramo, avance: elegida.avance });
    }
    return listas;
  }

  private get contacto(): number {
    return Math.min(...Object.values(this.catalogo.armas).map((a) => a.alcance));
  }

  private reunion(puesto: number | null): Ubicacion {
    const reunion =
      puesto === null ? this.columna?.ancla : (this.pabellones.find((p) => p.puesto === puesto)?.ancla ?? this.reuniones[puesto]);
    if (!reunion) throw new Error(`No existe el puesto ${puesto}.`);
    return reunion;
  }

  rumboEn(p: Punto): Punto {
    return this.recorrido.ubicarMasCercano(p).tramo.direccion;
  }

  frente(puesto: number | null): Punto {
    const { x, y } = this.reunion(puesto).tramo.direccion;
    return { x: -x, y: -y };
  }

  private lugarDe({ puesto, lugarEnFormacion }: Tropa): Punto {
    const { x: ancho, y: alto } = this.catalogo.reglas.separacionInfantes;
    const { recorrido } = this;
    let centro: Ubicacion = this.reunion(puesto);
    for (const lado of [1, -1]) centro = recorrido.correr(centro, -lado * recorrido.correr(centro, (lado * ancho) / 2).falto);
    const enCuadro = lugarEnFormacion < INFANTES_EN_CUADRO;
    const tercera = recorrido.correr(centro, ancho * 1.5).falto === 0 ? 2 : -1;
    const columna = enCuadro ? lugarEnFormacion % 2 : tercera;
    const fila = enCuadro ? Math.floor(lugarEnFormacion / 2) : lugarEnFormacion - INFANTES_EN_CUADRO;
    const { tramo, avance } = recorrido.correr(centro, (columna - 0.5) * ancho);
    const { x, y } = puntoEnTramo(tramo, avance);
    const aLoAncho = (fila - 0.5) * alto;
    return { x: x - tramo.direccion.y * aLoAncho, y: y + tramo.direccion.x * aLoAncho };
  }
}

const listo = () => ({ pasosParaAtacar: 0, pasosParaTirar: 0, apunta: null, sale: false });

const entre = (u: Punto, blanco: Punto) => ({ desde: { x: u.x, y: u.y }, hasta: { x: blanco.x, y: blanco.y } });

function acercar(u: Unidad, destino: Punto, velocidad: number): boolean {
  const falta = distancia(u, destino);
  const avance = velocidad / PASOS_POR_SEGUNDO;
  const parte = falta <= avance ? 1 : avance / falta;
  u.x += (destino.x - u.x) * parte;
  u.y += (destino.y - u.y) * parte;
  return parte === 1;
}

function programar(tandas: Oleada, ingresoComun: string, espera: number, desdePaso: number): Salida[] {
  const ultima = new Map<string, number>();
  const salidas = tandas.flatMap(({ unidad, cantidad, segundosEntreUnidades, evitaNodo, ingreso = ingresoComun }) =>
    Array.from({ length: cantidad }, () => {
      const anterior = ultima.get(ingreso);
      const segundo = anterior === undefined ? espera : anterior + segundosEntreUnidades;
      ultima.set(ingreso, segundo);
      return { paso: desdePaso + enPasos(segundo), unidad, ingreso, evitaNodo };
    }),
  );
  return salidas.sort((a, b) => a.paso - b.paso);
}
