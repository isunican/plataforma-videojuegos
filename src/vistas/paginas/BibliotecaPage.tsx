import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Alquilado, Juego, JuegoUsuario } from '../../dominio/tipos';
import {
  comprobarDevolver,
  comprobarValoracion,
  esJuegoUsuarioActivo,
  fechaInputFutura,
  fechaLocalAISO,
  formatearEuros,
  formatearFecha,
  MS_POR_DIA,
  precioAlquiler,
  valoracionDeJuego,
} from '../../dominio/reglas';
import { useApp } from '../../estado/AppContext';
import { ConfirmModal } from '../componentes/ConfirmModal';
import { Modal } from '../componentes/Modal';
import { PortadaJuego } from '../componentes/PortadaJuego';

interface EntradaBiblioteca {
  ju: JuegoUsuario;
  juego: Juego;
}

function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function fechaInputSiguienteDia(iso: string): string {
  const fecha = new Date(new Date(iso).getTime() + MS_POR_DIA);
  const offset = fecha.getTimezoneOffset();
  return new Date(fecha.getTime() - offset * 60 * 1000).toISOString().slice(0, 10);
}

export function BibliotecaPage() {
  const { servicios, usuario, juegos, exito, error, recargar } = useApp();

  const [textoBusqueda, setTextoBusqueda] = useState('');
  const [filtroTipo, setFiltroTipo] = useState<'todos' | 'comprado' | 'alquilado'>('todos');

  const [valorando, setValorando] = useState<EntradaBiblioteca | null>(null);
  const [voto, setVoto] = useState<boolean | null>(null);
  const [comentario, setComentario] = useState('');
  const [errorValoracion, setErrorValoracion] = useState('');

  const [extendiendo, setExtendiendo] = useState<EntradaBiblioteca | null>(null);
  const [fechaExtension, setFechaExtension] = useState(fechaInputFutura(14));
  const [devolviendo, setDevolviendo] = useState<EntradaBiblioteca | null>(null);

  const activas = useMemo<EntradaBiblioteca[]>(() => {
    if (!usuario) return [];
    return usuario.juegos
      .filter((ju) => esJuegoUsuarioActivo(ju))
      .map((ju) => {
        const juego = juegos.find((j) => j.id === ju.idJuego);
        return juego ? { ju, juego } : null;
      })
      .filter((entrada): entrada is EntradaBiblioteca => entrada !== null);
  }, [usuario, juegos]);

  const inactivas = useMemo<EntradaBiblioteca[]>(() => {
    if (!usuario) return [];
    return usuario.juegos
      .filter((ju) => !esJuegoUsuarioActivo(ju))
      .map((ju) => {
        const juego = juegos.find((j) => j.id === ju.idJuego);
        return juego ? { ju, juego } : null;
      })
      .filter((entrada): entrada is EntradaBiblioteca => entrada !== null);
  }, [usuario, juegos]);

  const filtradas = useMemo(() => {
    const consulta = normalizar(textoBusqueda);
    return activas.filter(({ ju, juego }) => {
      if (filtroTipo !== 'todos' && ju.tipo !== filtroTipo) return false;
      if (consulta && !normalizar(juego.nombre).includes(consulta)) return false;
      return true;
    });
  }, [activas, textoBusqueda, filtroTipo]);

  if (!usuario) return null;

  const instalar = (ju: JuegoUsuario) => {
    const res = servicios.bibliotecaUsuario.instalar(usuario.id, ju.id);
    if (res.ok) {
      exito(res.mensaje);
      recargar();
    } else {
      error(res.mensaje);
    }
  };

  const desinstalar = (ju: JuegoUsuario) => {
    const res = servicios.bibliotecaUsuario.desinstalar(usuario.id, ju.id);
    if (res.ok) {
      exito(res.mensaje);
      recargar();
    } else {
      error(res.mensaje);
    }
  };

  const jugar = (ju: JuegoUsuario) => {
    const res = servicios.bibliotecaUsuario.jugar(usuario.id, ju.id);
    if (res.ok) {
      exito(res.mensaje);
      recargar();
    } else {
      error(res.mensaje);
    }
  };

  const abrirValoracion = (entrada: EntradaBiblioteca) => {
    setVoto(null);
    setComentario('');
    setErrorValoracion('');
    setValorando(entrada);
  };

  const guardarValoracion = () => {
    if (!valorando) return;
    if (voto === null) {
      setErrorValoracion('Selecciona si tu valoración es positiva o negativa.');
      return;
    }
    const res = servicios.biblioteca.realizarValoracion(
      usuario.id,
      valorando.ju.idJuego,
      voto,
      comentario,
    );
    if (res.ok) {
      exito(res.mensaje);
      setValorando(null);
      recargar();
    } else {
      setErrorValoracion(res.mensaje);
    }
  };

  const abrirExtension = (entrada: EntradaBiblioteca) => {
    if (entrada.ju.tipo !== 'alquilado') return;
    setFechaExtension(fechaInputSiguienteDia(entrada.ju.fechaVencimiento));
    setExtendiendo(entrada);
  };

  const confirmarExtension = () => {
    if (!extendiendo) return;
    if (!fechaExtension) {
      error('Selecciona la nueva fecha de vencimiento.');
      return;
    }
    const res = servicios.bibliotecaUsuario.extenderAlquiler(
      usuario.id,
      extendiendo.ju.id,
      fechaLocalAISO(fechaExtension),
    );
    if (res.ok) {
      exito(res.mensaje);
      setExtendiendo(null);
      recargar();
    } else {
      error(res.mensaje);
    }
  };

  const pulsarDevolver = (entrada: EntradaBiblioteca) => {
    const comprobacion = comprobarDevolver(usuario, entrada.ju);
    if (!comprobacion.puede) {
      error(`No es posible realizar la devolución: ${comprobacion.motivos.join(' ')}`);
      return;
    }
    setDevolviendo(entrada);
  };

  const confirmarDevolucion = () => {
    if (!devolviendo) return;
    const res = servicios.bibliotecaUsuario.devolverJuego(usuario.id, devolviendo.ju.id);
    if (res.ok) {
      exito(res.mensaje);
      setDevolviendo(null);
      recargar();
    } else {
      error(res.mensaje);
    }
  };

  return (
    <div className="pagina">
      <div className="pagina-cabecera">
        <div>
          <span className="sobrelinea">Biblioteca personal</span>
          <h1>Mi biblioteca</h1>
          <p>
            Gestiona tus juegos comprados y alquilados: instálalos, juega, valóralos o
            devuélvelos.
          </p>
        </div>
        <Link to="/" className="boton boton-secundario">
          Explorar catálogo
        </Link>
      </div>

      <div className="panel-filtros">
        <div className="buscador">
          <span className="buscador-icono" aria-hidden="true">
            ⌕
          </span>
          <input
            type="search"
            value={textoBusqueda}
            onChange={(evento) => setTextoBusqueda(evento.target.value)}
            placeholder="Buscar juego en mi biblioteca…"
            aria-label="Buscar juego en mi biblioteca"
          />
        </div>
        <label className="filtro">
          <span>Mostrar</span>
          <select
            value={filtroTipo}
            onChange={(evento) =>
              setFiltroTipo(evento.target.value as 'todos' | 'comprado' | 'alquilado')
            }
          >
            <option value="todos">Todos</option>
            <option value="comprado">Comprados</option>
            <option value="alquilado">Alquilados</option>
          </select>
        </label>
        <span className="contador-resultados">
          {filtradas.length} de {activas.length} juegos activos
        </span>
      </div>

      {filtradas.length === 0 ? (
        <div className="estado-vacio">
          <span aria-hidden="true">📚</span>
          <h3>
            {activas.length === 0
              ? 'Tu biblioteca está vacía'
              : 'No hay juegos que coincidan con el filtro'}
          </h3>
          <p>
            {activas.length === 0
              ? 'Explora el catálogo para comprar o alquilar tu primer juego.'
              : 'Prueba con otro texto de búsqueda o cambia el filtro.'}
          </p>
          {activas.length === 0 && (
            <Link to="/" className="boton boton-primario">
              Ir al catálogo
            </Link>
          )}
        </div>
      ) : (
        <div className="lista-biblioteca">
          {filtradas.map((entrada) => {
            const { ju, juego } = entrada;
            const valoracion = valoracionDeJuego(usuario, juego.id);
            const comprobacionValoracion = comprobarValoracion(usuario, juego.id);
            const comprobacionDevolucion =
              ju.tipo === 'comprado' ? comprobarDevolver(usuario, ju) : null;

            return (
              <article key={ju.id} className="tarjeta juego-biblioteca">
                <div className="juego-biblioteca-portada">
                  <PortadaJuego juego={juego} compacta />
                </div>

                <div className="juego-biblioteca-cuerpo">
                  <div className="juego-biblioteca-cabecera">
                    <div>
                      <h3>
                        <Link to={`/juego/${juego.id}`}>{juego.nombre}</Link>
                      </h3>
                      <div className="etiquetas">
                        <span
                          className={`insignia-tipo ${
                            ju.tipo === 'comprado'
                              ? 'insignia-comprado'
                              : 'insignia-alquilado'
                          }`}
                        >
                          {ju.tipo === 'comprado' ? 'Comprado' : 'Alquilado'}
                        </span>
                        <span className={`insignia-instalado ${ju.instalado ? '' : 'apagada'}`}>
                          {ju.instalado ? 'Instalado' : 'No instalado'}
                        </span>
                        {valoracion && (
                          <span
                            className={`insignia-voto ${
                              valoracion.voto
                                ? 'insignia-voto-positiva'
                                : 'insignia-voto-negativa'
                            }`}
                          >
                            {valoracion.voto ? '👍 Valorado positivo' : '👎 Valorado negativo'}
                          </span>
                        )}
                      </div>
                    </div>
                    <Link to={`/juego/${juego.id}`} className="boton boton-fantasma boton-pequeno">
                      Ver ficha
                    </Link>
                  </div>

                  <div className="juego-biblioteca-datos">
                    {ju.tipo === 'comprado' ? (
                      <>
                        <span>
                          Comprado el <strong>{formatearFecha(ju.fecha)}</strong>
                        </span>
                        <span>
                          Precio: <strong>{formatearEuros(ju.precio)}</strong>
                        </span>
                        <span>
                          Horas jugadas: <strong>{ju.horasJugadas} h</strong>
                        </span>
                      </>
                    ) : (
                      <>
                        <span>
                          Alquilado el <strong>{formatearFecha(ju.fecha)}</strong>
                        </span>
                        <span>
                          Vence el <strong>{formatearFecha(ju.fechaVencimiento)}</strong>
                        </span>
                        <span>
                          Último alquiler: <strong>{formatearEuros(ju.precio)}</strong>
                        </span>
                        <span>
                          Acumulado: <strong>{formatearEuros(ju.importeAcumulado)}</strong>
                        </span>
                        <span>
                          Veces alquilado: <strong>{ju.vecesAlquilado}</strong>
                        </span>
                        <span>
                          Horas jugadas: <strong>{ju.horasJugadas} h</strong>
                        </span>
                      </>
                    )}
                  </div>

                  <div className="juego-biblioteca-acciones">
                    {ju.instalado ? (
                      <button
                        type="button"
                        className="boton boton-fantasma boton-pequeno"
                        onClick={() => desinstalar(ju)}
                      >
                        Desinstalar
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="boton boton-secundario boton-pequeno"
                        onClick={() => instalar(ju)}
                      >
                        Instalar
                      </button>
                    )}
                    <button
                      type="button"
                      className="boton boton-secundario boton-pequeno"
                      onClick={() => jugar(ju)}
                      disabled={!ju.instalado}
                      title={!ju.instalado ? 'Instala el juego para poder jugar' : undefined}
                    >
                      ▶ Jugar 1 h
                    </button>

                    {ju.tipo === 'comprado' &&
                      (valoracion ? null : comprobacionValoracion.puede ? (
                        <button
                          type="button"
                          className="boton boton-secundario boton-pequeno"
                          onClick={() => abrirValoracion(entrada)}
                        >
                          ★ Valorar
                        </button>
                      ) : (
                        <span className="nota-requisito" title={comprobacionValoracion.motivos.join(' ')}>
                          {comprobacionValoracion.motivos[0] ?? 'No se puede valorar todavía'}
                        </span>
                      ))}

                    {ju.tipo === 'alquilado' && (
                      <button
                        type="button"
                        className="boton boton-secundario boton-pequeno"
                        onClick={() => abrirExtension(entrada)}
                      >
                        Extender alquiler
                      </button>
                    )}

                    {ju.tipo === 'comprado' && (
                      <button
                        type="button"
                        className="boton boton-peligro-suave boton-pequeno"
                        onClick={() => pulsarDevolver(entrada)}
                        title={
                          comprobacionDevolucion && !comprobacionDevolucion.puede
                            ? comprobacionDevolucion.motivos.join(' ')
                            : 'Devolver juego y recibir el importe por PayPal'
                        }
                      >
                        Devolver
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {inactivas.length > 0 && (
        <section className="tarjeta seccion historial">
          <div className="seccion-cabecera">
            <h2>Historial</h2>
            <span className="seccion-subtitulo">Juegos que ya no están disponibles en tu biblioteca</span>
          </div>
          <ul className="historial-lista">
            {inactivas.map(({ ju, juego }) => (
              <li key={ju.id}>
                <span>{juego.nombre}</span>
                <span className="etiqueta etiqueta-suave">
                  {ju.tipo === 'comprado'
                    ? 'Compra devuelta'
                    : `Alquiler vencido el ${formatearFecha(ju.fechaVencimiento)}`}
                </span>
                <Link to={`/juego/${juego.id}`} className="boton boton-fantasma boton-pequeno">
                  Ver ficha
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Modal
        abierto={Boolean(valorando)}
        titulo={valorando ? `Valorar ${valorando.juego.nombre}` : 'Valorar juego'}
        onCerrar={() => setValorando(null)}
        pie={
          <>
            <button
              type="button"
              className="boton boton-secundario"
              onClick={() => setValorando(null)}
            >
              Cancelar
            </button>
            <button type="button" className="boton boton-primario" onClick={guardarValoracion}>
              Guardar valoración
            </button>
          </>
        }
      >
        <p className="texto-apagado">
          Elige un voto y, si quieres, añade un comentario. Solo puedes valorar una vez cada
          juego comprado que hayas instalado y jugado.
        </p>

        <fieldset className="grupo-votos">
          <legend>Tu valoración</legend>
          <label className={`opcion-voto ${voto === true ? 'opcion-voto-activa' : ''}`}>
            <input
              type="radio"
              name="voto"
              checked={voto === true}
              onChange={() => setVoto(true)}
            />
            <span aria-hidden="true">👍</span>
            <span>
              <strong>Positiva</strong>
              <small>Me ha gustado</small>
            </span>
          </label>
          <label className={`opcion-voto ${voto === false ? 'opcion-voto-activa' : ''}`}>
            <input
              type="radio"
              name="voto"
              checked={voto === false}
              onChange={() => setVoto(false)}
            />
            <span aria-hidden="true">👎</span>
            <span>
              <strong>Negativa</strong>
              <small>No me ha gustado</small>
            </span>
          </label>
        </fieldset>

        <label className="campo">
          <span>Comentario (opcional)</span>
          <textarea
            rows={4}
            maxLength={500}
            value={comentario}
            onChange={(evento) => setComentario(evento.target.value)}
            placeholder="Cuenta tu experiencia con el juego…"
          />
        </label>

        {errorValoracion && (
          <p className="mensaje-error" role="alert">
            {errorValoracion}
          </p>
        )}
      </Modal>

      <ConfirmModal
        abierto={Boolean(extendiendo)}
        titulo="Extender alquiler"
        textoConfirmar={
          extendiendo
            ? `Pagar ${formatearEuros(precioAlquiler(extendiendo.juego))} con PayPal`
            : 'Pagar con PayPal'
        }
        onCancelar={() => setExtendiendo(null)}
        onConfirmar={confirmarExtension}
      >
        {extendiendo && extendiendo.ju.tipo === 'alquilado' && (
          <>
            <p>
              Extiende el alquiler de <strong>{extendiendo.juego.nombre}</strong>. El precio
              de la extensión es <strong>{formatearEuros(precioAlquiler(extendiendo.juego))}</strong>.
            </p>
            <label className="campo campo-compacto">
              <span>Nueva fecha de vencimiento</span>
              <input
                type="date"
                value={fechaExtension}
                min={fechaInputSiguienteDia(extendiendo.ju.fechaVencimiento)}
                onChange={(evento) => setFechaExtension(evento.target.value)}
              />
            </label>
            <p className="texto-apagado">
              Vencimiento actual: {(extendiendo.ju as Alquilado).fechaVencimiento
                ? formatearFecha((extendiendo.ju as Alquilado).fechaVencimiento)
                : '—'}
            </p>
          </>
        )}
      </ConfirmModal>

      <ConfirmModal
        abierto={Boolean(devolviendo)}
        titulo="Confirmar devolución"
        textoConfirmar={
          devolviendo ? `Recibir ${formatearEuros(devolviendo.ju.precio)} por PayPal` : 'Confirmar'
        }
        onCancelar={() => setDevolviendo(null)}
        onConfirmar={confirmarDevolucion}
      >
        {devolviendo && (
          <>
            <p>
              Vas a devolver <strong>{devolviendo.juego.nombre}</strong>. Se te reembolsará el
              importe de compra de <strong>{formatearEuros(devolviendo.ju.precio)}</strong>{' '}
              mediante PayPal (simulado).
            </p>
            <p className="texto-apagado">
              El juego dejará de estar disponible en tu biblioteca y quedará marcado como
              devuelto previamente.
            </p>
          </>
        )}
      </ConfirmModal>
    </div>
  );
}
