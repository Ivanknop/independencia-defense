import { crearAzar, type Azar } from './azar';
import { puntoEnTramo, Recorrido, type DefRecorrido, type Tramo, type Ubicacion } from './recorrido';
import {
  distancia,
  type Catalogo,
  type DefEnemigo,
  type Punto,
  type Recurso,
  type Recursos,
  type TipoEntrenable,
  type TipoProduccion,
  type TipoTropa,
} from './tipos';

export const PASOS_POR_SEGUNDO = 20;
const CAZADORES_POR_FILA = 3;
const INFANTES_EN_CUADRO = 4;

const enPasos = (segundos: number) => Math.round(segundos * PASOS_POR_SEGUNDO);

export interface Tanda {
  readonly unidad: string;
  readonly cantidad: number;
  readonly segundosEntreUnidades: number;
  readonly evitaNodo?: string;
}

export type Oleada = readonly Tanda[];

export interface TropaPrestada {
  readonly tipo: TipoTropa;
  readonly grupos: number;
  readonly soldadosPorGrupo: number;
}

export interface DefMision extends DefRecorrido {
  readonly ingreso: string;
  readonly llegada: string;
  readonly limiteFiltrados: number;
  readonly puestos: readonly Punto[];
  readonly reuniones: readonly Punto[];
  readonly retaguardia: readonly Punto[];
  readonly pabellones: readonly TipoEntrenable[];
  readonly tropaDePabellon?: Partial<Record<TipoEntrenable, TipoTropa>>;
  readonly produccion: readonly TipoProduccion[];
  readonly tropaPrestada?: TropaPrestada;
  readonly filtradosDanan?: boolean;
  readonly oleadas: readonly Oleada[];
}

export interface Ajustes {
  readonly segundosHastaOleada: number;
  readonly recursos: Recursos;
}

interface Unidad {
  readonly id: number;
  vida: number;
  vidaMaxima: number;
  x: number;
  y: number;
  xPrevio: number;
  yPrevio: number;
  pasosParaAtacar: number;
}

export interface Tropa extends Unidad {
  readonly tipo: TipoTropa;
  readonly puesto: number;
  readonly lugarEnFormacion: number;
  formado: boolean;
  frenaA: number | null;
}

export interface Enemigo extends Unidad {
  readonly unidad: string;
  readonly desplazamiento: Punto;
  readonly evitaNodo: string | undefined;
  tramo: Tramo;
  avanceEnTramo: number;
  distanciaRecorrida: number;
  frenadoPor: number | null;
}

interface Salida {
  readonly paso: number;
  readonly unidad: string;
  readonly evitaNodo: string | undefined;
}

interface Edificio {
  nivel: number;
  gastado: Partial<Recursos>;
}

export interface Pabellon extends Edificio {
  readonly puesto: number;
  readonly tipo: TipoEntrenable;
  pasosParaSalir: number | null;
  sinRecursos: boolean;
}

export interface Productor extends Edificio {
  readonly lote: number;
  readonly tipo: TipoProduccion;
  pasosParaEntregar: number;
  danado: boolean;
}

export type EstadoMision = 'preparacion' | 'entre-oleadas' | 'en-curso' | 'victoria' | 'derrota';

export type Orden =
  | { tipo: 'colocar'; puesto: number }
  | { tipo: 'mover'; desde: number; hasta: number }
  | { tipo: 'empezar' }
  | { tipo: 'seguir' }
  | { tipo: 'construir'; puesto: number; pabellon: TipoEntrenable }
  | { tipo: 'mejorar'; puesto: number }
  | { tipo: 'vender'; puesto: number }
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
  | 'nivel-maximo'
  | 'lote-inexistente'
  | 'lote-ocupado'
  | 'lote-vacio'
  | 'lote-sano'
  | 'faltan-recursos';

export type Respuesta = { ok: true } | { ok: false; motivo: MotivoRechazo };

export type EventoMision =
  | { tipo: 'disparo'; desde: Punto; hasta: Punto }
  | { tipo: 'baja'; id: number; bando: 'propio' | 'enemigo' }
  | { tipo: 'filtrado'; id: number }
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

  private readonly recorrido: Recorrido;
  private readonly reuniones: Ubicacion[];
  private readonly azar: Azar;
  private salidas: Salida[] = [];
  private oleadasLanzadas = 0;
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
    this.recorrido = new Recorrido(definicion);
    this.reuniones = this.separarReuniones();
    this.azar = crearAzar(semilla);
  }

  get segundosHastaOleada(): number {
    if (this.oleada === this.oleadasLanzadas) return 0;
    return ((this.salidas[0]?.paso ?? 0) - this.paso) / PASOS_POR_SEGUNDO;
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
    if (orden.tipo === 'construir') return this.construir(orden);
    if (orden.tipo === 'producir') return this.producir(orden);
    if (orden.tipo === 'mejorar-lote' || orden.tipo === 'vender-lote' || orden.tipo === 'reparar-lote') {
      const productor = this.productores.find((p) => p.lote === orden.lote);
      if (!productor) return { ok: false, motivo: 'lote-vacio' };
      if (orden.tipo === 'mejorar-lote') return this.subirNivel(productor);
      if (orden.tipo === 'reparar-lote') return this.reparar(productor);
      this.reintegrar(productor);
      this.productores.splice(this.productores.indexOf(productor), 1);
      return { ok: true };
    }
    const pabellon = this.pabellones.find((p) => p.puesto === orden.puesto);
    if (!pabellon) return { ok: false, motivo: 'puesto-vacio' };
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
    this.salidas = programar(tandas, this.ajustes.segundosHastaOleada, this.paso);
    this.estado = 'en-curso';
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

  costoMejora(edificio: Pabellon | Productor): Partial<Recursos> | null {
    const { costo } =
      'puesto' in edificio ? this.catalogo.pabellones[edificio.tipo] : this.catalogo.produccion[edificio.tipo];
    const veces = this.catalogo.reglas.mejora.vecesCosto[edificio.nivel - 1];
    return veces === undefined ? null : multiplicarCosto(costo, veces);
  }

  devolucion({ gastado }: Edificio): Partial<Recursos> {
    return multiplicarCosto(gastado, this.catalogo.reglas.fraccionDevuelta);
  }

  costoReparar({ tipo }: Productor): Partial<Recursos> {
    const { fraccionReparacion } = this.catalogo.reglas;
    const { costo } = this.catalogo.produccion[tipo];
    return Object.fromEntries(Object.entries(costo).map(([r, n]) => [r, Math.ceil(n * fraccionReparacion)]));
  }

  cantidadPorOleada({ tipo, nivel }: Productor): number {
    return this.catalogo.produccion[tipo].cantidadPorOleada?.[nivel - 1] ?? 0;
  }

  cantidadPorEntrega({ tipo, nivel }: Productor): number {
    return this.catalogo.produccion[tipo].cantidadPorNivel[nivel - 1] ?? 0;
  }

  tropaDe(tipo: TipoEntrenable): TipoTropa {
    return this.definicion.tropaDePabellon?.[tipo] ?? tipo;
  }

  dotacion({ tipo, nivel }: Pabellon): number {
    return this.catalogo.pabellones[tipo].dotacion + (nivel - 1) * this.catalogo.reglas.mejora.soldadosExtra;
  }

  private subirNivel(edificio: Pabellon | Productor): Respuesta {
    const costo = this.costoMejora(edificio);
    if (!costo) return { ok: false, motivo: 'nivel-maximo' };
    if (!alcanza(this.recursos, costo)) return { ok: false, motivo: 'faltan-recursos' };
    this.pagar(costo);
    edificio.gastado = sumar(edificio.gastado, costo);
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

  private reintegrar(edificio: Edificio): void {
    this.sumarRecursos(this.devolucion(edificio));
  }

  private mejorar(pabellon: Pabellon): Respuesta {
    const respuesta = this.subirNivel(pabellon);
    if (!respuesta.ok) return respuesta;
    const vida = this.vidaTropa(pabellon);
    for (const t of this.tropas.filter((t) => t.puesto === pabellon.puesto)) {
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
    return { ok: true };
  }

  private vidaTropa({ tipo, nivel }: Pabellon): number {
    return this.catalogo.tropas[this.tropaDe(tipo)].vida * (1 + (nivel - 1) * this.catalogo.reglas.mejora.aumentoVida);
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
    if (this.pabellones.some((p) => p.puesto === orden.puesto)) {
      return { ok: false, motivo: 'puesto-ocupado' };
    }
    const { costo } = this.catalogo.pabellones[orden.pabellon];
    if (!alcanza(this.recursos, costo)) return { ok: false, motivo: 'faltan-recursos' };

    this.pagar(costo);
    this.pabellones.push({
      puesto: orden.puesto,
      tipo: orden.pabellon,
      nivel: 1,
      gastado: costo,
      pasosParaSalir: null,
      sinRecursos: false,
    });
    return { ok: true };
  }

  avanzar(): EventoMision[] {
    if (this.estado !== 'en-curso' && this.estado !== 'entre-oleadas') return [];
    this.eventos = [];
    this.paso++;

    for (const u of [...this.tropas, ...this.enemigos]) {
      u.xPrevio = u.x;
      u.yPrevio = u.y;
      u.pasosParaAtacar = Math.max(0, u.pasosParaAtacar - 1);
    }

    this.moverEnemigos();
    this.sacarEnemigos();
    if (this.estado === 'en-curso') this.entregarPorTiempo();
    this.entrenar();
    this.asignarBloqueos();
    this.actuarTropas();
    this.atacarEnemigos();
    this.retirarBajas();
    if (this.estado === 'en-curso') this.revisarOleada();
    return this.eventos;
  }

  private sacarEnemigos(): void {
    while (this.salidas[0] && this.salidas[0].paso <= this.paso) {
      const { unidad, evitaNodo } = this.salidas.shift()!;
      this.oleada = this.oleadasLanzadas;
      const tramo = this.recorrido.sortearTramo(this.definicion.ingreso, this.azar, evitaNodo);
      if (!tramo) throw new Error(`Desde ${this.definicion.ingreso} no sale ningún tramo.`);
      const desplazamiento = this.sortearDesvio();
      const x = tramo.inicio.x + desplazamiento.x;
      const y = tramo.inicio.y + desplazamiento.y;
      const { vida } = this.defEnemigo(unidad);
      this.enemigos.push({
        id: this.proximoId++,
        unidad,
        desplazamiento,
        evitaNodo,
        tramo,
        avanceEnTramo: 0,
        distanciaRecorrida: 0,
        frenadoPor: null,
        vida,
        vidaMaxima: vida,
        pasosParaAtacar: 0,
        x,
        y,
        xPrevio: x,
        yPrevio: y,
      });
    }
  }

  private moverEnemigos(): void {
    for (const e of [...this.enemigos]) {
      if (e.frenadoPor !== null) continue;
      const pasos = this.defEnemigo(e.unidad).velocidad / PASOS_POR_SEGUNDO;
      e.avanceEnTramo += pasos;
      e.distanciaRecorrida += pasos;

      while (e.avanceEnTramo >= e.tramo.largo && e.tramo.hasta !== this.definicion.llegada) {
        const siguiente = this.recorrido.sortearTramo(e.tramo.hasta, this.azar, e.evitaNodo);
        if (!siguiente) throw new Error(`Desde ${e.tramo.hasta} no sale ningún tramo.`);
        e.avanceEnTramo -= e.tramo.largo;
        e.tramo = siguiente;
      }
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

  private sumarTropa(pabellon: Pabellon): void {
    const { puesto, tipo } = pabellon;
    const ocupados = this.tropas.filter((t) => t.puesto === puesto).map((t) => t.lugarEnFormacion);
    let lugar = 0;
    while (ocupados.includes(lugar)) lugar++;

    const { x: xPuesto, y: yPuesto } = this.definicion.puestos[puesto]!;
    const { puertaDesdePuesto } = this.catalogo.reglas;
    const en = { x: xPuesto + puertaDesdePuesto.x, y: yPuesto + puertaDesdePuesto.y };
    this.agregarTropa({ tipo: this.tropaDe(tipo), puesto, lugarEnFormacion: lugar, vida: this.vidaTropa(pabellon), en });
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
      frenaA: null,
      vida,
      vidaMaxima: vida,
      pasosParaAtacar: 0,
      x,
      y,
      xPrevio: x,
      yPrevio: y,
    };
    this.tropas.push(tropa);
    return tropa;
  }

  private asignarBloqueos(): void {
    for (const tropa of this.tropas) {
      const { radioBloqueo } = this.catalogo.tropas[tropa.tipo];
      if (radioBloqueo === null || tropa.frenaA !== null || !tropa.formado) continue;
      const lugar = this.lugarDe(tropa);
      const calle = this.reunion(tropa.puesto).tramo;
      const enemigo = this.masAdelantado(
        (e) => e.frenadoPor === null && e.tramo === calle && distancia(lugar, e) <= radioBloqueo,
      );
      if (!enemigo) continue;
      tropa.frenaA = enemigo.id;
      enemigo.frenadoPor = tropa.id;
    }
  }

  private actuarTropas(): void {
    for (const tropa of this.tropas) {
      const def = this.catalogo.tropas[tropa.tipo];
      const golpe = { dano: this.danoTropa(tropa), segundosEntreAtaques: def.segundosEntreAtaques };

      if (tropa.frenaA !== null) {
        const enemigo = this.enemigos.find((e) => e.id === tropa.frenaA);
        if (!enemigo) continue;
        if (distancia(tropa, enemigo) > def.alcance) acercar(tropa, enemigo, def.velocidad);
        else if (tropa.pasosParaAtacar === 0) this.golpear(tropa, enemigo, golpe);
        continue;
      }

      const llego = acercar(tropa, this.lugarDe(tropa), def.velocidad);
      if (llego) tropa.formado = true;
      if (def.radioBloqueo !== null || tropa.pasosParaAtacar > 0 || !tropa.formado) continue;
      const blanco = this.masAdelantado((e) => e.vida > 0 && distancia(tropa, e) <= def.alcance);
      if (!blanco) continue;
      this.golpear(tropa, blanco, golpe);
      this.eventos.push({
        tipo: 'disparo',
        desde: { x: tropa.x, y: tropa.y },
        hasta: { x: blanco.x, y: blanco.y },
      });
    }
  }

  private danoTropa({ tipo, puesto }: Tropa): number {
    const nivel = this.pabellones.find((p) => p.puesto === puesto)?.nivel ?? 1;
    return this.catalogo.tropas[tipo].dano * (1 + (nivel - 1) * this.catalogo.reglas.mejora.aumentoDano);
  }

  private atacarEnemigos(): void {
    for (const enemigo of this.enemigos) {
      if (enemigo.pasosParaAtacar > 0) continue;
      const def = this.defEnemigo(enemigo.unidad);
      const blanco =
        enemigo.frenadoPor !== null
          ? this.tropas.find((t) => t.id === enemigo.frenadoPor)
          : this.tropas
              .filter((t) => t.vida > 0 && t.formado && this.catalogo.tropas[t.tipo].radioBloqueo === null)
              .sort((a, b) => distancia(a, enemigo) - distancia(b, enemigo) || a.id - b.id)[0];
      if (blanco && distancia(blanco, enemigo) <= def.alcance) this.golpear(enemigo, blanco, def);
    }
  }

  private retirarBajas(): void {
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
      if (!this.enemigos.some((e) => e.id === tropa.frenaA)) tropa.frenaA = null;
    }
    for (const enemigo of this.enemigos) {
      if (!this.tropas.some((t) => t.id === enemigo.frenadoPor)) enemigo.frenadoPor = null;
    }
  }

  private revisarOleada(): void {
    if (this.filtrados > this.definicion.limiteFiltrados) this.estado = 'derrota';
    else if (this.salidas.length > 0 || this.enemigos.length > 0) return;
    else if (this.oleadasLanzadas < this.definicion.oleadas.length) {
      this.cerrarOleada();
      return;
    } else this.estado = 'victoria';
    this.eventos.push({ tipo: 'fin', estado: this.estado });
  }

  private cerrarOleada(): void {
    this.estado = 'entre-oleadas';
    const { ayudaVecinos: ayuda } = this.catalogo.reglas;
    this.sumarRecursos(ayuda);
    this.eventos.push({ tipo: 'oleada-superada', ayuda });
    for (const productor of this.productores) {
      const cantidad = this.cantidadPorOleada(productor);
      if (!productor.danado && cantidad > 0) this.entregar(productor, cantidad);
    }
  }

  private sumarRecursos(cuanto: Partial<Recursos>): void {
    for (const r of Object.keys(cuanto) as Recurso[]) this.recursos[r] += cuanto[r] ?? 0;
  }

  private pagar(costo: Partial<Recursos>): void {
    for (const r of Object.keys(costo) as Recurso[]) this.recursos[r] -= costo[r] ?? 0;
  }

  private golpear(atacante: Unidad, blanco: Unidad, golpe: { dano: number; segundosEntreAtaques: number }): void {
    const variacion = (this.azar() * 2 - 1) * this.catalogo.reglas.variacionDano;
    blanco.vida -= golpe.dano * (1 + variacion);
    atacante.pasosParaAtacar = enPasos(golpe.segundosEntreAtaques);
  }

  private masAdelantado(cumple: (e: Enemigo) => boolean): Enemigo | undefined {
    let mejor: Enemigo | undefined;
    for (const e of this.enemigos) {
      if (cumple(e) && (!mejor || e.distanciaRecorrida > mejor.distanciaRecorrida)) mejor = e;
    }
    return mejor;
  }

  private defEnemigo(unidad: string): DefEnemigo {
    const def = this.catalogo.enemigos[unidad];
    if (!def) throw new Error(`Falta ${unidad} en el catálogo de enemigos.`);
    return def;
  }

  private sortearDesvio(): Punto {
    const { desvioMaximo, margenesCalle } = this.catalogo.reglas;
    const angulo = this.azar() * Math.PI * 2;
    const radio = Math.sqrt(this.azar()) * desvioMaximo;
    return { x: Math.cos(angulo) * radio, y: Math.min(margenesCalle.abajo, Math.sin(angulo) * radio) };
  }

  private separarReuniones(): Ubicacion[] {
    const { separacionFormaciones: minima } = this.catalogo.reglas;
    const reuniones = this.definicion.reuniones.map((p) => this.recorrido.ubicarMasCercano(p));
    const porTramo = new Map<Tramo, number[]>();
    reuniones.forEach(({ tramo }, i) => porTramo.set(tramo, [...(porTramo.get(tramo) ?? []), i]));

    for (const [tramo, puestos] of porTramo) {
      puestos.sort((a, b) => reuniones[a]!.avance - reuniones[b]!.avance || a - b);
      puestos.slice(1).forEach((b, i) => {
        const a = puestos[i]!;
        const falta = minima - (reuniones[b]!.avance - reuniones[a]!.avance);
        if (falta <= 0) return;
        reuniones[a] = { tramo, avance: reuniones[a]!.avance - falta / 2 };
        reuniones[b] = { tramo, avance: reuniones[b]!.avance + falta / 2 };
      });
    }
    return reuniones;
  }

  private reunion(puesto: number): Ubicacion {
    const reunion = this.reuniones[puesto];
    if (!reunion) throw new Error(`No existe el puesto ${puesto}.`);
    return reunion;
  }

  frente(puesto: number): Punto {
    const { x, y } = this.reunion(puesto).tramo.direccion;
    return { x: -x, y: -y };
  }

  private lugarDe({ tipo, puesto, lugarEnFormacion }: Tropa): Punto {
    const { separacionInfantes, separacionCazadores } = this.catalogo.reglas;
    if (this.catalogo.tropas[tipo].radioBloqueo === null) {
      const vaEnHueco = lugarEnFormacion >= CAZADORES_POR_FILA;
      const corrimiento = vaEnHueco ? lugarEnFormacion - CAZADORES_POR_FILA : lugarEnFormacion - 0.5;
      return this.bordeDeCalle(puesto, corrimiento * separacionCazadores);
    }
    const { tramo, avance } = this.reunion(puesto);
    const enCuadro = lugarEnFormacion < INFANTES_EN_CUADRO;
    const columna = enCuadro ? lugarEnFormacion % 2 : 2;
    const fila = enCuadro ? Math.floor(lugarEnFormacion / 2) : lugarEnFormacion - INFANTES_EN_CUADRO;
    const centro = puntoEnTramo(tramo, avance + (columna - 0.5) * separacionInfantes.x);
    const aLoAncho = (fila - 0.5) * separacionInfantes.y;
    return { x: centro.x - tramo.direccion.y * aLoAncho, y: centro.y + tramo.direccion.x * aLoAncho };
  }

  private bordeDeCalle(puesto: number, corrimiento: number): Punto {
    const { tramo, avance } = this.reunion(puesto);
    const { lado, arriba, abajo } = this.catalogo.reglas.margenesCalle;
    const { x, y } = puntoEnTramo(tramo, avance + corrimiento);
    const { x: xPuesto, y: yPuesto } = this.definicion.puestos[puesto]!;
    if (tramo.direccion.x === 0) return { x: x + (xPuesto < x ? -lado : lado), y };
    return { x, y: y + (yPuesto < y ? -arriba : abajo) };
  }
}

function acercar(tropa: Tropa, destino: Punto, velocidad: number): boolean {
  const falta = distancia(tropa, destino);
  const avance = velocidad / PASOS_POR_SEGUNDO;
  const parte = falta <= avance ? 1 : avance / falta;
  tropa.x += (destino.x - tropa.x) * parte;
  tropa.y += (destino.y - tropa.y) * parte;
  return parte === 1;
}

function programar(tandas: Oleada, espera: number, desdePaso: number): Salida[] {
  let segundo = espera;
  return tandas.flatMap(({ unidad, cantidad, segundosEntreUnidades, evitaNodo }, t) =>
    Array.from({ length: cantidad }, (_, n) => {
      if (t > 0 || n > 0) segundo += segundosEntreUnidades;
      return { paso: desdePaso + enPasos(segundo), unidad, evitaNodo };
    }),
  );
}
