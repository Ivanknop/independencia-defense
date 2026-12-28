import { crearAzar, type Azar } from './azar';
import { puntoEnTramo, Recorrido, type DefRecorrido, type Tramo, type Ubicacion } from './recorrido';
import {
  distancia,
  type Catalogo,
  type DefEnemigo,
  type Punto,
  type Recurso,
  type Recursos,
  type TipoProduccion,
  type TipoTropa,
} from './tipos';

export const PASOS_POR_SEGUNDO = 20;

const enPasos = (segundos: number) => Math.round(segundos * PASOS_POR_SEGUNDO);

export interface DefMision extends DefRecorrido {
  readonly ingreso: string;
  readonly llegada: string;
  /** Se pierde cuando pasan más de esta cantidad. */
  readonly limiteFiltrados: number;
  readonly puestos: readonly Punto[];
  /** Dónde forma la tropa de cada puesto, en el mismo orden. */
  readonly reuniones: readonly Punto[];
  /** Lotes para edificios de producción. */
  readonly retaguardia: readonly Punto[];
  readonly oleadas: readonly {
    readonly unidad: string;
    readonly cantidad: number;
    readonly segundosEntreUnidades: number;
  }[];
}

export interface Ajustes {
  /** Segundos hasta el primer enemigo. */
  readonly esperaInicial: number;
  /** Segundos entre el último enemigo de una oleada y el primero de la siguiente. */
  readonly esperaEntreOleadas: number;
  readonly recursos: Recursos;
}

interface Unidad {
  readonly id: number;
  vida: number;
  vidaMaxima: number;
  x: number;
  y: number;
  /** Posición en el paso anterior, para que el dibujo interpole. */
  xPrevio: number;
  yPrevio: number;
  /** Pasos que faltan para volver a atacar. */
  recarga: number;
}

export interface Tropa extends Unidad {
  readonly tipo: TipoTropa;
  /** Posición del puesto en la definición de la misión. */
  readonly puesto: number;
  /** Lugar que ocupa en la formación. */
  readonly lugar: number;
  /** Ya llegó a su lugar en la calle. Hasta entonces no pelea ni la atacan. */
  formado: boolean;
  /** Enemigo al que está frenando. */
  frenaA: number | null;
}

export interface Enemigo extends Unidad {
  readonly unidad: string;
  readonly desplazamiento: Punto;
  tramo: Tramo;
  /** Distancia recorrida dentro del tramo. */
  avance: number;
  /** Distancia recorrida desde el ingreso. */
  recorrido: number;
  frenadoPor: number | null;
}

interface Edificio {
  /** Desde 1. */
  nivel: number;
  /** Lo pagado por construirlo y mejorarlo. */
  gastado: Partial<Recursos>;
}

export interface Pabellon extends Edificio {
  readonly puesto: number;
  readonly tipo: TipoTropa;
  /** Pasos que faltan para que salga el soldado, o null si no entrena a nadie. */
  entrenando: number | null;
  sinRecursos: boolean;
}

export interface Productor extends Edificio {
  readonly lote: number;
  readonly tipo: TipoProduccion;
  /** Pasos que faltan para la próxima entrega. */
  espera: number;
  /** No produce hasta que empiece la oleada siguiente. */
  danado: boolean;
}

export type EstadoMision = 'en-curso' | 'victoria' | 'derrota';

export type Orden =
  | { tipo: 'construir'; puesto: number; pabellon: TipoTropa }
  | { tipo: 'mejorar'; puesto: number }
  | { tipo: 'vender'; puesto: number }
  | { tipo: 'producir'; lote: number; edificio: TipoProduccion }
  | { tipo: 'mejorar-lote'; lote: number }
  | { tipo: 'vender-lote'; lote: number };

export type MotivoRechazo =
  | 'mision-terminada'
  | 'puesto-inexistente'
  | 'puesto-ocupado'
  | 'puesto-vacio'
  | 'nivel-maximo'
  | 'lote-inexistente'
  | 'lote-ocupado'
  | 'lote-vacio'
  | 'faltan-recursos';

export type Respuesta = { ok: true } | { ok: false; motivo: MotivoRechazo };

export type EventoMision =
  | { tipo: 'disparo'; desde: Punto; hasta: Punto }
  | { tipo: 'baja'; id: number; bando: 'propio' | 'enemigo' }
  | { tipo: 'filtrado'; id: number }
  | { tipo: 'produccion'; lote: number; recurso: Recurso; cantidad: number }
  | { tipo: 'fin'; estado: EstadoMision };

export function alcanza(recursos: Recursos, costo: Partial<Recursos>): boolean {
  return (Object.keys(costo) as Recurso[]).every((r) => recursos[r] >= (costo[r] ?? 0));
}

/** Una parte o varias veces un costo, redondeado hacia abajo. */
function porParte(costo: Partial<Recursos>, veces: number): Partial<Recursos> {
  return Object.fromEntries(Object.entries(costo).map(([r, n]) => [r, Math.floor(n * veces)]));
}

function sumar(a: Partial<Recursos>, b: Partial<Recursos>): Partial<Recursos> {
  const total = { ...a };
  for (const r of Object.keys(b) as Recurso[]) total[r] = (total[r] ?? 0) + (b[r] ?? 0);
  return total;
}

export class Mision {
  paso = 0;
  estado: EstadoMision = 'en-curso';
  filtrados = 0;
  oleada = 0;
  bajasPropias = 0;
  bajasEnemigas = 0;
  readonly recursos: Recursos;
  readonly tropas: Tropa[] = [];
  readonly enemigos: Enemigo[] = [];
  readonly pabellones: Pabellon[] = [];
  readonly productores: Productor[] = [];

  private readonly recorrido: Recorrido;
  /** Lugar de la calle que defiende cada puesto. */
  private readonly reuniones: Ubicacion[];
  private readonly azar: Azar;
  private readonly salidas: { paso: number; unidad: string; oleada: number }[];
  private proximoId = 1;
  private eventos: EventoMision[] = [];

  constructor(
    readonly definicion: DefMision,
    private readonly catalogo: Catalogo,
    ajustes: Ajustes,
    semilla: number,
  ) {
    this.recursos = { ...ajustes.recursos };
    this.recorrido = new Recorrido(definicion);
    this.reuniones = this.repartirReuniones();
    this.azar = crearAzar(semilla);
    this.salidas = programar(definicion, ajustes);
  }

  /** Segundos que faltan para que salga el primer enemigo. */
  get segundosParaEmpezar(): number {
    return this.oleada > 0 ? 0 : ((this.salidas[0]?.paso ?? 0) - this.paso) / PASOS_POR_SEGUNDO;
  }

  ordenar(orden: Orden): Respuesta {
    if (this.estado !== 'en-curso') return { ok: false, motivo: 'mision-terminada' };
    if (orden.tipo === 'construir') return this.construir(orden);
    if (orden.tipo === 'producir') return this.producir(orden);
    if (orden.tipo === 'mejorar-lote' || orden.tipo === 'vender-lote') {
      const productor = this.productores.find((p) => p.lote === orden.lote);
      if (!productor) return { ok: false, motivo: 'lote-vacio' };
      if (orden.tipo === 'mejorar-lote') return this.subirNivel(productor);
      this.reintegrar(productor);
      this.productores.splice(this.productores.indexOf(productor), 1);
      return { ok: true };
    }
    const pabellon = this.pabellones.find((p) => p.puesto === orden.puesto);
    if (!pabellon) return { ok: false, motivo: 'puesto-vacio' };
    return orden.tipo === 'mejorar' ? this.mejorar(pabellon) : this.vender(pabellon);
  }

  /** Costo de pasar al nivel siguiente, o null si ya está en el último. */
  costoMejora(edificio: Pabellon | Productor): Partial<Recursos> | null {
    const { costo } =
      'puesto' in edificio ? this.catalogo.pabellones[edificio.tipo] : this.catalogo.produccion[edificio.tipo];
    const veces = this.catalogo.reglas.mejora.costos[edificio.nivel - 1];
    return veces === undefined ? null : porParte(costo, veces);
  }

  /** Lo que vuelve si se vende ahora. */
  devolucion({ gastado }: Edificio): Partial<Recursos> {
    return porParte(gastado, this.catalogo.reglas.devolucion);
  }

  /** Lo que da cada entrega en su nivel. */
  rinde({ tipo, nivel }: Productor): number {
    return this.catalogo.produccion[tipo].cantidad[nivel - 1] ?? 0;
  }

  dotacion({ tipo, nivel }: Pabellon): number {
    return this.catalogo.pabellones[tipo].dotacion + (nivel - 1) * this.catalogo.reglas.mejora.dotacion;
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

  private reintegrar(edificio: Edificio): void {
    const vuelve = this.devolucion(edificio);
    for (const r of Object.keys(vuelve) as Recurso[]) this.recursos[r] += vuelve[r] ?? 0;
  }

  /** La mejora alcanza también a la tropa que ya salió. */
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

  /** La tropa se retira sin contar como baja. Sus armas y su vestuario no se recuperan. */
  private vender(pabellon: Pabellon): Respuesta {
    this.reintegrar(pabellon);
    this.pabellones.splice(this.pabellones.indexOf(pabellon), 1);
    for (const tropa of this.tropas.filter((t) => t.puesto === pabellon.puesto)) {
      this.tropas.splice(this.tropas.indexOf(tropa), 1);
    }
    this.soltarBloqueos();
    return { ok: true };
  }

  private vidaTropa({ tipo, nivel }: Pabellon): number {
    return this.catalogo.tropas[tipo].vida * (1 + (nivel - 1) * this.catalogo.reglas.mejora.vida);
  }

  private producir({ lote, edificio }: Extract<Orden, { tipo: 'producir' }>): Respuesta {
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
      espera: enPasos(this.catalogo.reglas.segundosEntreEntregas),
      danado: false,
    });
    return { ok: true };
  }

  private construir(orden: Extract<Orden, { tipo: 'construir' }>): Respuesta {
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
      entrenando: null,
      sinRecursos: false,
    });
    return { ok: true };
  }

  /** Avanza un paso fijo y devuelve lo que ocurrió. */
  avanzar(): EventoMision[] {
    if (this.estado !== 'en-curso') return [];
    this.eventos = [];
    this.paso++;

    for (const u of [...this.tropas, ...this.enemigos]) {
      u.xPrevio = u.x;
      u.yPrevio = u.y;
      u.recarga = Math.max(0, u.recarga - 1);
    }

    this.moverEnemigos();
    this.sacarEnemigos();
    this.entregar();
    this.entrenar();
    this.asignarBloqueos();
    this.actuarTropas();
    this.atacarEnemigos();
    this.retirarBajas();
    this.revisarFinal();
    return this.eventos;
  }

  private sacarEnemigos(): void {
    while (this.salidas[0] && this.salidas[0].paso <= this.paso) {
      const { unidad, oleada } = this.salidas.shift()!;
      if (oleada !== this.oleada) for (const p of this.productores) p.danado = false;
      this.oleada = oleada;
      const tramo = this.recorrido.elegir(this.definicion.ingreso, this.azar);
      if (!tramo) throw new Error(`Desde ${this.definicion.ingreso} no sale ningún tramo.`);
      const desplazamiento = this.desplazar();
      const x = tramo.inicio.x + desplazamiento.x;
      const y = tramo.inicio.y + desplazamiento.y;
      const { vida } = this.defEnemigo(unidad);
      this.enemigos.push({
        id: this.proximoId++,
        unidad,
        desplazamiento,
        tramo,
        avance: 0,
        recorrido: 0,
        frenadoPor: null,
        vida,
        vidaMaxima: vida,
        recarga: 0,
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
      e.avance += pasos;
      e.recorrido += pasos;

      while (e.avance >= e.tramo.largo && e.tramo.hasta !== this.definicion.llegada) {
        const siguiente = this.recorrido.elegir(e.tramo.hasta, this.azar);
        if (!siguiente) throw new Error(`Desde ${e.tramo.hasta} no sale ningún tramo.`);
        e.avance -= e.tramo.largo;
        e.tramo = siguiente;
      }
      const en = puntoEnTramo(e.tramo, e.avance);
      e.x = en.x + e.desplazamiento.x;
      e.y = en.y + e.desplazamiento.y;

      if (e.avance >= e.tramo.largo) {
        this.enemigos.splice(this.enemigos.indexOf(e), 1);
        this.filtrados++;
        this.eventos.push({ tipo: 'filtrado', id: e.id });
        this.danarRetaguardia();
      }
    }
  }

  /** Cada edificio sano entrega cada tantos segundos. El dañado conserva lo que llevaba esperado. */
  private entregar(): void {
    for (const productor of this.productores) {
      if (productor.danado) continue;
      productor.espera--;
      if (productor.espera > 0) continue;
      productor.espera = enPasos(this.catalogo.reglas.segundosEntreEntregas);
      const { recurso } = this.catalogo.produccion[productor.tipo];
      const cantidad = this.rinde(productor);
      this.recursos[recurso] += cantidad;
      this.eventos.push({
        tipo: 'produccion',
        lote: productor.lote,
        recurso,
        cantidad,
      });
    }
  }

  /** Un enemigo que pasa daña un edificio de producción sano, al azar. */
  private danarRetaguardia(): void {
    const sanos = this.productores.filter((p) => !p.danado);
    if (sanos.length === 0) return;
    sanos[Math.floor(this.azar() * sanos.length)]!.danado = true;
  }

  private entrenar(): void {
    for (const pabellon of this.pabellones) {
      const def = this.catalogo.pabellones[pabellon.tipo];

      if (pabellon.entrenando === null) {
        const presentes = this.tropas.filter((t) => t.puesto === pabellon.puesto).length;
        const falta = presentes < this.dotacion(pabellon);
        pabellon.sinRecursos = falta && !alcanza(this.recursos, def.costoSoldado);
        if (!falta || pabellon.sinRecursos) continue;
        this.pagar(def.costoSoldado);
        pabellon.entrenando = enPasos(def.entrenamiento);
      }

      pabellon.entrenando--;
      if (pabellon.entrenando <= 0) {
        pabellon.entrenando = null;
        this.sumarTropa(pabellon);
      }
    }
  }

  private sumarTropa(pabellon: Pabellon): void {
    const { puesto, tipo } = pabellon;
    const ocupados = this.tropas.filter((t) => t.puesto === puesto).map((t) => t.lugar);
    let lugar = 0;
    while (ocupados.includes(lugar)) lugar++;

    const { x: xPuesto, y: yPuesto } = this.definicion.puestos[puesto]!;
    const { puerta } = this.catalogo.reglas;
    const x = xPuesto + puerta.x;
    const y = yPuesto + puerta.y;
    const vida = this.vidaTropa(pabellon);
    this.tropas.push({
      id: this.proximoId++,
      tipo,
      puesto,
      lugar,
      formado: false,
      frenaA: null,
      vida,
      vidaMaxima: vida,
      recarga: 0,
      x,
      y,
      xPrevio: x,
      yPrevio: y,
    });
  }

  /**
   * Cada infante libre frena al enemigo libre más adelantado que tenga cerca de su lugar.
   * Solo dentro de su misma calle: así nunca corta camino por una esquina.
   */
  private asignarBloqueos(): void {
    for (const tropa of this.tropas) {
      const { bloqueo } = this.catalogo.tropas[tropa.tipo];
      if (bloqueo === null || tropa.frenaA !== null || !tropa.formado) continue;
      const lugar = this.lugarDe(tropa);
      const calle = this.reunion(tropa.puesto).tramo;
      const enemigo = this.masAdelantado(
        (e) => e.frenadoPor === null && e.tramo === calle && distancia(lugar, e) <= bloqueo,
      );
      if (!enemigo) continue;
      tropa.frenaA = enemigo.id;
      enemigo.frenadoPor = tropa.id;
    }
  }

  private actuarTropas(): void {
    for (const tropa of this.tropas) {
      const def = this.catalogo.tropas[tropa.tipo];
      const golpe = { dano: this.danoTropa(tropa), recarga: def.recarga };

      if (tropa.frenaA !== null) {
        const enemigo = this.enemigos.find((e) => e.id === tropa.frenaA);
        if (!enemigo) continue;
        if (distancia(tropa, enemigo) > def.alcance) acercar(tropa, enemigo, def.velocidad);
        else if (tropa.recarga === 0) this.golpear(tropa, enemigo, golpe);
        continue;
      }

      if (acercar(tropa, this.lugarDe(tropa), def.velocidad)) tropa.formado = true;
      if (def.bloqueo !== null || tropa.recarga > 0 || !tropa.formado) continue;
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
    return this.catalogo.tropas[tipo].dano * (1 + (nivel - 1) * this.catalogo.reglas.mejora.dano);
  }

  /** El enemigo frenado pelea con quien lo frena; el libre golpea al que no bloquea si le pasa al lado. */
  private atacarEnemigos(): void {
    for (const enemigo of this.enemigos) {
      if (enemigo.recarga > 0) continue;
      const def = this.defEnemigo(enemigo.unidad);
      const blanco =
        enemigo.frenadoPor !== null
          ? this.tropas.find((t) => t.id === enemigo.frenadoPor)
          : this.tropas
              .filter((t) => t.vida > 0 && t.formado && this.catalogo.tropas[t.tipo].bloqueo === null)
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

  /** Libera a quien frenaba, o era frenado por, alguien que ya no está. */
  private soltarBloqueos(): void {
    for (const tropa of this.tropas) {
      if (!this.enemigos.some((e) => e.id === tropa.frenaA)) tropa.frenaA = null;
    }
    for (const enemigo of this.enemigos) {
      if (!this.tropas.some((t) => t.id === enemigo.frenadoPor)) enemigo.frenadoPor = null;
    }
  }

  private revisarFinal(): void {
    if (this.filtrados > this.definicion.limiteFiltrados) this.estado = 'derrota';
    else if (this.salidas.length === 0 && this.enemigos.length === 0) this.estado = 'victoria';
    else return;
    this.eventos.push({ tipo: 'fin', estado: this.estado });
  }

  private pagar(costo: Partial<Recursos>): void {
    for (const r of Object.keys(costo) as Recurso[]) this.recursos[r] -= costo[r] ?? 0;
  }

  private golpear(atacante: Unidad, blanco: Unidad, def: { dano: number; recarga: number }): void {
    const variacion = (this.azar() * 2 - 1) * this.catalogo.reglas.variacionDano;
    blanco.vida -= def.dano * (1 + variacion);
    atacante.recarga = enPasos(def.recarga);
  }

  private masAdelantado(cumple: (e: Enemigo) => boolean): Enemigo | undefined {
    let mejor: Enemigo | undefined;
    for (const e of this.enemigos) {
      if (cumple(e) && (!mejor || e.recorrido > mejor.recorrido)) mejor = e;
    }
    return mejor;
  }

  private defEnemigo(unidad: string): DefEnemigo {
    const def = this.catalogo.enemigos[unidad];
    if (!def) throw new Error(`Falta ${unidad} en el catálogo de enemigos.`);
    return def;
  }

  /** Reparte a los enemigos en un círculo alrededor del camino. */
  private desplazar(): Punto {
    const { desplazamiento, bordes } = this.catalogo.reglas;
    const angulo = this.azar() * Math.PI * 2;
    const radio = Math.sqrt(this.azar()) * desplazamiento;
    return { x: Math.cos(angulo) * radio, y: Math.min(bordes.abajo, Math.sin(angulo) * radio) };
  }

  /** Los puestos que comparten punto de reunión se corren uno para cada lado. */
  private repartirReuniones(): Ubicacion[] {
    const { separacionFormaciones: minima } = this.catalogo.reglas;
    const reuniones = this.definicion.reuniones.map((p) => this.recorrido.ubicar(p));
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

  /** Dirección por la que llega el enemigo a la calle que defiende un puesto. */
  frente(puesto: number): Punto {
    const { x, y } = this.reunion(puesto).tramo.sentido;
    return { x: -x, y: -y };
  }

  /** La infantería forma en medio de la calle; los cazadores, contra el borde. */
  private lugarDe({ tipo, puesto, lugar }: Tropa): Punto {
    const { formacionInfanteria, formacionCazadores } = this.catalogo.reglas;
    if (this.catalogo.tropas[tipo].bloqueo === null) {
      // Medio lugar corridos: si comparten el punto con infantería, no quedan encima.
      // Los que suman las mejoras ocupan los huecos de la fila
      const corrimiento = lugar < 3 ? lugar - 0.5 : lugar - 3;
      return this.bordeDeCalle(puesto, corrimiento * formacionCazadores);
    }
    const { tramo, avance } = this.reunion(puesto);
    // Dos por dos; los que suman las mejoras abren una tercera columna
    const columna = lugar < 4 ? lugar % 2 : 2;
    const fila = lugar < 4 ? Math.floor(lugar / 2) : lugar - 4;
    const centro = puntoEnTramo(tramo, avance + (columna - 0.5) * formacionInfanteria.x);
    const aLoAncho = (fila - 0.5) * formacionInfanteria.y;
    return { x: centro.x - tramo.sentido.y * aLoAncho, y: centro.y + tramo.sentido.x * aLoAncho };
  }

  /** Lugar contra el muro, del lado del puesto, corrido a lo largo de la calle. */
  private bordeDeCalle(puesto: number, corrimiento: number): Punto {
    const { tramo, avance } = this.reunion(puesto);
    const { lado, arriba, abajo } = this.catalogo.reglas.bordes;
    const { x, y } = puntoEnTramo(tramo, avance + corrimiento);
    const { x: xPuesto, y: yPuesto } = this.definicion.puestos[puesto]!;
    if (tramo.sentido.x === 0) return { x: x + (xPuesto < x ? -lado : lado), y };
    return { x, y: y + (yPuesto < y ? -arriba : abajo) };
  }
}

/** Mueve la tropa hacia el destino. Devuelve true si llegó. */
function acercar(tropa: Tropa, destino: Punto, velocidad: number): boolean {
  const falta = distancia(tropa, destino);
  const avance = velocidad / PASOS_POR_SEGUNDO;
  const parte = falta <= avance ? 1 : avance / falta;
  tropa.x += (destino.x - tropa.x) * parte;
  tropa.y += (destino.y - tropa.y) * parte;
  return parte === 1;
}

function programar({ oleadas }: DefMision, ajustes: Ajustes) {
  const salidas: { paso: number; unidad: string; oleada: number }[] = [];
  let segundo = ajustes.esperaInicial;
  oleadas.forEach(({ unidad, cantidad, segundosEntreUnidades }, i) => {
    if (i > 0) segundo += ajustes.esperaEntreOleadas;
    for (let n = 0; n < cantidad; n++) {
      if (n > 0) segundo += segundosEntreUnidades;
      salidas.push({ paso: enPasos(segundo), unidad, oleada: i + 1 });
    }
  });
  return salidas;
}
