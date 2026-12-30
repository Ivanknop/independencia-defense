import type { Catalogo, DefEnemigo, DefTropa } from '../sim/tipos';

const miliciano: DefTropa = {
  arma: 'lanza',
  vida: 180,
  dano: 14,
  segundosEntreAtaques: 1,
  velocidad: 70,
  radioBloqueo: 80,
};
const patricio: DefTropa = { ...miliciano, arma: 'fusil_patricio', vida: 360, dano: 28, radioBloqueo: 30 };
const jinete: DefTropa = {
  arma: 'lanza',
  montada: true,
  vida: 240,
  dano: 90,
  segundosEntreAtaques: 1,
  velocidad: 130,
  radioBloqueo: 0,
};
const infanteriaDeLinea: DefEnemigo = {
  arma: 'fusil',
  vida: 120,
  dano: 13,
  segundosEntreAtaques: 1.2,
  velocidad: 42,
};
const milicianoParaguayo: DefEnemigo = { ...infanteriaDeLinea, arma: 'lanza', vida: 65, dano: 12, velocidad: 52 };

export const catalogo: Catalogo = {
  armas: {
    lanza: { alcance: 34, disparo: null },
    fusil: {
      alcance: 30,
      disparo: { alcance: 120, segundosApuntar: 0.4, segundosRecarga: 2.5, vecesDano: 0.5 },
    },
    fusil_patricio: {
      alcance: 30,
      disparo: { alcance: 220, segundosApuntar: 0.4, segundosRecarga: 1.5, vecesDano: 0.75 },
    },
  },
  tropas: {
    miliciano,
    patricio,
    jinete,
  },
  enemigos: {
    linea_realista: infanteriaDeLinea,
    linea_britanica: infanteriaDeLinea,
    miliciano_paraguayo: milicianoParaguayo,
  },
  pabellones: {
    milicianos: {
      tropa: 'miliciano',
      conversion: { a: 'patricios', costo: { madera: 40, armas: 20 } },
      costo: { madera: 60 },
      costoSoldado: { armas: 5 },
      dotacion: 4,
      segundosEntrenamiento: 1.5,
    },
    patricios: {
      tropa: 'patricio',
      costo: { madera: 60 },
      costoSoldado: { armas: 8 },
      dotacion: 4,
      segundosEntrenamiento: 1.5,
    },
    jinetes: {
      tropa: 'jinete',
      costo: { madera: 60, caudales: 60 },
      costoSoldado: { caudales: 20, armas: 5 },
      dotacion: 3,
      segundosEntrenamiento: 3,
      radioAnclaPorNivel: [280, 280, 280],
    },
  },
  produccion: {
    estancia: {
      costo: { caudales: 30, madera: 40 },
      recurso: 'caudales',
      cantidadPorNivel: [4, 7, 11],
      cantidadPorOleada: [15, 24, 36],
    },
    aserradero: {
      costo: { madera: 30 },
      recurso: 'madera',
      cantidadPorNivel: [5, 8, 12],
      cantidadPorOleada: [30, 48, 72],
    },
    armeria: {
      costo: { madera: 40 },
      recurso: 'armas',
      cantidadPorNivel: [3, 5, 7],
      cantidadPorOleada: [30, 50, 70],
    },
    tienda: { costo: { caudales: 50, madera: 20 }, recurso: 'vestuario', cantidadPorNivel: [3, 5, 7] },
  },
  artilleria: {
    costo: { madera: 40, armas: 80 },
    alcanceMinimo: 70,
    alcancePorNivel: [220, 220, 260],
    radioDano: 45,
    gradosDeTiro: 45,
    distanciaHostigado: 120,
    dano: 310,
    segundosRecargaPorNivel: [5, 4, 4],
    resistencia: 150,
  },
  muro: {
    costoPorNivel: [{ madera: 30 }, { madera: 30 }, { madera: 40 }],
    vidaPorNivel: [300, 600, 900],
    vecesDano: 0.4,
    distanciaAtacado: 60,
    fila: { enemigos: 4, distancia: 20, separacion: 16, queGolpean: 1 },
  },
  heroes: {
    tambor: { usos: 3, segundos: 12, vecesDano: 2, vecesVida: 2 },
  },
  caballeria: {
    alcance: 260,
    pxDeCarga: 90,
    vecesDano: 3,
    segundosEntreCargas: 4,
    segundosFrenado: 2,
    probabilidadDeFreno: { lanza: 1, fusil: 0.5, fusil_patricio: 0.5 },
    vecesDanoDeLanza: 2,
    pxHastaElCamino: 60,
    separacionEnColumna: 36,
  },
  protegidos: {
    retirado: { vida: 120, velocidad: 34 },
    carreta: { vida: 400, velocidad: 26, distanciaQueDetiene: 40 },
  },
  sucesos: {
    viento: { demora: 10, segundos: 20, vecesAlcanceDelFusil: 0.5 },
    langostas: { demora: 12, segundos: 8, vecesVelocidadEnemiga: 0.5 },
  },
  reglas: {
    variacionDano: 0.2,
    desvioMaximo: 12,
    separacionInfantes: { x: 48, y: 20 },
    alcancePersecucion: 160,
    vecesRitmoPropio: 1.2,
    radioAnclaPorNivel: [140, 180, 220],
    separacionFormaciones: 24,
    puertaDesdePuesto: { x: 0, y: 18 },
    segundosEntreEntregas: 10,
    mejora: { vecesCosto: [1, 1.5], aumentoVida: 0.1, aumentoDano: 0.1, soldadosExtra: 1 },
    fraccionDevuelta: 0.5,
    fraccionReparacion: 0.25,
    ayudaVecinos: { madera: 20 },
    desvioMaximoAbajo: 10,
    segundosRetiradaFingida: 6,
    desercion: { parteDeVida: 0.25, probabilidad: 0.25, vidaAlPasarse: 0.5 },
    incendio: { segundos: 12, radio: 180 },
  },
};
