import type { MotivoRechazo } from '../../sim/mision';
import type { Recurso, Recursos, TipoProduccion, TipoTropa } from '../../sim/tipos';

const recursos: Record<Recurso, string> = {
  caudales: 'Caudales',
  madera: 'Madera',
  armas: 'Armas',
  vestuario: 'Vestuario',
};

const costo = (c: Partial<Recursos>) =>
  (Object.keys(c) as Recurso[]).map((r) => `${c[r]} ${recursos[r].toLowerCase()}`).join(', ');

export const textos = {
  titulo: 'Independencia',
  portada: {
    bajada: 'La guerra por el Río de la Plata',
    fechas: '1806 – 1825',
  },
  jugar: 'Jugar',
  opciones: {
    titulo: 'Opciones',
    aviso: 'El sonido todavía no está disponible.',
    musica: (si: boolean) => `Música: ${si ? 'Sí' : 'No'}`,
    efectos: (si: boolean) => `Efectos: ${si ? 'Sí' : 'No'}`,
    cerrar: 'Cerrar',
  },
  alInicio: 'Al inicio',
  pausa: 'Pausa',
  velocidad: (n: number) => `x${n}`,
  enPausa: 'En pausa. Podés construir igual.',
  seguir: 'Seguir',
  salir: 'Salir',
  cerrar: 'X',
  confirmar: 'Confirmar',
  tropas: { infanteria: 'Infantería', cazadores: 'Cazadores' } satisfies Record<TipoTropa, string>,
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
  // El mensaje tiene lugar para unas 40 letras
  ayudaInicial: (segundos: number) => `Tocá un lote. Llegan en ${segundos} s.`,
  elegirPabellon: 'Infantería frena. Cazadores tiran.',
  elegirEdificio: 'Elegí un edificio',
  construir: 'Construir',
  cadaCuanto: (cantidad: number, segundos: number) => `+${cantidad} cada ${segundos} s`,
  cuesta: (nombre: string, c: Partial<Recursos>) => `${nombre}: ${costo(c)}`,
  noAlcanza: (c: Partial<Recursos>) => `No alcanza: ${costo(c)}`,
  estadoTropa: (tropa: string, nivel: number, presentes: number, total: number) =>
    `${tropa}, nivel ${nivel}: ${presentes} de ${total}`,
  tropa: (presentes: number, total: number) => `Tropa ${presentes}/${total}`,
  mejorar: 'Mejorar',
  mejora: (nivel: number, c: Partial<Recursos>) => `Nivel ${nivel}: ${costo(c)}`,
  nivelMaximo: 'Nivel máximo',
  vender: 'Vender',
  devuelve: (c: Partial<Recursos>) => `Vuelven ${costo(c)}`,
  sinReemplazos: 'Sin armas o vestuario no hay reemplazos',
  rinde: (nombre: string, cantidad: number, segundos: number) => `${nombre}: +${cantidad} cada ${segundos} s`,
  danado: 'Dañado hasta la próxima oleada',
  nivel: (n: number) => `Nivel ${n}`,
  suma: (cantidad: number) => `+${cantidad}`,
  rechazos: {
    'mision-terminada': 'La misión ya terminó.',
    'puesto-inexistente': 'Ese puesto no existe.',
    'puesto-ocupado': 'Ese puesto ya está ocupado.',
    'puesto-vacio': 'Ese puesto está vacío.',
    'nivel-maximo': 'Ya está en el nivel máximo.',
    'lote-inexistente': 'Ese lote no existe.',
    'lote-ocupado': 'Ese lote ya está ocupado.',
    'lote-vacio': 'Ese lote está vacío.',
    'faltan-recursos': 'No te alcanzan los recursos.',
  } satisfies Record<MotivoRechazo, string>,
  mision: {
    filtrados: (n: number, limite: number) => `${n} / ${limite}`,
    oleada: (n: number, total: number) => `${n} / ${total}`,
    reiniciar: 'Reiniciar',
    detalleVictoria: (n: number, limite: number) => `Pasaron ${n}. El límite era ${limite}.`,
    detalleDerrota: (n: number, limite: number) => `Pasaron ${n}. Solo podían pasar ${limite}.`,
    leyenda: 'Línea: camino. Círculo: puesto. Barra: muro. Triángulo: azotea. Cuadrado: reunión.',
  },
  muestra: {
    marcha: 'Muestra: la marcha de cada unidad',
    pabellones: 'Muestra: niveles 1, 2 y 3',
    vistas: { sur: 'Sur', este: 'Este', norte: 'Norte', oeste: 'Oeste' },
    tamanoBatalla: 'Abajo, a tamaño de batalla',
  },
  victoria: 'Victoria',
  derrota: 'Derrota',
};
