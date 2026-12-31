import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ETIQUETA_GENERO,
  ETIQUETA_PLATAFORMA,
  GENEROS,
  PLATAFORMAS,
  type Juego,
  type TipoGenero,
  type TipoPlataforma,
} from '../../dominio/tipos';
import {
  deseoDeJuego,
  formatearEuros,
  obtenerActivoDeJuego,
  precioAlquiler,
  precioVenta,
  tieneDescuento,
} from '../../dominio/reglas';
import { useApp } from '../../estado/AppContext';
import { PortadaJuego } from '../componentes/PortadaJuego';

type FiltroGenero = 'todos' | TipoGenero;
type FiltroPlataforma = 'todas' | TipoPlataforma;

export function CatalogoPage() {
  const { servicios, juegos, usuario } = useApp();
  const [texto, setTexto] = useState('');
  const [genero, setGenero] = useState<FiltroGenero>('todos');
  const [plataforma, setPlataforma] = useState<FiltroPlataforma>('todas');

  const resultados = useMemo(() => {
    let lista: Juego[];
    if (texto.trim()) {
      lista = servicios.busqueda.buscarJuegoPorTitulo(texto);
      if (genero !== 'todos') {
        lista = lista.filter((juego) => juego.generos.includes(genero));
      }
    } else if (genero !== 'todos') {
      lista = servicios.busqueda.buscarJuegoPorGenero(genero);
    } else {
      lista = servicios.busqueda.listarJuegos();
    }

    if (plataforma !== 'todas') {
      lista = lista.filter((juego) => juego.plataformas.includes(plataforma));
    }
    return lista;
  }, [servicios, juegos, texto, genero, plataforma]);

  const hayFiltros = texto.trim() !== '' || genero !== 'todos' || plataforma !== 'todas';

  const limpiarFiltros = () => {
    setTexto('');
    setGenero('todos');
    setPlataforma('todas');
  };

  return (
    <div className="pagina">
      <section className="hero">
        <div className="hero-contenido">
          <span className="sobrelinea">Biblioteca global</span>
          <h1>
            Encuentra tu próxima <span className="texto-degradado">obsesión</span>
          </h1>
          <p>
            Explora el catálogo, compara precios de venta y alquiler y descubre las
            valoraciones de la comunidad. Puedes buscar por título o filtrar por género y
            plataforma.
          </p>
          {!usuario ? (
            <div className="hero-acciones">
              <Link to="/login" className="boton boton-primario">
                Iniciar sesión
              </Link>
              <Link to="/registro" className="boton boton-secundario">
                Crear cuenta
              </Link>
              <span className="hero-nota">Como anónimo puedes buscar y ver fichas.</span>
            </div>
          ) : (
            <div className="hero-acciones">
              <Link to="/biblioteca" className="boton boton-primario">
                Ir a mi biblioteca
              </Link>
              <span className="hero-nota">
                {juegos.length} juegos disponibles en el catálogo
              </span>
            </div>
          )}
        </div>
      </section>

      <section className="panel-filtros" aria-label="Filtros de búsqueda">
        <div className="buscador">
          <span className="buscador-icono" aria-hidden="true">
            ⌕
          </span>
          <input
            type="search"
            value={texto}
            onChange={(evento) => setTexto(evento.target.value)}
            placeholder="Buscar juego por título…"
            aria-label="Buscar juego por título"
          />
        </div>

        <label className="filtro">
          <span>Género</span>
          <select
            value={genero}
            onChange={(evento) => setGenero(evento.target.value as FiltroGenero)}
          >
            <option value="todos">Todos los géneros</option>
            {GENEROS.map((g) => (
              <option key={g} value={g}>
                {ETIQUETA_GENERO[g]}
              </option>
            ))}
          </select>
        </label>

        <label className="filtro">
          <span>Plataforma</span>
          <select
            value={plataforma}
            onChange={(evento) => setPlataforma(evento.target.value as FiltroPlataforma)}
          >
            <option value="todas">Todas las plataformas</option>
            {PLATAFORMAS.map((p) => (
              <option key={p} value={p}>
                {ETIQUETA_PLATAFORMA[p]}
              </option>
            ))}
          </select>
        </label>

        {hayFiltros && (
          <button type="button" className="boton boton-fantasma boton-pequeno" onClick={limpiarFiltros}>
            Limpiar filtros
          </button>
        )}
      </section>

      <div className="resultado-cabecera">
        <h2>
          {resultados.length} {resultados.length === 1 ? 'juego' : 'juegos'}
        </h2>
        {hayFiltros && <span>Resultados filtrados</span>}
      </div>

      {resultados.length === 0 ? (
        <div className="estado-vacio">
          <span aria-hidden="true">🎮</span>
          <h3>No hay juegos que coincidan con la búsqueda</h3>
          <p>Prueba con otro título o elimina algún filtro.</p>
          <button type="button" className="boton boton-secundario" onClick={limpiarFiltros}>
            Limpiar filtros
          </button>
        </div>
      ) : (
        <div className="rejilla-juegos">
          {resultados.map((juego) => {
            const activo = usuario ? obtenerActivoDeJuego(usuario, juego.id) : undefined;
            const deseado = usuario ? deseoDeJuego(usuario, juego.id) : undefined;
            return (
              <article key={juego.id} className="tarjeta-juego">
                <Link to={`/juego/${juego.id}`} className="tarjeta-portada" aria-label="Ver detalle del juego">
                  <PortadaJuego juego={juego} />
                  {tieneDescuento(juego) && (
                    <span className="insignia-descuento">{`-${juego.descuento}%`}</span>
                  )}
                  {activo && (
                    <span className="insignia-biblioteca">
                      {activo.tipo === 'comprado' ? 'Comprado' : 'Alquilado'}
                    </span>
                  )}
                </Link>

                <div className="tarjeta-cuerpo">
                  <div className="tarjeta-titulo-fila">
                    <h3>
                      <Link to={`/juego/${juego.id}`}>{juego.nombre}</Link>
                    </h3>
                    {deseado && (
                      <span
                        className="insignia-deseado"
                        title={deseado.aviso ? 'En deseados con aviso de precio' : 'En deseados'}
                      >
                        ♥
                      </span>
                    )}
                  </div>

                  <div className="etiquetas">
                    {juego.generos.slice(0, 2).map((g) => (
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

                  <p className="tarjeta-descripcion">{juego.descripcion}</p>

                  <div className="tarjeta-precios">
                    <div>
                      <span className="precio-etiqueta">Compra</span>
                      <div className="precio-fila">
                        {tieneDescuento(juego) && (
                          <span className="precio-tachado">
                            {formatearEuros(juego.precioBaseVenta)}
                          </span>
                        )}
                        <strong className="precio-principal">
                          {formatearEuros(precioVenta(juego))}
                        </strong>
                      </div>
                    </div>
                    <div>
                      <span className="precio-etiqueta">Alquiler</span>
                      <strong className="precio-alquiler">
                        {formatearEuros(precioAlquiler(juego))}
                      </strong>
                    </div>
                  </div>

                  <Link to={`/juego/${juego.id}`} className="boton boton-secundario boton-bloque">
                    Ver detalle
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
