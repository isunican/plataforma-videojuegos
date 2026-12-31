import {
  type Alquilado,
  type Comprado,
  type DatosJuego,
  type Estadistica,
  ETIQUETA_GENERO,
  ETIQUETA_PLATAFORMA,
  type Juego,
  type TipoGenero,
  type Usuario,
  type ValoracionPublica,
} from '../dominio/tipos';
import {
  comprobarValoracion,
  desgloseCompra,
  esAlquilerVigente,
  esCompradoActivo,
  generarId,
  precioAlquiler,
  precioVenta,
  redondear,
  yaComprado,
} from '../dominio/reglas';
import type { DAOJuego } from '../persistencia/daoJuegoLocal';
import type { DAOUsuario } from '../persistencia/daoUsuarioLocal';
import {
  exito,
  fallo,
  type IBiblioteca,
  type IBibliotecaAdministracion,
  type IBusqueda,
  type IPayPal,
  type Resultado,
} from './interfaces';

const SISTEMA = 'SISTEMA';

function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function crearCapturas(cantidad: number) {
  return Array.from({ length: cantidad }, (_, i) => ({ id: `cap-${i + 1}` }));
}

function crearVideos(cantidad: number) {
  return Array.from({ length: cantidad }, (_, i) => ({ id: `vid-${i + 1}` }));
}

function estadisticaVacia(): Estadistica {
  return { numVentas: 0, numAlquileres: 0, dineroRecaudado: 0, horasJugadas: 0 };
}

/**
 * Componente de negocio «Gestión de biblioteca global».
 * Proporciona IBusqueda, IBiblioteca e IBibliotecaAdministracion.
 */
export class GestionBibliotecaGlobal
  implements IBusqueda, IBiblioteca, IBibliotecaAdministracion
{
  constructor(
    private readonly daoUsuario: DAOUsuario,
    private readonly daoJuego: DAOJuego,
    private readonly paypal: IPayPal,
  ) {}

  // ------------------------------------------------------------------
  // IBusqueda
  // ------------------------------------------------------------------

  listarJuegos(): Juego[] {
    return this.daoJuego.obtenerJuegos();
  }

  buscarJuegoPorTitulo(titulo: string): Juego[] {
    const consulta = normalizar(titulo);
    const juegos = this.daoJuego.obtenerJuegos();
    if (!consulta) return juegos;
    return juegos.filter((juego) => normalizar(juego.nombre).includes(consulta));
  }

  buscarJuegoPorGenero(genero: TipoGenero): Juego[] {
    return this.daoJuego
      .obtenerJuegos()
      .filter((juego) => juego.generos.includes(genero));
  }

  verDetalleJuego(id: string): Resultado<Juego> {
    const juego = this.daoJuego.obtenerJuego(id);
    if (!juego) return fallo('El juego no existe.');
    return exito('', juego);
  }

  obtenerValoracionesJuego(idJuego: string): ValoracionPublica[] {
    const valoraciones: ValoracionPublica[] = [];
    for (const usuario of this.daoUsuario.obtenerUsuarios()) {
      for (const valoracion of usuario.valoraciones) {
        if (valoracion.idJuego !== idJuego) continue;
        valoraciones.push({
          ...valoracion,
          autor: usuario.nombre,
          esPositiva: valoracion.voto,
        });
      }
    }
    return valoraciones.sort(
      (a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime(),
    );
  }

  // ------------------------------------------------------------------
  // IBiblioteca
  // ------------------------------------------------------------------

  private cobrar(idUsr: string, concepto: string, importe: number): boolean {
    // Un importe de 0 € (por ejemplo, si el crédito de alquileres cubre el
    // precio completo) no requiere movimiento en PayPal.
    if (importe <= 0) return true;
    return this.paypal.pagar(idUsr, SISTEMA, concepto, importe);
  }

  comprar(idUsr: string, idJuego: string): Resultado<{ importe: number }> {
    const usuario = this.daoUsuario.obtenerUsuario(idUsr);
    if (!usuario) return fallo('El usuario no existe.');
    const juego = this.daoJuego.obtenerJuego(idJuego);
    if (!juego) return fallo('El juego no existe.');

    if (yaComprado(usuario, idJuego)) {
      return fallo('El juego ya fue comprado previamente por el usuario.');
    }

    const desglose = desgloseCompra(juego, usuario);
    const importe = desglose.importe;

    if (!this.cobrar(idUsr, `COMPRA:${juego.nombre}`, importe)) {
      return fallo('PayPal ha rechazado el pago. No se ha realizado la compra.');
    }

    const ahora = new Date().toISOString();
    const indiceAlquiler = usuario.juegos.findIndex(
      (ju) => ju.idJuego === idJuego && ju.tipo === 'alquilado',
    );
    const alquiler = indiceAlquiler >= 0 ? usuario.juegos[indiceAlquiler] : undefined;

    const comprado: Comprado = {
      id: alquiler?.id ?? generarId('ju'),
      idJuego,
      tipo: 'comprado',
      fecha: ahora,
      precio: importe,
      instalado: alquiler?.instalado ?? false,
      horasJugadas: alquiler?.horasJugadas ?? 0,
      devueltoPreviamente: false,
    };

    if (indiceAlquiler >= 0) {
      // Transición directa de Alquilado a Comprado (mismo juego de usuario).
      usuario.juegos.splice(indiceAlquiler, 1, comprado);
    } else {
      usuario.juegos.push(comprado);
    }

    // Al comprar un juego se elimina de la lista de deseados (si está en ella).
    usuario.deseados = usuario.deseados.filter((d) => d.idJuego !== idJuego);
    this.daoUsuario.modificarUsuario(usuario);

    juego.estadistica = {
      ...juego.estadistica,
      numVentas: juego.estadistica.numVentas + 1,
      dineroRecaudado: redondear(juego.estadistica.dineroRecaudado + importe),
    };
    this.daoJuego.modificarJuego(juego);

    return exito(
      `Compra realizada por ${importe.toFixed(2)} €. El juego ya está en tu biblioteca.`,
      { importe },
    );
  }

  alquilar(
    idUsr: string,
    idJuego: string,
    tiempoDeAlquiler: Date | string,
  ): Resultado<{ importe: number; fechaVencimiento: string }> {
    const usuario = this.daoUsuario.obtenerUsuario(idUsr);
    if (!usuario) return fallo('El usuario no existe.');
    const juego = this.daoJuego.obtenerJuego(idJuego);
    if (!juego) return fallo('El juego no existe.');

    if (usuario.juegos.some((ju) => ju.idJuego === idJuego && esCompradoActivo(ju))) {
      return fallo('El juego ya es propiedad del usuario.');
    }
    if (usuario.juegos.some((ju) => ju.idJuego === idJuego && esAlquilerVigente(ju))) {
      return fallo('El juego ya está alquilado actualmente por el usuario.');
    }

    const fecha = typeof tiempoDeAlquiler === 'string' ? new Date(tiempoDeAlquiler) : tiempoDeAlquiler;
    if (Number.isNaN(fecha.getTime()) || fecha.getTime() <= Date.now()) {
      return fallo('La fecha de vencimiento del alquiler debe ser posterior a la fecha actual.');
    }

    const precio = precioAlquiler(juego);
    if (!this.cobrar(idUsr, `ALQUILER:${juego.nombre}`, precio)) {
      return fallo('PayPal ha rechazado el pago. No se ha realizado el alquiler.');
    }

    const ahora = new Date().toISOString();
    const existente = usuario.juegos.find(
      (ju): ju is Alquilado => ju.idJuego === idJuego && ju.tipo === 'alquilado',
    );

    if (existente) {
      // Realquiler: se acumula el coste y se incrementa el número de alquileres.
      existente.fecha = ahora;
      existente.precio = precio;
      existente.fechaVencimiento = fecha.toISOString();
      existente.importeAcumulado = redondear(existente.importeAcumulado + precio);
      existente.vecesAlquilado += 1;
      existente.instalado = false;
      existente.horasJugadas = 0;
    } else {
      // Nos aseguramos de que no quede una entrada inactiva del mismo juego.
      usuario.juegos = usuario.juegos.filter(
        (ju) => !(ju.idJuego === idJuego && ju.tipo === 'comprado' && ju.devueltoPreviamente),
      );
      usuario.juegos.push({
        id: generarId('ju'),
        idJuego,
        tipo: 'alquilado',
        fecha: ahora,
        precio,
        instalado: false,
        horasJugadas: 0,
        fechaVencimiento: fecha.toISOString(),
        importeAcumulado: precio,
        vecesAlquilado: 1,
      });
    }

    this.daoUsuario.modificarUsuario(usuario);

    juego.estadistica = {
      ...juego.estadistica,
      numAlquileres: juego.estadistica.numAlquileres + 1,
      dineroRecaudado: redondear(juego.estadistica.dineroRecaudado + precio),
    };
    this.daoJuego.modificarJuego(juego);

    return exito(
      `Alquiler realizado. Disponible hasta el ${fecha.toLocaleDateString('es-ES')}.`,
      { importe: precio, fechaVencimiento: fecha.toISOString() },
    );
  }

  marcarComoDeseado(idUsr: string, idJuego: string, aviso: boolean): Resultado<void> {
    const usuario = this.daoUsuario.obtenerUsuario(idUsr);
    if (!usuario) return fallo('El usuario no existe.');
    const juego = this.daoJuego.obtenerJuego(idJuego);
    if (!juego) return fallo('El juego no existe.');

    if (usuario.deseados.some((d) => d.idJuego === idJuego)) {
      return fallo('El juego ya está en la lista de deseados.');
    }

    usuario.deseados.push({
      id: generarId('d'),
      idJuego,
      aviso,
      precioReferencia: precioVenta(juego),
      fecha: new Date().toISOString(),
    });
    this.daoUsuario.modificarUsuario(usuario);
    return exito(
      aviso
        ? 'Juego añadido a deseados. Se te avisará si baja de precio.'
        : 'Juego añadido a deseados.',
    );
  }

  desmarcarComoDeseado(idUsr: string, idJuego: string): Resultado<void> {
    const usuario = this.daoUsuario.obtenerUsuario(idUsr);
    if (!usuario) return fallo('El usuario no existe.');

    if (!usuario.deseados.some((d) => d.idJuego === idJuego)) {
      return exito('El juego no estaba en la lista de deseados.');
    }

    usuario.deseados = usuario.deseados.filter((d) => d.idJuego !== idJuego);
    this.daoUsuario.modificarUsuario(usuario);
    return exito('Juego eliminado de la lista de deseados.');
  }

  realizarValoracion(
    idUsr: string,
    idJuego: string,
    voto: boolean,
    comentario: string,
  ): Resultado<void> {
    const usuario = this.daoUsuario.obtenerUsuario(idUsr);
    if (!usuario) return fallo('El usuario no existe.');
    const juego = this.daoJuego.obtenerJuego(idJuego);
    if (!juego) return fallo('El juego no existe.');

    const comprobacion = comprobarValoracion(usuario, idJuego);
    if (!comprobacion.puede) {
      return fallo(comprobacion.motivos.join(' '));
    }

    usuario.valoraciones.push({
      id: generarId('v'),
      idJuego,
      voto,
      comentario: comentario.trim(),
      fecha: new Date().toISOString(),
    });
    this.daoUsuario.modificarUsuario(usuario);
    return exito('Valoración guardada correctamente.');
  }

  // ------------------------------------------------------------------
  // IBibliotecaAdministracion
  // ------------------------------------------------------------------

  buscarJuegoAvanzada(cadena: string): Juego[] {
    const tokens = normalizar(cadena).split(/\s+/).filter(Boolean);
    const juegos = this.daoJuego.obtenerJuegos();
    if (tokens.length === 0) return juegos;

    return juegos.filter((juego) => {
      const texto = [
        juego.nombre,
        juego.descripcion,
        ...juego.generos,
        ...juego.generos.map((g) => ETIQUETA_GENERO[g]),
        ...juego.plataformas,
        ...juego.plataformas.map((p) => ETIQUETA_PLATAFORMA[p]),
        String(juego.precioBaseVenta),
        String(juego.precioBaseAlquiler),
        `${juego.descuento}%`,
      ].join(' ');
      const normalizado = normalizar(texto);
      return tokens.every((token) => normalizado.includes(token));
    });
  }

  private validarDatosJuego(datos: DatosJuego): string[] {
    const errores: string[] = [];
    if (datos.nombre.trim().length < 2) {
      errores.push('El nombre del juego es obligatorio.');
    }
    if (datos.descripcion.trim().length < 5) {
      errores.push('La descripción del juego es obligatoria.');
    }
    if (!Number.isFinite(datos.precioBaseVenta) || datos.precioBaseVenta < 0) {
      errores.push('El precio base de venta debe ser un número mayor o igual que 0.');
    }
    if (!Number.isFinite(datos.precioBaseAlquiler) || datos.precioBaseAlquiler < 0) {
      errores.push('El precio base de alquiler debe ser un número mayor o igual que 0.');
    }
    if (
      !Number.isFinite(datos.descuento) ||
      datos.descuento < 0 ||
      datos.descuento > 100
    ) {
      errores.push('El descuento debe estar entre 0 y 100.');
    }
    if (datos.generos.length === 0) {
      errores.push('Selecciona al menos un género.');
    }
    if (datos.plataformas.length === 0) {
      errores.push('Selecciona al menos una plataforma.');
    }
    if (!Number.isInteger(datos.capturas) || datos.capturas < 0) {
      errores.push('El número de capturas debe ser un entero mayor o igual que 0.');
    }
    if (!Number.isInteger(datos.videos) || datos.videos < 0) {
      errores.push('El número de vídeos debe ser un entero mayor o igual que 0.');
    }
    return errores;
  }

  crearJuego(datos: DatosJuego): Resultado<Juego> {
    const errores = this.validarDatosJuego(datos);
    if (errores.length > 0) return fallo(errores.join(' '));

    const nuevo = this.daoJuego.crearJuego({
      id: '',
      nombre: datos.nombre.trim(),
      descripcion: datos.descripcion.trim(),
      precioBaseVenta: redondear(datos.precioBaseVenta),
      precioBaseAlquiler: redondear(datos.precioBaseAlquiler),
      descuento: datos.descuento,
      generos: [...datos.generos],
      plataformas: [...datos.plataformas],
      capturas: crearCapturas(datos.capturas),
      videos: crearVideos(datos.videos),
      estadistica: estadisticaVacia(),
    });
    return exito(`Juego «${nuevo.nombre}» creado correctamente.`, nuevo);
  }

  modificarJuego(id: string, datos: DatosJuego): Resultado<Juego> {
    const existente = this.daoJuego.obtenerJuego(id);
    if (!existente) return fallo('El juego no existe.');

    const errores = this.validarDatosJuego(datos);
    if (errores.length > 0) return fallo(errores.join(' '));

    const actualizado: Juego = {
      ...existente,
      nombre: datos.nombre.trim(),
      descripcion: datos.descripcion.trim(),
      precioBaseVenta: redondear(datos.precioBaseVenta),
      precioBaseAlquiler: redondear(datos.precioBaseAlquiler),
      descuento: datos.descuento,
      generos: [...datos.generos],
      plataformas: [...datos.plataformas],
      capturas: crearCapturas(datos.capturas),
      videos: crearVideos(datos.videos),
    };

    if (!this.daoJuego.modificarJuego(actualizado)) {
      return fallo('No se pudo modificar el juego.');
    }
    return exito(`Juego «${actualizado.nombre}» modificado correctamente.`, actualizado);
  }

  eliminarJuego(id: string): Resultado<void> {
    const juego = this.daoJuego.obtenerJuego(id);
    if (!juego) return fallo('El juego no existe.');

    this.daoJuego.eliminarJuego(id);

    // Limpiamos las referencias al juego en los datos de usuario.
    for (const usuario of this.daoUsuario.obtenerUsuarios()) {
      const juegosAntes = usuario.juegos.length;
      const deseadosAntes = usuario.deseados.length;
      const valoracionesAntes = usuario.valoraciones.length;

      usuario.juegos = usuario.juegos.filter((ju) => ju.idJuego !== id);
      usuario.deseados = usuario.deseados.filter((d) => d.idJuego !== id);
      usuario.valoraciones = usuario.valoraciones.filter((v) => v.idJuego !== id);

      if (
        usuario.juegos.length !== juegosAntes ||
        usuario.deseados.length !== deseadosAntes ||
        usuario.valoraciones.length !== valoracionesAntes
      ) {
        this.daoUsuario.modificarUsuario(usuario);
      }
    }

    return exito(`Juego «${juego.nombre}» eliminado correctamente.`);
  }

  verEstadisticasGlobales(): Estadistica {
    return this.daoJuego.obtenerJuegos().reduce<Estadistica>(
      (total, juego) => ({
        numVentas: total.numVentas + juego.estadistica.numVentas,
        numAlquileres: total.numAlquileres + juego.estadistica.numAlquileres,
        dineroRecaudado: redondear(total.dineroRecaudado + juego.estadistica.dineroRecaudado),
        horasJugadas: redondear(total.horasJugadas + juego.estadistica.horasJugadas),
      }),
      estadisticaVacia(),
    );
  }

  verEstadisticasDeJuego(id: string): Resultado<Estadistica> {
    const juego = this.daoJuego.obtenerJuego(id);
    if (!juego) return fallo('El juego no existe.');
    return exito('', { ...juego.estadistica });
  }

  configurarDescuentos(juegos: string[], descuento: number): Resultado<void> {
    if (!Array.isArray(juegos) || juegos.length === 0) {
      return fallo('Selecciona al menos un juego al que aplicar el descuento.');
    }
    if (!Number.isFinite(descuento) || descuento < 0 || descuento > 100) {
      return fallo('El descuento debe estar entre 0 y 100.');
    }

    const seleccionados: Juego[] = [];
    for (const id of juegos) {
      const juego = this.daoJuego.obtenerJuego(id);
      if (!juego) return fallo('Uno de los juegos seleccionados no existe.');
      seleccionados.push(juego);
    }

    for (const juego of seleccionados) {
      juego.descuento = descuento;
      this.daoJuego.modificarJuego(juego);
    }

    return exito(
      `Descuento del ${descuento}% aplicado a ${seleccionados.length} ${
        seleccionados.length === 1 ? 'juego' : 'juegos'
      }.`,
    );
  }
}

export type { Usuario };
