import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ETIQUETA_GENERO,
  type Deseado,
  type Juego,
} from '../../dominio/tipos';
import {
  formatearEuros,
  formatearFecha,
  precioVenta,
} from '../../dominio/reglas';
import { useApp } from '../../estado/AppContext';
import { PortadaJuego } from '../componentes/PortadaJuego';

interface EntradaDeseada {
  deseo: Deseado;
  juego: Juego;
}

export function DeseadosPage() {
  const { servicios, usuario, juegos, exito, error, recargar } = useApp();

  const entradas = useMemo<EntradaDeseada[]>(() => {
    if (!usuario) return [];
    return usuario.deseados
      .map((deseo) => {
        const juego = juegos.find((j) => j.id === deseo.idJuego);
        return juego ? { deseo, juego } : null;
      })
      .filter((entrada): entrada is EntradaDeseada => entrada !== null);
  }, [usuario, juegos]);

  if (!usuario) return null;

  const quitar = (idJuego: string) => {
    const res = servicios.biblioteca.desmarcarComoDeseado(usuario.id, idJuego);
    if (res.ok) {
      exito(res.mensaje);
      recargar();
    } else {
      error(res.mensaje);
    }
  };

  const conAlerta = entradas.filter(
    ({ deseo, juego }) =>
      deseo.aviso && precioVenta(juego) < deseo.precioReferencia - 0.001,
  ).length;

  return (
    <div className="pagina">
      <div className="pagina-cabecera">
        <div>
          <span className="sobrelinea">Lista de seguimiento</span>
          <h1>Mis juegos deseados</h1>
          <p>
            Los juegos que te interesan y tus avisos de bajada de precio. Puedes añadir o
            quitar juegos desde la ficha de cada juego.
          </p>
        </div>
        <Link to="/" className="boton boton-secundario">
          Explorar catálogo
        </Link>
      </div>

      {conAlerta > 0 && (
        <div className="banner-alerta" role="status">
          <span aria-hidden="true">🔔</span>
          <span>
            {conAlerta === 1
              ? '¡Un juego de tu lista ha bajado de precio!'
              : `¡${conAlerta} juegos de tu lista han bajado de precio!`}
          </span>
        </div>
      )}

      {entradas.length === 0 ? (
        <div className="estado-vacio">
          <span aria-hidden="true">♡</span>
          <h3>Tu lista de deseados está vacía</h3>
          <p>
            Marca como deseado cualquier juego desde su ficha para seguirle la pista y
            recibir avisos si baja de precio.
          </p>
          <Link to="/" className="boton boton-primario">
            Descubrir juegos
          </Link>
        </div>
      ) : (
        <div className="lista-deseados">
          {entradas.map(({ deseo, juego }) => {
            const precioActual = precioVenta(juego);
            const haBajado =
              deseo.aviso && precioActual < deseo.precioReferencia - 0.001;
            return (
              <article key={deseo.id} className="tarjeta deseo-card">
                <div className="deseo-portada">
                  <PortadaJuego juego={juego} compacta />
                </div>
                <div className="deseo-cuerpo">
                  <div className="deseo-cabecera">
                    <div>
                      <h3>
                        <Link to={`/juego/${juego.id}`}>{juego.nombre}</Link>
                      </h3>
                      <div className="etiquetas">
                        {juego.generos.slice(0, 2).map((g) => (
                          <span key={g} className="etiqueta">
                            {ETIQUETA_GENERO[g]}
                          </span>
                        ))}
                        <span className="etiqueta etiqueta-suave">
                          Añadido el {formatearFecha(deseo.fecha)}
                        </span>
                      </div>
                    </div>
                    <div className="deseo-precio">
                      {haBajado && (
                        <span className="precio-tachado">
                          {formatearEuros(deseo.precioReferencia)}
                        </span>
                      )}
                      <strong>{formatearEuros(precioActual)}</strong>
                    </div>
                  </div>

                  {deseo.aviso ? (
                    haBajado ? (
                      <p className="aviso aviso-alerta">
                        🔔 ¡Ha bajado de precio! Lo marcaste a{' '}
                        {formatearEuros(deseo.precioReferencia)} y ahora cuesta{' '}
                        {formatearEuros(precioActual)}.
                      </p>
                    ) : (
                      <p className="aviso aviso-info">
                        🔔 Aviso activado: te avisaremos si el precio baja de{' '}
                        {formatearEuros(deseo.precioReferencia)}.
                      </p>
                    )
                  ) : (
                    <p className="aviso aviso-info">
                      Sin aviso de bajada de precio (puedes volver a marcarlo para activarlo).
                    </p>
                  )}

                  <p className="deseo-descripcion">{juego.descripcion}</p>

                  <div className="juego-biblioteca-acciones">
                    <Link to={`/juego/${juego.id}`} className="boton boton-secundario boton-pequeno">
                      Ver ficha
                    </Link>
                    <button
                      type="button"
                      className="boton boton-fantasma boton-pequeno"
                      onClick={() => quitar(juego.id)}
                    >
                      Quitar de deseados
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
