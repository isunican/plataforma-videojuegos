import { useMemo, useState, type FormEvent } from 'react';
import {
  ETIQUETA_GENERO,
  ETIQUETA_PLATAFORMA,
  GENEROS,
  PLATAFORMAS,
  type DatosJuego,
  type Juego,
  type TipoGenero,
  type TipoPlataforma,
} from '../../../dominio/tipos';
import { formatearEuros, precioAlquiler, precioVenta } from '../../../dominio/reglas';
import { useApp } from '../../../estado/AppContext';
import { ConfirmModal } from '../../componentes/ConfirmModal';
import { Modal } from '../../componentes/Modal';
import { PortadaJuego } from '../../componentes/PortadaJuego';

type FormularioAbierto = { modo: 'crear' } | { modo: 'editar'; juego: Juego } | null;

function datosVacios(): DatosJuego {
  return {
    nombre: '',
    descripcion: '',
    precioBaseVenta: 19.99,
    precioBaseAlquiler: 3.99,
    descuento: 0,
    generos: [],
    plataformas: ['windows'],
    capturas: 3,
    videos: 1,
  };
}

export function AdminJuegos() {
  const { servicios, juegos, exito, error, recargar } = useApp();

  const [texto, setTexto] = useState('');
  const [formulario, setFormulario] = useState<FormularioAbierto>(null);
  const [datos, setDatos] = useState<DatosJuego>(datosVacios);
  const [errorFormulario, setErrorFormulario] = useState('');
  const [eliminando, setEliminando] = useState<Juego | null>(null);

  const resultados = useMemo(
    () => servicios.administracion.buscarJuegoAvanzada(texto),
    [servicios, texto, juegos],
  );

  const abrirCrear = () => {
    setDatos(datosVacios());
    setErrorFormulario('');
    setFormulario({ modo: 'crear' });
  };

  const abrirEditar = (juego: Juego) => {
    setDatos({
      nombre: juego.nombre,
      descripcion: juego.descripcion,
      precioBaseVenta: juego.precioBaseVenta,
      precioBaseAlquiler: juego.precioBaseAlquiler,
      descuento: juego.descuento,
      generos: [...juego.generos],
      plataformas: [...juego.plataformas],
      capturas: juego.capturas.length,
      videos: juego.videos.length,
    });
    setErrorFormulario('');
    setFormulario({ modo: 'editar', juego });
  };

  const cerrarFormulario = () => {
    setFormulario(null);
    setErrorFormulario('');
  };

  const enviar = (evento: FormEvent) => {
    evento.preventDefault();
    if (!formulario) return;

    const res =
      formulario.modo === 'crear'
        ? servicios.administracion.crearJuego(datos)
        : servicios.administracion.modificarJuego(formulario.juego.id, datos);

    if (res.ok) {
      exito(res.mensaje);
      cerrarFormulario();
      recargar();
    } else {
      setErrorFormulario(res.mensaje);
    }
  };

  const confirmarEliminar = () => {
    if (!eliminando) return;
    const res = servicios.administracion.eliminarJuego(eliminando.id);
    if (res.ok) {
      exito(res.mensaje);
      setEliminando(null);
      recargar();
    } else {
      error(res.mensaje);
    }
  };

  const alternarGenero = (genero: TipoGenero) => {
    setDatos((previo) => ({
      ...previo,
      generos: previo.generos.includes(genero)
        ? previo.generos.filter((g) => g !== genero)
        : [...previo.generos, genero],
    }));
  };

  const alternarPlataforma = (plataforma: TipoPlataforma) => {
    setDatos((previo) => ({
      ...previo,
      plataformas: previo.plataformas.includes(plataforma)
        ? previo.plataformas.filter((p) => p !== plataforma)
        : [...previo.plataformas, plataforma],
    }));
  };

  return (
    <div className="admin-seccion">
      <div className="admin-barra">
        <div className="buscador buscador-ancho">
          <span className="buscador-icono" aria-hidden="true">
            ⌕
          </span>
          <input
            type="search"
            value={texto}
            onChange={(evento) => setTexto(evento.target.value)}
            placeholder="Buscar juego avanzada: título, género, plataforma, precio…"
            aria-label="Buscar juego avanzada"
          />
        </div>
        <button type="button" className="boton boton-primario" onClick={abrirCrear}>
          ＋ Nuevo juego
        </button>
      </div>

      <p className="texto-apagado admin-contador">
        {resultados.length} de {juegos.length} juegos
        {texto.trim() && (
          <>
            {' '}
            · búsqueda avanzada: <strong>{texto}</strong>
          </>
        )}
      </p>

      <div className="tabla-envoltorio">
        <table className="tabla">
          <thead>
            <tr>
              <th>Juego</th>
              <th>Géneros y plataformas</th>
              <th>Precios</th>
              <th>Descuento</th>
              <th aria-label="Acciones" />
            </tr>
          </thead>
          <tbody>
            {resultados.length === 0 ? (
              <tr>
                <td colSpan={5} className="tabla-vacia">
                  No hay juegos que coincidan con la búsqueda avanzada.
                </td>
              </tr>
            ) : (
              resultados.map((juego) => (
                <tr key={juego.id}>
                  <td>
                    <div className="tabla-juego">
                      <div className="tabla-portada">
                        <PortadaJuego juego={juego} compacta />
                      </div>
                      <div>
                        <strong>{juego.nombre}</strong>
                        <small>
                          {juego.id} · {juego.capturas.length} capturas · {juego.videos.length}{' '}
                          vídeos
                        </small>
                      </div>
                    </div>
                  </td>
                  <td>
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
                  </td>
                  <td>
                    <div className="tabla-precios">
                      <span>
                        Venta: <strong>{formatearEuros(precioVenta(juego))}</strong>
                      </span>
                      <span>
                        Alquiler: <strong>{formatearEuros(precioAlquiler(juego))}</strong>
                      </span>
                    </div>
                  </td>
                  <td>
                    {juego.descuento > 0 ? (
                      <span className="insignia-descuento insignia-estatica">
                        {`-${juego.descuento}%`}
                      </span>
                    ) : (
                      <span className="texto-apagado">—</span>
                    )}
                  </td>
                  <td>
                    <div className="tabla-acciones">
                      <button
                        type="button"
                        className="boton boton-fantasma boton-pequeno"
                        onClick={() => abrirEditar(juego)}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        className="boton boton-peligro-suave boton-pequeno"
                        onClick={() => setEliminando(juego)}
                      >
                        Borrar
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal
        abierto={Boolean(formulario)}
        titulo={
          formulario?.modo === 'editar' ? `Editar ${formulario.juego.nombre}` : 'Crear juego'
        }
        onCerrar={cerrarFormulario}
        ancho="ancho"
        pie={
          <>
            <button type="button" className="boton boton-secundario" onClick={cerrarFormulario}>
              Cancelar
            </button>
            <button type="submit" form="formulario-juego" className="boton boton-primario">
              {formulario?.modo === 'editar' ? 'Guardar cambios' : 'Crear juego'}
            </button>
          </>
        }
      >
        <form id="formulario-juego" className="formulario" onSubmit={enviar} noValidate>
          <label className="campo">
            <span>Nombre *</span>
            <input
              type="text"
              value={datos.nombre}
              onChange={(evento) => setDatos({ ...datos, nombre: evento.target.value })}
              placeholder="Nombre del juego"
              required
            />
          </label>

          <label className="campo">
            <span>Descripción *</span>
            <textarea
              rows={3}
              value={datos.descripcion}
              onChange={(evento) => setDatos({ ...datos, descripcion: evento.target.value })}
              placeholder="Descripción del juego"
              required
            />
          </label>

          <div className="formulario-columnas">
            <label className="campo">
              <span>Precio base de venta (€) *</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={datos.precioBaseVenta}
                onChange={(evento) =>
                  setDatos({ ...datos, precioBaseVenta: Number(evento.target.value) })
                }
                required
              />
            </label>
            <label className="campo">
              <span>Precio base de alquiler (€) *</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={datos.precioBaseAlquiler}
                onChange={(evento) =>
                  setDatos({ ...datos, precioBaseAlquiler: Number(evento.target.value) })
                }
                required
              />
            </label>
            <label className="campo">
              <span>Descuento actual (%)</span>
              <input
                type="number"
                min="0"
                max="100"
                step="1"
                value={datos.descuento}
                onChange={(evento) =>
                  setDatos({ ...datos, descuento: Number(evento.target.value) })
                }
              />
            </label>
          </div>

          <fieldset className="grupo-checkboxes">
            <legend>Géneros *</legend>
            <div className="rejilla-checkboxes">
              {GENEROS.map((genero) => (
                <label key={genero} className="checkbox-linea">
                  <input
                    type="checkbox"
                    checked={datos.generos.includes(genero)}
                    onChange={() => alternarGenero(genero)}
                  />
                  <span>{ETIQUETA_GENERO[genero]}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="grupo-checkboxes">
            <legend>Plataformas *</legend>
            <div className="rejilla-checkboxes">
              {PLATAFORMAS.map((plataforma) => (
                <label key={plataforma} className="checkbox-linea">
                  <input
                    type="checkbox"
                    checked={datos.plataformas.includes(plataforma)}
                    onChange={() => alternarPlataforma(plataforma)}
                  />
                  <span>{ETIQUETA_PLATAFORMA[plataforma]}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="formulario-columnas">
            <label className="campo">
              <span>Número de capturas</span>
              <input
                type="number"
                min="0"
                step="1"
                value={datos.capturas}
                onChange={(evento) =>
                  setDatos({ ...datos, capturas: Number(evento.target.value) })
                }
              />
            </label>
            <label className="campo">
              <span>Número de vídeos</span>
              <input
                type="number"
                min="0"
                step="1"
                value={datos.videos}
                onChange={(evento) =>
                  setDatos({ ...datos, videos: Number(evento.target.value) })
                }
              />
            </label>
          </div>

          {errorFormulario && (
            <p className="mensaje-error" role="alert">
              {errorFormulario}
            </p>
          )}
        </form>
      </Modal>

      <ConfirmModal
        abierto={Boolean(eliminando)}
        titulo="Borrar juego"
        peligro
        textoConfirmar="Borrar juego definitivamente"
        onCancelar={() => setEliminando(null)}
        onConfirmar={confirmarEliminar}
      >
        {eliminando && (
          <>
            <p>
              ¿Seguro que quieres borrar <strong>{eliminando.nombre}</strong> de la biblioteca
              global?
            </p>
            <p className="texto-apagado">
              También se eliminarán sus referencias en las bibliotecas, listas de deseados y
              valoraciones de los usuarios.
            </p>
          </>
        )}
      </ConfirmModal>
    </div>
  );
}
