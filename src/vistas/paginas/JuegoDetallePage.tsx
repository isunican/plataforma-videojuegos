import { useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  ETIQUETA_GENERO,
  ETIQUETA_PLATAFORMA,
  type Alquilado,
} from '../../dominio/tipos';
import {
  deseoDeJuego,
  desgloseCompra,
  fechaInputFutura,
  fechaLocalAISO,
  formatearEuros,
  formatearFecha,
  formatearFechaHora,
  MS_POR_DIA,
  obtenerActivoDeJuego,
  precioAlquiler,
  precioVenta,
  tieneDescuento,
  yaComprado,
} from '../../dominio/reglas';
import { useApp } from '../../estado/AppContext';
import { ConfirmModal } from '../componentes/ConfirmModal';
import { PortadaJuego } from '../componentes/PortadaJuego';

function fechaInputSiguienteDia(iso: string): string {
  const fecha = new Date(new Date(iso).getTime() + MS_POR_DIA);
  const offset = fecha.getTimezoneOffset();
  return new Date(fecha.getTime() - offset * 60 * 1000).toISOString().slice(0, 10);
}

export function JuegoDetallePage() {
  const { id } = useParams<{ id: string }>();
  const { servicios, juegos, usuario, exito, error, recargar } = useApp();
  const location = useLocation();

  const [modalCompra, setModalCompra] = useState(false);
  const [modalAlquiler, setModalAlquiler] = useState(false);
  const [modalExtension, setModalExtension] = useState(false);
  const [fechaAlquiler, setFechaAlquiler] = useState(fechaInputFutura(7));
  const [fechaExtension, setFechaExtension] = useState(fechaInputFutura(14));
  const [avisoDeseado, setAvisoDeseado] = useState(true);

  const resultado = useMemo(
    () => servicios.busqueda.verDetalleJuego(id ?? ''),
    [servicios, id, juegos],
  );
  const juego = resultado.ok ? resultado.datos ?? null : null;

  const valoraciones = useMemo(
    () =>
      juego ? servicios.busqueda.obtenerValoracionesJuego(juego.id) : [],
    [servicios, juego, usuario],
  );

  if (!juego) {
    return (
      <div className="pagina">
        <div className="estado-vacio">
          <span aria-hidden="true">🕹️</span>
          <h2>Juego no encontrado</h2>
          <p>El juego que buscas no existe o ha sido eliminado de la biblioteca global.</p>
          <Link to="/" className="boton boton-primario">
            Volver al catálogo
          </Link>
        </div>
      </div>
    );
  }

  const activo = usuario ? obtenerActivoDeJuego(usuario, juego.id) : undefined;
  const compradoActivo = activo?.tipo === 'comprado' ? activo : undefined;
  const alquiladoActivo: Alquilado | undefined =
    activo?.tipo === 'alquilado' ? activo : undefined;
  const compraBloqueada = usuario ? yaComprado(usuario, juego.id) : false;
  const desglose = usuario ? desgloseCompra(juego, usuario) : null;
  const deseo = usuario ? deseoDeJuego(usuario, juego.id) : undefined;

  const comprasExpiradas = usuario
    ? usuario.juegos.filter(
        (ju) => ju.idJuego === juego.id && ju.tipo === 'alquilado',
      )
    : [];

  const positivas = valoraciones.filter((v) => v.voto).length;
  const negativas = valoraciones.length - positivas;
  const porcentajePositivas =
    valoraciones.length > 0 ? Math.round((positivas / valoraciones.length) * 100) : 0;
  const anioLanzamiento = juego.lanzamiento
    ? new Date(juego.lanzamiento).getFullYear()
    : Number.NaN;

  const estaEnBiblioteca = Boolean(compradoActivo || alquiladoActivo);

  const confirmarCompra = () => {
    if (!usuario) return;
    const res = servicios.biblioteca.comprar(usuario.id, juego.id);
    if (res.ok) {
      exito(res.mensaje);
      setModalCompra(false);
      recargar();
    } else {
      error(res.mensaje);
    }
  };

  const abrirAlquiler = () => {
    setModalAlquiler(true);
  };

  const confirmarAlquiler = () => {
    if (!usuario) return;
    if (!fechaAlquiler) {
      error('Selecciona una fecha de vencimiento.');
      return;
    }
    const res = servicios.biblioteca.alquilar(
      usuario.id,
      juego.id,
      fechaLocalAISO(fechaAlquiler),
    );
    if (res.ok) {
      exito(res.mensaje);
      setModalAlquiler(false);
      recargar();
    } else {
      error(res.mensaje);
    }
  };

  const abrirExtension = () => {
    if (alquiladoActivo) {
      setFechaExtension(fechaInputSiguienteDia(alquiladoActivo.fechaVencimiento));
    }
    setModalExtension(true);
  };

  const confirmarExtension = () => {
    if (!usuario || !alquiladoActivo) return;
    if (!fechaExtension) {
      error('Selecciona la nueva fecha de vencimiento.');
      return;
    }
    const res = servicios.bibliotecaUsuario.extenderAlquiler(
      usuario.id,
      alquiladoActivo.id,
      fechaLocalAISO(fechaExtension),
    );
    if (res.ok) {
      exito(res.mensaje);
      setModalExtension(false);
      recargar();
    } else {
      error(res.mensaje);
    }
  };

  const anadirDeseado = () => {
    if (!usuario) return;
    const res = servicios.biblioteca.marcarComoDeseado(usuario.id, juego.id, avisoDeseado);
    if (res.ok) {
      exito(res.mensaje);
      recargar();
    } else {
      error(res.mensaje);
    }
  };

  const quitarDeseado = () => {
    if (!usuario) return;
    const res = servicios.biblioteca.desmarcarComoDeseado(usuario.id, juego.id);
    if (res.ok) {
      exito(res.mensaje);
      recargar();
    } else {
      error(res.mensaje);
    }
  };

  return (
    <div className="pagina detalle-juego">
      <Link to="/" className="volver">
        ← Volver al catálogo
      </Link>

      <div className="detalle-cabecera">
        <div className="detalle-portada">
          <PortadaJuego juego={juego} />
        </div>

        <div className="detalle-info">
          <div className="etiquetas">
            {juego.generos.map((g) => (
              <span key={g} className="etiqueta">
                {ETIQUETA_GENERO[g]}
              </span>
            ))}
            {juego.plataformas.map((p) => (
              <span key={p} className="etiqueta etiqueta-suave">
                {ETIQUETA_PLATAFORMA[p]}
              </span>
            ))}
          </div>

          <h1>{juego.nombre}</h1>
          <p className="detalle-descripcion">{juego.descripcion}</p>

          {(Number.isFinite(anioLanzamiento) || juego.igdbUrl) && (
            <div className="detalle-origen">
              {Number.isFinite(anioLanzamiento) && (
                <span>
                  Lanzamiento: <strong>{anioLanzamiento}</strong>
                </span>
              )}
              {juego.igdbUrl && (
                <a
                  href={juego.igdbUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="enlace-externo"
                >
                  Ver ficha en IGDB ↗
                </a>
              )}
            </div>
          )}

          <div className="detalle-resumen">
            <div className="dato-resumen">
              <span className="precio-etiqueta">Compra</span>
              <div className="precio-fila">
                {tieneDescuento(juego) && (
                  <span className="precio-tachado">
                    {formatearEuros(juego.precioBaseVenta)}
                  </span>
                )}
                <strong className="precio-principal">{formatearEuros(precioVenta(juego))}</strong>
                {tieneDescuento(juego) && (
                  <span className="insignia-descuento insignia-estatica">{`-${juego.descuento}%`}</span>
                )}
              </div>
            </div>
            <div className="dato-resumen">
              <span className="precio-etiqueta">Alquiler</span>
              <strong className="precio-alquiler">{formatearEuros(precioAlquiler(juego))}</strong>
            </div>
            <div className="dato-resumen">
              <span className="precio-etiqueta">Valoraciones</span>
              <strong>
                {valoraciones.length > 0
                  ? `${porcentajePositivas}% positivas (${valoraciones.length})`
                  : 'Sin valoraciones'}
              </strong>
            </div>
          </div>
        </div>
      </div>

      <div className="detalle-columnas">
        <div className="detalle-columna-principal">
          <section className="tarjeta seccion">
            <div className="seccion-cabecera">
              <h2>Material multimedia</h2>
              <span className="seccion-subtitulo">
                {juego.capturas.length} capturas · {juego.videos.length} vídeos
              </span>
            </div>
            {juego.capturas.length === 0 && juego.videos.length === 0 ? (
              <p className="texto-apagado">Este juego no tiene material multimedia.</p>
            ) : (
              <div className="galeria">
                {juego.capturas.map((captura, indice) => (
                  <PortadaJuego
                    key={captura.id}
                    juego={juego}
                    variante={indice + 1}
                    etiqueta={`Captura ${indice + 1}`}
                    imagenUrl={captura.url}
                  />
                ))}
                {juego.videos.map((video, indice) => {
                  const miniatura = video.videoId
                    ? 'https://img.youtube.com/vi/' + video.videoId + '/hqdefault.jpg'
                    : undefined;
                  const contenido = (
                    <>
                      <PortadaJuego
                        juego={juego}
                        variante={juego.capturas.length + indice + 1}
                        etiqueta={`Vídeo ${indice + 1}`}
                        imagenUrl={miniatura}
                      />
                      <span className="galeria-play" aria-hidden="true">
                        ▶
                      </span>
                    </>
                  );
                  return video.videoId ? (
                    <a
                      key={video.id}
                      className="galeria-video-enlace"
                      href={'https://www.youtube.com/watch?v=' + video.videoId}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={'Ver vídeo de ' + juego.nombre + ' en YouTube'}
                    >
                      {contenido}
                    </a>
                  ) : (
                    <div key={video.id} className="galeria-video">
                      {contenido}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="tarjeta seccion">
            <div className="seccion-cabecera">
              <h2>Valoraciones de la comunidad</h2>
              {valoraciones.length > 0 && (
                <span className="seccion-subtitulo">
                  {positivas} positivas · {negativas} negativas
                </span>
              )}
            </div>

            {valoraciones.length === 0 ? (
              <p className="texto-apagado">
                Todavía no hay valoraciones para este juego. Para valorarlo debes comprarlo,
                instalarlo y jugar al menos una hora.
              </p>
            ) : (
              <ul className="lista-valoraciones">
                {valoraciones.map((valoracion) => (
                  <li key={valoracion.id} className="valoracion">
                    <div className="valoracion-cabecera">
                      <div className="valoracion-autor">
                        <span className="usuario-avatar usuario-avatar-pequeno" aria-hidden="true">
                          {valoracion.autor.slice(0, 1).toUpperCase()}
                        </span>
                        <div>
                          <strong>{valoracion.autor}</strong>
                          <small>{formatearFechaHora(valoracion.fecha)}</small>
                        </div>
                      </div>
                      <span
                        className={`insignia-voto ${
                          valoracion.voto ? 'insignia-voto-positiva' : 'insignia-voto-negativa'
                        }`}
                      >
                        {valoracion.voto ? '👍 Positiva' : '👎 Negativa'}
                      </span>
                    </div>
                    {valoracion.comentario ? (
                      <p className="valoracion-comentario">{valoracion.comentario}</p>
                    ) : (
                      <p className="valoracion-comentario texto-apagado">
                        Sin comentario.
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="detalle-acciones">
          {!usuario ? (
            <section className="tarjeta seccion">
              <h2>Acciones</h2>
              <p className="texto-apagado">
                Inicia sesión con una cuenta registrada para comprar, alquilar o añadir este
                juego a tu lista de deseados.
              </p>
              <div className="apilado">
                <Link
                  to="/login"
                  state={{ desde: location.pathname }}
                  className="boton boton-primario boton-bloque"
                >
                  Iniciar sesión
                </Link>
                <Link
                  to="/registro"
                  state={{ desde: location.pathname }}
                  className="boton boton-secundario boton-bloque"
                >
                  Crear cuenta
                </Link>
              </div>
            </section>
          ) : (
            <>
              {!compradoActivo && (
                <section className="tarjeta seccion">
                  <h2>Comprar</h2>
                  {compraBloqueada ? (
                    <p className="aviso aviso-info">
                      Ya compraste este juego anteriormente y fue devuelto, por lo que no
                      puedes volver a comprarlo.
                    </p>
                  ) : (
                    desglose && (
                      <>
                        <ul className="desglose">
                          <li>
                            <span>Precio base</span>
                            <span>{formatearEuros(desglose.precioBase)}</span>
                          </li>
                          {desglose.descuento > 0 && (
                            <li className="desglose-descuento">
                              <span>Descuento ({desglose.descuento}%)</span>
                              <span>
                                −{formatearEuros(desglose.precioBase - desglose.precioVenta)}
                              </span>
                            </li>
                          )}
                          {desglose.creditoAlquileres > 0 && (
                            <li className="desglose-credito">
                              <span>Crédito por alquileres</span>
                              <span>−{formatearEuros(desglose.creditoAlquileres)}</span>
                            </li>
                          )}
                          <li className="desglose-total">
                            <span>Total a pagar</span>
                            <span>{formatearEuros(desglose.importe)}</span>
                          </li>
                        </ul>
                        <button
                          type="button"
                          className="boton boton-primario boton-bloque"
                          onClick={() => setModalCompra(true)}
                        >
                          Comprar por {formatearEuros(desglose.importe)}
                        </button>
                        <small className="nota-pago">
                          Pago simulado con PayPal · se te pedirá confirmación
                        </small>
                      </>
                    )
                  )}
                </section>
              )}

              {compradoActivo ? (
                <section className="tarjeta seccion">
                  <h2>Tu juego</h2>
                  <p className="aviso aviso-exito">
                    Ya tienes <strong>{juego.nombre}</strong> comprado en tu biblioteca.
                  </p>
                  <Link to="/biblioteca" className="boton boton-secundario boton-bloque">
                    Ir a mi biblioteca
                  </Link>
                </section>
              ) : alquiladoActivo ? (
                <section className="tarjeta seccion">
                  <h2>Alquiler activo</h2>
                  <p>
                    Alquilado hasta el <strong>{formatearFecha(alquiladoActivo.fechaVencimiento)}</strong>.
                  </p>
                  <ul className="desglose">
                    <li>
                      <span>Último precio de alquiler</span>
                      <span>{formatearEuros(alquiladoActivo.precio)}</span>
                    </li>
                    <li>
                      <span>Gastado en alquileres</span>
                      <span>{formatearEuros(alquiladoActivo.importeAcumulado)}</span>
                    </li>
                    <li>
                      <span>Veces alquilado</span>
                      <span>{alquiladoActivo.vecesAlquilado}</span>
                    </li>
                  </ul>
                  <button
                    type="button"
                    className="boton boton-secundario boton-bloque"
                    onClick={abrirExtension}
                  >
                    Extender alquiler
                  </button>
                </section>
              ) : (
                <section className="tarjeta seccion">
                  <h2>Alquilar</h2>
                  <p className="texto-apagado">
                    Alquila el juego y disfrútalo hasta la fecha de vencimiento. Si después lo
                    compras, el coste de tus alquileres se descuenta.
                  </p>
                  {comprasExpiradas.length > 0 && (
                    <p className="aviso aviso-info">
                      Ya alquilaste este juego anteriormente
                      {comprasExpiradas[0].tipo === 'alquilado' &&
                        ` (acumulado: ${formatearEuros(comprasExpiradas[0].importeAcumulado)})`}
                      . El importe se acumula para futuros alquileres o para la compra.
                    </p>
                  )}
                  <label className="campo campo-compacto">
                    <span>Fecha de vencimiento</span>
                    <input
                      type="date"
                      value={fechaAlquiler}
                      min={fechaInputFutura(1)}
                      onChange={(evento) => setFechaAlquiler(evento.target.value)}
                    />
                  </label>
                  <button
                    type="button"
                    className="boton boton-secundario boton-bloque"
                    onClick={abrirAlquiler}
                  >
                    Alquilar por {formatearEuros(precioAlquiler(juego))}
                  </button>
                  <small className="nota-pago">
                    Pago simulado con PayPal · se te pedirá confirmación
                  </small>
                </section>
              )}

              {!compradoActivo && (
                <section className="tarjeta seccion">
                  <h2>Lista de deseados</h2>
                  {deseo ? (
                    <>
                      <p className="aviso aviso-exito">
                        Este juego está en tu lista de deseados.
                        {deseo.aviso
                          ? ' Te avisaremos si baja de precio.'
                          : ' No tienes activado el aviso de bajada de precio.'}
                      </p>
                      <button
                        type="button"
                        className="boton boton-fantasma boton-bloque"
                        onClick={quitarDeseado}
                      >
                        Quitar de deseados
                      </button>
                    </>
                  ) : (
                    <>
                      <label className="checkbox-linea">
                        <input
                          type="checkbox"
                          checked={avisoDeseado}
                          onChange={(evento) => setAvisoDeseado(evento.target.checked)}
                        />
                        <span>Avisarme si baja de precio</span>
                      </label>
                      <button
                        type="button"
                        className="boton boton-secundario boton-bloque"
                        onClick={anadirDeseado}
                      >
                        ♥ Añadir a deseados
                      </button>
                    </>
                  )}
                </section>
              )}
            </>
          )}

          {estaEnBiblioteca && (
            <section className="tarjeta seccion seccion-pequena">
              <p className="texto-apagado">
                Este juego está en tu biblioteca.{' '}
                <Link to="/biblioteca">Gestionarlo en Mi biblioteca →</Link>
              </p>
            </section>
          )}
        </aside>
      </div>

      <ConfirmModal
        abierto={modalCompra && Boolean(usuario && desglose)}
        titulo="Confirmar compra"
        textoConfirmar={`Pagar ${formatearEuros(desglose?.importe ?? 0)} con PayPal`}
        onCancelar={() => setModalCompra(false)}
        onConfirmar={confirmarCompra}
      >
        {desglose && (
          <>
            <p>
              Vas a comprar <strong>{juego.nombre}</strong> por{' '}
              <strong>{formatearEuros(desglose.importe)}</strong>.
            </p>
            <ul className="desglose">
              <li>
                <span>Precio de venta</span>
                <span>{formatearEuros(desglose.precioVenta)}</span>
              </li>
              {desglose.creditoAlquileres > 0 && (
                <li className="desglose-credito">
                  <span>Crédito por alquileres</span>
                  <span>−{formatearEuros(desglose.creditoAlquileres)}</span>
                </li>
              )}
              <li className="desglose-total">
                <span>Total</span>
                <span>{formatearEuros(desglose.importe)}</span>
              </li>
            </ul>
            <p className="texto-apagado">
              El pago se realizará mediante el servicio externo PayPal (simulado). Al comprar,
              el juego se eliminará de tu lista de deseados si estaba en ella.
            </p>
          </>
        )}
      </ConfirmModal>

      <ConfirmModal
        abierto={modalAlquiler && Boolean(usuario)}
        titulo="Confirmar alquiler"
        textoConfirmar={`Pagar ${formatearEuros(precioAlquiler(juego))} con PayPal`}
        onCancelar={() => setModalAlquiler(false)}
        onConfirmar={confirmarAlquiler}
      >
        <p>
          Vas a alquilar <strong>{juego.nombre}</strong> hasta el{' '}
          <strong>{fechaAlquiler ? formatearFecha(fechaLocalAISO(fechaAlquiler)) : '—'}</strong>{' '}
          por <strong>{formatearEuros(precioAlquiler(juego))}</strong>.
        </p>
        <p className="texto-apagado">
          El pago se realizará mediante PayPal (simulado). El juego se añadirá a tu biblioteca
          como alquilado y, si estaba en tu lista de deseados, seguirá estando en ella.
        </p>
      </ConfirmModal>

      <ConfirmModal
        abierto={modalExtension && Boolean(usuario && alquiladoActivo)}
        titulo="Confirmar extensión de alquiler"
        textoConfirmar={`Pagar ${formatearEuros(precioAlquiler(juego))} con PayPal`}
        onCancelar={() => setModalExtension(false)}
        onConfirmar={confirmarExtension}
      >
        {alquiladoActivo && (
          <>
            <p>
              Vas a extender el alquiler de <strong>{juego.nombre}</strong> hasta el{' '}
              <strong>{fechaExtension ? formatearFecha(fechaLocalAISO(fechaExtension)) : '—'}</strong>.
            </p>
            <label className="campo campo-compacto">
              <span>Nueva fecha de vencimiento</span>
              <input
                type="date"
                value={fechaExtension}
                min={fechaInputSiguienteDia(alquiladoActivo.fechaVencimiento)}
                onChange={(evento) => setFechaExtension(evento.target.value)}
              />
            </label>
            <ul className="desglose">
              <li>
                <span>Fecha de vencimiento actual</span>
                <span>{formatearFecha(alquiladoActivo.fechaVencimiento)}</span>
              </li>
              <li>
                <span>Nueva fecha de vencimiento</span>
                <span>{fechaExtension ? formatearFecha(fechaLocalAISO(fechaExtension)) : '—'}</span>
              </li>
              <li className="desglose-total">
                <span>Importe de la extensión</span>
                <span>{formatearEuros(precioAlquiler(juego))}</span>
              </li>
            </ul>
          </>
        )}
      </ConfirmModal>
    </div>
  );
}
