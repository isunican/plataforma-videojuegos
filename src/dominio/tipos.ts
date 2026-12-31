/**
 * Modelo de dominio de la Plataforma de videojuegos.
 * Se corresponde con el diagrama de clases del caso de estudio.
 */

export const GENEROS = ['Accion', 'Rol', 'Estrategia', 'Deportivo', 'Lucha'] as const;
export type TipoGenero = (typeof GENEROS)[number];

export const PLATAFORMAS = ['windows', 'linux', 'osx'] as const;
export type TipoPlataforma = (typeof PLATAFORMAS)[number];

export const ETIQUETA_GENERO: Record<TipoGenero, string> = {
  Accion: 'Acción',
  Rol: 'Rol',
  Estrategia: 'Estrategia',
  Deportivo: 'Deportivo',
  Lucha: 'Lucha',
};

export const ETIQUETA_PLATAFORMA: Record<TipoPlataforma, string> = {
  windows: 'Windows',
  linux: 'Linux',
  osx: 'macOS',
};

export interface Captura {
  id: string;
  /** URL de la captura (se usa cuando los datos proceden de IGDB). */
  url?: string;
}

export interface Video {
  id: string;
  /** Identificador de vídeo de YouTube (IGDB devuelve este identificador). */
  videoId?: string;
}

export interface Estadistica {
  numVentas: number;
  numAlquileres: number;
  dineroRecaudado: number;
  horasJugadas: number;
}

export interface Juego {
  id: string;
  nombre: string;
  descripcion: string;
  precioBaseVenta: number;
  precioBaseAlquiler: number;
  /** Porcentaje de descuento actual, entre 0 y 100. */
  descuento: number;
  generos: TipoGenero[];
  plataformas: TipoPlataforma[];
  capturas: Captura[];
  videos: Video[];
  estadistica: Estadistica;
  /** Campos opcionales presentes cuando el juego procede de IGDB. */
  portadaUrl?: string;
  igdbId?: number;
  igdbUrl?: string;
  /** Fecha de lanzamiento en formato ISO (YYYY-MM-DD). */
  lanzamiento?: string;
}

/** Juego importado desde IGDB por scripts/actualizar-igdb.mjs. */
export interface JuegoIgdb {
  igdbId: number;
  igdbUrl: string;
  nombre: string;
  descripcion: string;
  generos: TipoGenero[];
  plataformas: TipoPlataforma[];
  portadaUrl: string;
  capturas: Captura[];
  videos: Video[];
  lanzamiento?: string;
  puntuacion?: number;
}

/** Datos que introduce el administrador al crear o editar un juego. */
export interface DatosJuego {
  nombre: string;
  descripcion: string;
  precioBaseVenta: number;
  precioBaseAlquiler: number;
  descuento: number;
  generos: TipoGenero[];
  plataformas: TipoPlataforma[];
  capturas: number;
  videos: number;
}

export interface Valoracion {
  id: string;
  idJuego: string;
  /** true = positiva, false = negativa. */
  voto: boolean;
  comentario: string;
  fecha: string;
}

export interface Deseado {
  id: string;
  idJuego: string;
  aviso: boolean;
  /**
   * Precio de venta en el momento de marcar el juego como deseado.
   * Permite detectar bajadas de precio posteriores cuando `aviso` es true.
   * (Atributo añadido en la implementación para poder mostrar el aviso.)
   */
  precioReferencia: number;
  fecha: string;
}

interface JuegoUsuarioBase {
  id: string;
  idJuego: string;
  /** Fecha de compra o de alquiler (ISO). */
  fecha: string;
  /** Precio de compra o precio del último alquiler. */
  precio: number;
  instalado: boolean;
  horasJugadas: number;
}

export interface Comprado extends JuegoUsuarioBase {
  tipo: 'comprado';
  devueltoPreviamente: boolean;
}

export interface Alquilado extends JuegoUsuarioBase {
  tipo: 'alquilado';
  fechaVencimiento: string;
  importeAcumulado: number;
  vecesAlquilado: number;
}

export type JuegoUsuario = Comprado | Alquilado;

export type Rol = 'usuario' | 'administrador';

export interface Usuario {
  id: string;
  nombre: string;
  password: string;
  rol: Rol;
  juegos: JuegoUsuario[];
  deseados: Deseado[];
  valoraciones: Valoracion[];
}

/** Usuario sin los campos que gestiona la capa de persistencia. */
export interface NuevoUsuario {
  nombre: string;
  password: string;
  rol?: Rol;
}

export type JuegoUsuarioVista = JuegoUsuario & { juego: Juego };

export interface ValoracionPublica extends Valoracion {
  autor: string;
  esPositiva: boolean;
}

/** Operación de pago registrada (RNF 10). */
export interface PagoRegistrado {
  id: string;
  fecha: string;
  idOrigen: string;
  idDestino: string;
  concepto: string;
  importe: number;
}
