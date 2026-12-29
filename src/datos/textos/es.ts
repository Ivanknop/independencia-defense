import type { MotivoRechazo } from '../../sim/mision';
import type { Objetivo } from '../../sim/objetivo';
import type { Recurso, Recursos, TipoProduccion, TipoTropa } from '../../sim/tipos';

const recursos: Record<Recurso, string> = {
  caudales: 'Caudales',
  madera: 'Madera',
  armas: 'Armas',
  vestuario: 'Vestuario',
};

const costo = (c: Partial<Recursos>) =>
  (Object.keys(c) as Recurso[]).map((r) => `${c[r]} ${recursos[r].toLowerCase()}`).join(', ');

const cantidades = (c: Partial<Recursos>) =>
  (Object.keys(c) as Recurso[]).map((r) => `${c[r]} de ${recursos[r].toLowerCase()}`).join(', ');

export const textos = {
  titulo: 'Independencia',
  portada: {
    bajada: 'La guerra por el Río de la Plata',
    fechas: '1806 – 1825',
  },
  jugar: 'Jugar',
  episodios: {
    titulo: 'Campaña',
    nombres: {
      quilmes: 'Desembarco en Quilmes',
      galvez: 'Puente de Gálvez',
      incursion: 'La Defensa de Buenos Aires',
    } as Record<string, string>,
    fechas: {
      quilmes: '25 y 26 de junio de 1806',
      galvez: '26 y 27 de junio de 1806',
      incursion: '5 de julio de 1807',
    } as Record<string, string>,
    fila: (numero: number, nombre: string) => `${numero}. ${nombre}`,
    ganado: 'Ganado',
    disponible: 'Disponible',
    bloqueado: 'Bloqueado',
    bloqueadoPor: (anterior: string) => `Para jugarlo, ganá ${anterior}.`,
    volver: 'Volver',
  },
  campana: {
    titulo: 'Primera parte',
    fechas: '1806 y 1807',
    fin: 'Fin de la primera parte',
  },
  opciones: {
    titulo: 'Opciones',
    aviso: 'El sonido todavía no está disponible.',
    musica: (si: boolean) => `Música: ${si ? 'Sí' : 'No'}`,
    efectos: (si: boolean) => `Efectos: ${si ? 'Sí' : 'No'}`,
    lluvia: (si: boolean) => `Lluvia: ${si ? 'Sí' : 'No'}`,
    repetirTutorial: 'Ver tutorial',
    tutorialListo: 'Se repetirá',
    cerrar: 'Cerrar',
  },
  pausa: 'Pausa',
  velocidad: (n: number) => `x${n}`,
  prestada: {
    colocar: (n: number) => `Tocá un puesto. ${n === 1 ? 'Queda 1 grupo' : `Quedan ${n}`}.`,
    mover: 'Tocá otro puesto para moverlo.',
    listo: 'Cuando estés listo, empezá.',
    empezar: 'Empezar',
    enPausa: 'En pausa.',
    choque: 'Mientras pelean, ese no avanza.',
    paso: (limite: number) => `Pasó uno. Con más de ${limite}, perdés.`,
  },
  enPausa: 'En pausa. Podés construir igual.',
  seguir: 'Seguir',
  salir: 'Salir',
  alMapa: 'Al mapa',
  alInicio: 'Al inicio',
  dejarBatalla: {
    titulo: '¿Salir al mapa?',
    detalle: 'Vas a perder lo que hiciste en esta batalla.',
    quedarse: 'Quedarme',
  },
  cerrar: 'X',
  confirmar: 'Confirmar',
  tropas: { miliciano: 'Milicianos', patricio: 'Patricios' } satisfies Record<TipoTropa, string>,
  artilleria: 'Artillería',
  proximamente: 'Próximamente',
  artilleriaPronto: 'Artillería: próximamente',
  produccion: {
    estancia: 'Estancia',
    aserradero: 'Aserradero',
    armeria: 'Armería',
    tienda: 'Tienda',
  } satisfies Record<TipoProduccion, string>,
  datos: { filtrados: 'Enemigos que pasaron', ...recursos, oleada: 'Oleada' },
  entreOleadas: {
    primera: 'Construí y tocá Seguir.',
    superada: 'Tropa repuesta. Tocá Seguir.',
    ayuda: (c: Partial<Recursos>) => `Vecinos: +${cantidades(c)}.`,
    llegan: (segundos: number) => `Llegan en ${segundos} s.`,
  },
  elegirTropa: 'Cada soldado frena a un enemigo.',
  elegirEdificio: 'Elegí un edificio',
  construir: 'Construir',
  cadaCuanto: (cantidad: number, segundos: number) => `+${cantidad} cada ${segundos} s`,
  cuesta: (nombre: string, c: Partial<Recursos>) => `${nombre}: ${costo(c)}`,
  noAlcanza: (c: Partial<Recursos>) => `No alcanza: ${costo(c)}`,
  estadoTropa: (tropa: string, nivel: number, presentes: number, total: number) =>
    `${tropa}, nivel ${nivel}: ${presentes} de ${total}`,
  mejorar: 'Mejorar',
  mejora: (nivel: number, c: Partial<Recursos>) => `Nivel ${nivel}: ${costo(c)}`,
  nivelMaximo: 'Nivel máximo',
  convertir: 'Convertir',
  convierte: (tropa: string, c: Partial<Recursos>) => `${tropa}: ${costo(c)}`,
  moverTropa: 'Mover tropa',
  tocarCalle: 'Tocá dónde poner la tropa.',
  listo: 'Listo',
  vender: 'Vender',
  devuelve: (c: Partial<Recursos>) => `Vuelven ${costo(c)}`,
  sinReemplazos: 'Sin armas no hay reemplazos.',
  porOleada: (cantidad: number) => `+${cantidad} por oleada`,
  rinde: (cantidad: number, segundos: number, porOleada: number) =>
    `+${cantidad} cada ${segundos} s y +${porOleada} por oleada`,
  danado: 'Dañado: no produce hasta repararlo.',
  reparar: 'Reparar',
  repara: (c: Partial<Recursos>) => `Repararlo cuesta ${cantidades(c)}.`,
  nivel: (n: number) => `Nivel ${n}`,
  suma: (cantidad: number) => `+${cantidad}`,
  rechazos: {
    'mision-terminada': 'La misión ya terminó.',
    'ya-empezo': 'El combate ya empezó.',
    'no-disponible': 'Eso no está disponible en este nivel.',
    'sin-grupos': 'Ya colocaste todos los grupos.',
    'faltan-grupos': 'Te faltan grupos por colocar.',
    'puesto-inexistente': 'Ese puesto no existe.',
    'puesto-ocupado': 'Ese puesto ya está ocupado.',
    'puesto-vacio': 'Ese puesto está vacío.',
    'nivel-maximo': 'Ya está en el nivel máximo.',
    'fuera-de-alcance': 'Queda fuera de su alcance.',
    'lote-inexistente': 'Ese lote no existe.',
    'lote-ocupado': 'Ese lote ya está ocupado.',
    'lote-vacio': 'Ese lote está vacío.',
    'lote-sano': 'Ese edificio no está dañado.',
    'faltan-recursos': 'No te alcanzan los recursos.',
  } satisfies Record<MotivoRechazo, string>,
  mision: {
    filtrados: (n: number, limite: number) => `${n} / ${limite}`,
    oleada: (n: number, total: number) => `${n} / ${total}`,
    oleadaConNombre: (n: number, total: number) => `Oleada ${n} / ${total}`,
    reiniciar: 'Reiniciar',
    leyenda: 'Línea: camino. Círculo: puesto. Barra: muro. Triángulo: azotea. Cuadrado: reunión.',
  },
  objetivos: {
    'no-dejar-pasar': {
      victoria: (n: number, limite: number) => `Pasaron ${n}. El límite era ${limite}.`,
      derrota: (n: number, limite: number) => `Pasaron ${n}. Solo podían pasar ${limite}.`,
    },
  } satisfies Record<Objetivo['tipo'], unknown>,
  muestra: {
    marcha: 'Muestra: la marcha de cada unidad',
    pabellones: 'Muestra: niveles 1, 2 y 3',
    vistas: { sur: 'Sur', este: 'Este', norte: 'Norte', oeste: 'Oeste' },
    tamanoBatalla: 'Abajo, a tamaño de batalla',
  },
  tutorial: {
    numero: (orden: number, total: number) => `${orden} de ${total}`,
    saltear: 'Saltear tutorial',
  },
  interludios: { saltear: 'Saltear' },
  victoria: 'Victoria',
  derrota: 'Derrota',
};
