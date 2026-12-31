import type {
  Alquilado,
  Comprado,
  Juego,
  JuegoUsuario,
  Usuario,
} from './tipos';

/** Redondea un importe monetario a dos decimales. */
export function redondear(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

export function limitar(valor: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, valor));
}

/** Precio de venta aplicando el descuento actual (porcentaje 0-100). */
export function precioVenta(juego: Juego): number {
  const porcentaje = limitar(juego.descuento, 0, 100);
  return redondear(juego.precioBaseVenta * (1 - porcentaje / 100));
}

/** Precio de alquiler aplicando el descuento actual (porcentaje 0-100). */
export function precioAlquiler(juego: Juego): number {
  const porcentaje = limitar(juego.descuento, 0, 100);
  return redondear(juego.precioBaseAlquiler * (1 - porcentaje / 100));
}

export function tieneDescuento(juego: Juego): boolean {
  return juego.descuento > 0;
}

export function esCompradoActivo(ju: JuegoUsuario): ju is Comprado {
  return ju.tipo === 'comprado' && !ju.devueltoPreviamente;
}

export function esAlquilerVigente(ju: JuegoUsuario, ahora: Date = new Date()): ju is Alquilado {
  return (
    ju.tipo === 'alquilado' &&
    new Date(ju.fechaVencimiento).getTime() > ahora.getTime()
  );
}

export function esAlquilerVencido(ju: JuegoUsuario, ahora: Date = new Date()): ju is Alquilado {
  return ju.tipo === 'alquilado' && !esAlquilerVigente(ju, ahora);
}

/** Un juego está en la biblioteca del usuario si está comprado o alquilado y vigente. */
export function esJuegoUsuarioActivo(ju: JuegoUsuario, ahora: Date = new Date()): boolean {
  return esCompradoActivo(ju) || esAlquilerVigente(ju, ahora);
}

/** Devuelve la entrada activa del usuario para un juego, si existe. */
export function obtenerActivoDeJuego(
  usuario: Usuario,
  idJuego: string,
  ahora: Date = new Date(),
): JuegoUsuario | undefined {
  return usuario.juegos.find(
    (ju) => ju.idJuego === idJuego && esJuegoUsuarioActivo(ju, ahora),
  );
}

/** Coste total de todos los alquileres realizados por el usuario sobre un juego. */
export function creditoAlquileres(usuario: Usuario, idJuego: string): number {
  return redondear(
    usuario.juegos
      .filter((ju): ju is Alquilado => ju.tipo === 'alquilado' && ju.idJuego === idJuego)
      .reduce((total, ju) => total + ju.importeAcumulado, 0),
  );
}

export function yaComprado(usuario: Usuario, idJuego: string): boolean {
  return usuario.juegos.some(
    (ju): ju is Comprado => ju.tipo === 'comprado' && ju.idJuego === idJuego,
  );
}

export interface DesgloseCompra {
  precioBase: number;
  descuento: number;
  precioVenta: number;
  creditoAlquileres: number;
  importe: number;
}

export function desgloseCompra(juego: Juego, usuario: Usuario): DesgloseCompra {
  const venta = precioVenta(juego);
  const credito = creditoAlquileres(usuario, juego.id);
  return {
    precioBase: juego.precioBaseVenta,
    descuento: juego.descuento,
    precioVenta: venta,
    creditoAlquileres: credito,
    importe: Math.max(0, redondear(venta - credito)),
  };
}

export function deseoDeJuego(usuario: Usuario, idJuego: string) {
  return usuario.deseados.find((d) => d.idJuego === idJuego);
}

export function valoracionDeJuego(usuario: Usuario, idJuego: string) {
  return usuario.valoraciones.find((v) => v.idJuego === idJuego);
}

export const DIAS_MAX_DEVOLUCION = 15;
export const MS_POR_DIA = 24 * 60 * 60 * 1000;

export interface ComprobacionDevolucion {
  puede: boolean;
  motivos: string[];
}

/** Reglas de la operación devolverJuego. */
export function comprobarDevolver(
  usuario: Usuario,
  ju: JuegoUsuario,
  ahora: Date = new Date(),
): ComprobacionDevolucion {
  const motivos: string[] = [];

  if (ju.tipo !== 'comprado') {
    motivos.push('El juego no ha sido comprado (es un alquiler).');
    return { puede: false, motivos };
  }

  if (ju.devueltoPreviamente) {
    motivos.push('El juego ya fue devuelto anteriormente.');
  }

  const dias = (ahora.getTime() - new Date(ju.fecha).getTime()) / MS_POR_DIA;
  if (dias > DIAS_MAX_DEVOLUCION) {
    motivos.push(
      `Han pasado más de ${DIAS_MAX_DEVOLUCION} días desde la compra (${Math.floor(dias)} días).`,
    );
  }

  const valoracion = valoracionDeJuego(usuario, ju.idJuego);
  if (!valoracion || valoracion.voto) {
    motivos.push('No existe una valoración negativa del usuario sobre este juego.');
  }

  return { puede: motivos.length === 0, motivos };
}

export interface ComprobacionValoracion {
  puede: boolean;
  motivos: string[];
}

/** Reglas de la operación realizarValoración. */
export function comprobarValoracion(
  usuario: Usuario,
  idJuego: string,
  ahora: Date = new Date(),
): ComprobacionValoracion {
  const motivos: string[] = [];
  const activo = obtenerActivoDeJuego(usuario, idJuego, ahora);

  if (!activo || activo.tipo !== 'comprado') {
    motivos.push('El juego no está comprado o no está disponible actualmente en la biblioteca.');
    return { puede: false, motivos };
  }
  if (!activo.instalado) {
    motivos.push('El juego no está instalado.');
  }
  if (activo.horasJugadas <= 0) {
    motivos.push('El juego no ha sido jugado todavía.');
  }
  if (valoracionDeJuego(usuario, idJuego)) {
    motivos.push('Ya has realizado una valoración sobre este juego.');
  }

  return { puede: motivos.length === 0, motivos };
}

export function formatearEuros(valor: number): string {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
  }).format(valor);
}

export function formatearFecha(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return '—';
  return new Intl.DateTimeFormat('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(fecha);
}

export function formatearFechaHora(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return '—';
  return new Intl.DateTimeFormat('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(fecha);
}

export function generarId(prefijo: string): string {
  return `${prefijo}-${Math.random().toString(36).slice(2, 10)}`;
}

export function isoAhora(): string {
  return new Date().toISOString();
}

/** Fecha ISO a partir de un valor de <input type="date"> (hora local). */
export function fechaLocalAISO(fecha: string, hora = '23:59'): string {
  return new Date(`${fecha}T${hora}:59`).toISOString();
}

export function fechaInputHoy(): string {
  const ahora = new Date();
  const offset = ahora.getTimezoneOffset();
  return new Date(ahora.getTime() - offset * 60 * 1000).toISOString().slice(0, 10);
}

export function fechaInputFutura(dias: number): string {
  const fecha = new Date(Date.now() + dias * MS_POR_DIA);
  const offset = fecha.getTimezoneOffset();
  return new Date(fecha.getTime() - offset * 60 * 1000).toISOString().slice(0, 10);
}

export function fechaInputDesdeISO(iso: string): string {
  const fecha = new Date(iso);
  const offset = fecha.getTimezoneOffset();
  return new Date(fecha.getTime() - offset * 60 * 1000).toISOString().slice(0, 10);
}
