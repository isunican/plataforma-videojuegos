import { useMemo, useState } from 'react';
import { formatearEuros, limitar, precioVenta, redondear } from '../../../dominio/reglas';
import { useApp } from '../../../estado/AppContext';
import { PortadaJuego } from '../../componentes/PortadaJuego';

export function AdminDescuentos() {
  const { servicios, juegos, exito, error, recargar } = useApp();
  const [seleccion, setSeleccion] = useState<string[]>([]);
  const [descuento, setDescuento] = useState(10);

  const seleccionValida = useMemo(
    () => seleccion.filter((id) => juegos.some((juego) => juego.id === id)),
    [seleccion, juegos],
  );

  const todosSeleccionados =
    juegos.length > 0 && seleccionValida.length === juegos.length;

  const alternar = (id: string) => {
    setSeleccion((previa) =>
      previa.includes(id) ? previa.filter((x) => x !== id) : [...previa, id],
    );
  };

  const seleccionarTodos = () => {
    setSeleccion(juegos.map((juego) => juego.id));
  };

  const quitarSeleccion = () => setSeleccion([]);

  const aplicar = () => {
    const res = servicios.administracion.configurarDescuentos(seleccionValida, descuento);
    if (res.ok) {
      exito(res.mensaje);
      recargar();
    } else {
      error(res.mensaje);
    }
  };

  const descuentoValido = Number.isFinite(descuento) && descuento >= 0 && descuento <= 100;

  return (
    <div className="admin-seccion">
      <section className="tarjeta seccion">
        <div className="seccion-cabecera">
          <h2>Configurar descuentos</h2>
          <span className="seccion-subtitulo">
            Aplica un mismo descuento a varios juegos a la vez
          </span>
        </div>
        <p className="texto-apagado">
          Selecciona los juegos y el porcentaje de descuento. El nuevo precio se aplicará
          tanto a la venta como al alquiler y se mostrará a los usuarios con aviso en su lista
          de deseados.
        </p>

        <div className="descuento-controles">
          <label className="campo campo-descuento">
            <span>Descuento a aplicar (%)</span>
            <input
              type="number"
              min="0"
              max="100"
              step="1"
              value={descuento}
              onChange={(evento) => setDescuento(Number(evento.target.value))}
            />
          </label>
          <div className="descuento-botones">
            <button
              type="button"
              className="boton boton-secundario boton-pequeno"
              onClick={seleccionarTodos}
              disabled={todosSeleccionados}
            >
              Seleccionar todos
            </button>
            <button
              type="button"
              className="boton boton-fantasma boton-pequeno"
              onClick={quitarSeleccion}
              disabled={seleccionValida.length === 0}
            >
              Quitar selección
            </button>
            <button
              type="button"
              className="boton boton-primario"
              onClick={aplicar}
              disabled={seleccionValida.length === 0 || !descuentoValido}
            >
              Aplicar {descuentoValido ? `${descuento}%` : '—'} a {seleccionValida.length}{' '}
              {seleccionValida.length === 1 ? 'juego' : 'juegos'}
            </button>
          </div>
        </div>
      </section>

      <div className="tabla-envoltorio">
        <table className="tabla">
          <thead>
            <tr>
              <th aria-label="Seleccionar" />
              <th>Juego</th>
              <th>Precio venta actual</th>
              <th>Descuento actual</th>
              <th>Nuevo precio de venta</th>
            </tr>
          </thead>
          <tbody>
            {juegos.map((juego) => {
              const seleccionado = seleccionValida.includes(juego.id);
              const nuevoDescuento = descuentoValido ? limitar(descuento, 0, 100) : juego.descuento;
              const nuevoPrecio = redondear(
                juego.precioBaseVenta * (1 - nuevoDescuento / 100),
              );
              return (
                <tr key={juego.id} className={seleccionado ? 'fila-seleccionada' : ''}>
                  <td>
                    <input
                      type="checkbox"
                      checked={seleccionado}
                      onChange={() => alternar(juego.id)}
                      aria-label={`Seleccionar ${juego.nombre}`}
                    />
                  </td>
                  <td>
                    <div className="tabla-juego">
                      <div className="tabla-portada">
                        <PortadaJuego juego={juego} compacta />
                      </div>
                      <div>
                        <strong>{juego.nombre}</strong>
                        <small>Precio base: {formatearEuros(juego.precioBaseVenta)}</small>
                      </div>
                    </div>
                  </td>
                  <td>
                    <strong>{formatearEuros(precioVenta(juego))}</strong>
                  </td>
                  <td>
                    {juego.descuento > 0 ? (
                      <span className="insignia-descuento insignia-estatica">
                        {`-${juego.descuento}%`}
                      </span>
                    ) : (
                      <span className="texto-apagado">Sin descuento</span>
                    )}
                  </td>
                  <td>
                    <strong className={nuevoPrecio < precioVenta(juego) ? 'precio-bajada' : ''}>
                      {formatearEuros(nuevoPrecio)}
                    </strong>
                    {descuentoValido && nuevoDescuento !== juego.descuento && (
                      <small className="texto-apagado"> con {`-${nuevoDescuento}%`}</small>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
