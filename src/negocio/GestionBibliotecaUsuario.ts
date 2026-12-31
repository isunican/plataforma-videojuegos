import type { JuegoUsuario } from '../dominio/tipos';
import {
  comprobarDevolver,
  esAlquilerVigente,
  esJuegoUsuarioActivo,
  precioAlquiler,
  redondear,
} from '../dominio/reglas';
import type { DAOJuego } from '../persistencia/daoJuegoLocal';
import type { DAOUsuario } from '../persistencia/daoUsuarioLocal';
import {
  exito,
  fallo,
  type IBibliotecaUsuario,
  type IPayPal,
  type Resultado,
} from './interfaces';

const SISTEMA = 'SISTEMA';

/**
 * Componente de negocio «Gestión de biblioteca de usuario».
 * Proporciona la interfaz IBibliotecaUsuario.
 *
 * Las operaciones reciben idUsr porque, según el diseño, dado un
 * JuegoUsuario no se conoce de forma directa el usuario al que pertenece.
 */
export class GestionBibliotecaUsuario implements IBibliotecaUsuario {
  constructor(
    private readonly daoUsuario: DAOUsuario,
    private readonly daoJuego: DAOJuego,
    private readonly paypal: IPayPal,
  ) {}

  buscarJuegoDeUsuario(idUsr: string, idJuego: string): JuegoUsuario | null {
    const usuario = this.daoUsuario.obtenerUsuario(idUsr);
    if (!usuario) return null;
    return (
      usuario.juegos.find(
        (ju) => ju.idJuego === idJuego && esJuegoUsuarioActivo(ju),
      ) ?? null
    );
  }

  verDetalleDeUso(idUsr: string, idJuegoUsr: string): JuegoUsuario | null {
    const usuario = this.daoUsuario.obtenerUsuario(idUsr);
    if (!usuario) return null;
    return usuario.juegos.find((ju) => ju.id === idJuegoUsr) ?? null;
  }

  instalar(idUsr: string, idJuegoUsr: string): Resultado<void> {
    const usuario = this.daoUsuario.obtenerUsuario(idUsr);
    if (!usuario) return fallo('El usuario no existe.');
    const ju = usuario.juegos.find((j) => j.id === idJuegoUsr);
    if (!ju) return fallo('El juego no pertenece a la biblioteca del usuario.');
    if (!esJuegoUsuarioActivo(ju)) {
      return fallo('El juego no está disponible actualmente en la biblioteca.');
    }
    if (ju.instalado) return fallo('El juego ya está instalado.');

    ju.instalado = true;
    this.daoUsuario.modificarUsuario(usuario);
    return exito('Juego instalado correctamente.');
  }

  desinstalar(idUsr: string, idJuegoUsr: string): Resultado<void> {
    const usuario = this.daoUsuario.obtenerUsuario(idUsr);
    if (!usuario) return fallo('El usuario no existe.');
    const ju = usuario.juegos.find((j) => j.id === idJuegoUsr);
    if (!ju) return fallo('El juego no pertenece a la biblioteca del usuario.');
    if (!esJuegoUsuarioActivo(ju)) {
      return fallo('El juego no está disponible actualmente en la biblioteca.');
    }
    if (!ju.instalado) return fallo('El juego no está instalado.');

    ju.instalado = false;
    this.daoUsuario.modificarUsuario(usuario);
    return exito('Juego desinstalado correctamente.');
  }

  jugar(
    idUsr: string,
    idJuegoUsr: string,
  ): Resultado<{ horasJugadas: number; horasSesion: number }> {
    const usuario = this.daoUsuario.obtenerUsuario(idUsr);
    if (!usuario) return fallo('El usuario no existe.');
    const ju = usuario.juegos.find((j) => j.id === idJuegoUsr);
    if (!ju) return fallo('El juego no pertenece a la biblioteca del usuario.');
    if (!esJuegoUsuarioActivo(ju)) {
      return fallo('El juego no está disponible actualmente en la biblioteca.');
    }
    if (!ju.instalado) {
      return fallo('Debes instalar el juego antes de jugar.');
    }

    const horasSesion = 1;
    ju.horasJugadas = redondear(ju.horasJugadas + horasSesion);
    this.daoUsuario.modificarUsuario(usuario);

    const juego = this.daoJuego.obtenerJuego(ju.idJuego);
    if (juego) {
      juego.estadistica = {
        ...juego.estadistica,
        horasJugadas: redondear(juego.estadistica.horasJugadas + horasSesion),
      };
      this.daoJuego.modificarJuego(juego);
    }

    return exito(`Sesión de juego completada (${horasSesion} h).`, {
      horasJugadas: ju.horasJugadas,
      horasSesion,
    });
  }

  extenderAlquiler(
    idUsr: string,
    idJuegoUsr: string,
    tiempoExtension: Date | string,
  ): Resultado<{ importe: number; fechaVencimiento: string }> {
    const usuario = this.daoUsuario.obtenerUsuario(idUsr);
    if (!usuario) return fallo('El usuario no existe.');
    const ju = usuario.juegos.find((j) => j.id === idJuegoUsr);
    if (!ju) return fallo('El juego no pertenece a la biblioteca del usuario.');

    if (ju.tipo !== 'alquilado') {
      return fallo('Solo se puede extender el alquiler de un juego alquilado.');
    }
    if (!esAlquilerVigente(ju)) {
      return fallo('El alquiler ha vencido; debes volver a alquilar el juego.');
    }

    const fecha = typeof tiempoExtension === 'string' ? new Date(tiempoExtension) : tiempoExtension;
    if (Number.isNaN(fecha.getTime())) {
      return fallo('La nueva fecha de vencimiento no es válida.');
    }
    if (fecha.getTime() <= new Date(ju.fechaVencimiento).getTime()) {
      return fallo('La nueva fecha de vencimiento debe ser posterior a la actual.');
    }

    const juego = this.daoJuego.obtenerJuego(ju.idJuego);
    if (!juego) return fallo('El juego no existe.');

    const precio = precioAlquiler(juego);
    if (precio > 0 && !this.paypal.pagar(idUsr, SISTEMA, `EXTENSION:${juego.nombre}`, precio)) {
      return fallo('PayPal ha rechazado el pago. No se ha extendido el alquiler.');
    }

    ju.fechaVencimiento = fecha.toISOString();
    ju.precio = precio;
    ju.importeAcumulado = redondear(ju.importeAcumulado + precio);
    this.daoUsuario.modificarUsuario(usuario);

    juego.estadistica = {
      ...juego.estadistica,
      numAlquileres: juego.estadistica.numAlquileres + 1,
      dineroRecaudado: redondear(juego.estadistica.dineroRecaudado + precio),
    };
    this.daoJuego.modificarJuego(juego);

    return exito(
      `Alquiler extendido hasta el ${fecha.toLocaleDateString('es-ES')}.`,
      { importe: precio, fechaVencimiento: ju.fechaVencimiento },
    );
  }

  devolverJuego(idUsr: string, idJuegoUsr: string): Resultado<{ importe: number }> {
    const usuario = this.daoUsuario.obtenerUsuario(idUsr);
    if (!usuario) return fallo('El usuario no existe.');
    const ju = usuario.juegos.find((j) => j.id === idJuegoUsr);
    if (!ju) return fallo('El juego no pertenece a la biblioteca del usuario.');

    const comprobacion = comprobarDevolver(usuario, ju);
    if (!comprobacion.puede) {
      return fallo(`No es posible realizar la devolución: ${comprobacion.motivos.join(' ')}`);
    }

    const juego = this.daoJuego.obtenerJuego(ju.idJuego);
    if (!juego) return fallo('El juego no existe.');

    // La devolución es un pago del SISTEMA al usuario (importe = precio de compra).
    const importe = ju.precio;
    if (
      importe > 0 &&
      !this.paypal.pagar(SISTEMA, idUsr, `DEVOLUCION:${juego.id}`, importe)
    ) {
      return fallo('PayPal no ha podido completar el pago de la devolución.');
    }

    if (ju.tipo !== 'comprado') {
      return fallo('El juego no ha sido comprado.');
    }
    ju.devueltoPreviamente = true;
    ju.instalado = false;
    this.daoUsuario.modificarUsuario(usuario);

    juego.estadistica = {
      ...juego.estadistica,
      numVentas: Math.max(0, juego.estadistica.numVentas - 1),
      dineroRecaudado: Math.max(
        0,
        redondear(juego.estadistica.dineroRecaudado - importe),
      ),
    };
    this.daoJuego.modificarJuego(juego);

    return exito(
      `Devolución realizada. Se te han abonado ${importe.toFixed(2)} € por PayPal.`,
      { importe },
    );
  }
}
