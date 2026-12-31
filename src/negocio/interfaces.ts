import type {
  DatosJuego,
  Estadistica,
  Juego,
  JuegoUsuario,
  PagoRegistrado,
  Rol,
  TipoGenero,
  Usuario,
  ValoracionPublica,
} from '../dominio/tipos';

/** Resultado de una operación de negocio, con mensaje para la vista. */
export interface Resultado<T = void> {
  ok: boolean;
  mensaje: string;
  datos?: T;
}

export function exito<T = void>(mensaje: string, datos?: T): Resultado<T> {
  return { ok: true, mensaje, datos };
}

export function fallo<T = void>(mensaje: string): Resultado<T> {
  return { ok: false, mensaje };
}

export interface DatosRegistro {
  nombre: string;
  password: string;
  rol?: Rol;
}

export interface CambiosPerfil {
  nombre: string;
  password: string;
}

/** Interfaz de negocio IUsuarioAnonimo (componente Gestión de usuario). */
export interface IUsuarioAnonimo {
  registrarUsuario(datos: DatosRegistro): Resultado<Usuario>;
  iniciarSesion(nombre: string, password: string): Resultado<string>;
}

/** Interfaz de negocio IUsuario (componente Gestión de usuario). */
export interface IUsuario {
  verPerfil(id: string): Resultado<Usuario>;
  modificarPerfil(id: string, cambios: CambiosPerfil): Resultado<void>;
  eliminarUsuario(id: string): Resultado<void>;
  cerrarSesion(id: string): boolean;
}

/** Interfaz de negocio IBibliotecaUsuario (componente Gestión de biblioteca de usuario). */
export interface IBibliotecaUsuario {
  buscarJuegoDeUsuario(idUsr: string, idJuego: string): JuegoUsuario | null;
  verDetalleDeUso(idUsr: string, idJuegoUsr: string): JuegoUsuario | null;
  devolverJuego(idUsr: string, idJuegoUsr: string): Resultado<{ importe: number }>;
  extenderAlquiler(
    idUsr: string,
    idJuegoUsr: string,
    tiempoExtension: Date | string,
  ): Resultado<{ importe: number; fechaVencimiento: string }>;
  instalar(idUsr: string, idJuegoUsr: string): Resultado<void>;
  desinstalar(idUsr: string, idJuegoUsr: string): Resultado<void>;
  jugar(
    idUsr: string,
    idJuegoUsr: string,
  ): Resultado<{ horasJugadas: number; horasSesion: number }>;
}

/** Interfaz de negocio IBusqueda (componente Gestión de biblioteca global). */
export interface IBusqueda {
  listarJuegos(): Juego[];
  buscarJuegoPorTitulo(titulo: string): Juego[];
  buscarJuegoPorGenero(genero: TipoGenero): Juego[];
  verDetalleJuego(id: string): Resultado<Juego>;
  obtenerValoracionesJuego(idJuego: string): ValoracionPublica[];
}

/** Interfaz de negocio IBiblioteca (componente Gestión de biblioteca global). */
export interface IBiblioteca {
  comprar(idUsr: string, idJuego: string): Resultado<{ importe: number }>;
  alquilar(
    idUsr: string,
    idJuego: string,
    tiempoDeAlquiler: Date | string,
  ): Resultado<{ importe: number; fechaVencimiento: string }>;
  marcarComoDeseado(idUsr: string, idJuego: string, aviso: boolean): Resultado<void>;
  desmarcarComoDeseado(idUsr: string, idJuego: string): Resultado<void>;
  realizarValoracion(
    idUsr: string,
    idJuego: string,
    voto: boolean,
    comentario: string,
  ): Resultado<void>;
}

/** Interfaz de negocio IBibliotecaAdministracion (componente Gestión de biblioteca global). */
export interface IBibliotecaAdministracion {
  buscarJuegoAvanzada(cadena: string): Juego[];
  crearJuego(datos: DatosJuego): Resultado<Juego>;
  modificarJuego(id: string, datos: DatosJuego): Resultado<Juego>;
  eliminarJuego(id: string): Resultado<void>;
  verEstadisticasGlobales(): Estadistica;
  verEstadisticasDeJuego(id: string): Resultado<Estadistica>;
  configurarDescuentos(juegos: string[], descuento: number): Resultado<void>;
}

/** Interfaz externa IPayPal. */
export interface IPayPal {
  pagar(
    idOrigen: string,
    idDestino: string,
    concepto: string,
    importe: number,
  ): boolean;
  obtenerPagos(): PagoRegistrado[];
}
