import { useMemo } from 'react';
import { formatearEuros } from '../../../dominio/reglas';
import { useApp } from '../../../estado/AppContext';
import { PortadaJuego } from '../../componentes/PortadaJuego';

export function AdminEstadisticas() {
  const { servicios, juegos } = useApp();

  const global = useMemo(
    () => servicios.administracion.verEstadisticasGlobales(),
    [servicios, juegos],
  );

  const porJuego = useMemo(
    () =>
      [...juegos].sort(
        (a, b) =>
          b.estadistica.dineroRecaudado - a.estadistica.dineroRecaudado ||
          a.nombre.localeCompare(b.nombre),
      ),
    [juegos],
  );

  const tarjetas = [
    { icono: '🛒', etiqueta: 'Ventas', valor: global.numVentas.toString() },
    { icono: '🎟️', etiqueta: 'Alquileres', valor: global.numAlquileres.toString() },
    { icono: '💶', etiqueta: 'Dinero recaudado', valor: formatearEuros(global.dineroRecaudado) },
    { icono: '🕹️', etiqueta: 'Horas jugadas', valor: `${global.horasJugadas} h` },
  ];

  return (
    <div className="admin-seccion">
      <div className="rejilla-estadisticas">
        {tarjetas.map((tarjeta) => (
          <article key={tarjeta.etiqueta} className="tarjeta estadistica-card">
            <span className="estadistica-icono" aria-hidden="true">
              {tarjeta.icono}
            </span>
            <span className="estadistica-etiqueta">{tarjeta.etiqueta}</span>
            <strong className="estadistica-valor">{tarjeta.valor}</strong>
          </article>
        ))}
      </div>

      <section className="tarjeta seccion">
        <div className="seccion-cabecera">
          <h2>Estadísticas globales</h2>
          <span className="seccion-subtitulo">
            Totales de la plataforma actualizados con cada operación
          </span>
        </div>
        <div className="resumen-global">
          <div>
            <span>Juegos en catálogo</span>
            <strong>{juegos.length}</strong>
          </div>
          <div>
            <span>Ticket medio por operación</span>
            <strong>
              {global.numVentas + global.numAlquileres > 0
                ? formatearEuros(
                    global.dineroRecaudado / (global.numVentas + global.numAlquileres),
                  )
                : formatearEuros(0)}
            </strong>
          </div>
          <div>
            <span>Media de horas por venta/alquiler</span>
            <strong>
              {global.numVentas + global.numAlquileres > 0
                ? `${(global.horasJugadas / (global.numVentas + global.numAlquileres)).toFixed(1)} h`
                : '0 h'}
            </strong>
          </div>
        </div>
      </section>

      <div className="seccion-cabecera seccion-cabecera-suelta">
        <h2>Estadísticas por juego</h2>
      </div>
      <div className="tabla-envoltorio">
        <table className="tabla">
          <thead>
            <tr>
              <th>Juego</th>
              <th>Ventas</th>
              <th>Alquileres</th>
              <th>Dinero recaudado</th>
              <th>Horas jugadas</th>
            </tr>
          </thead>
          <tbody>
            {porJuego.map((juego) => (
              <tr key={juego.id}>
                <td>
                  <div className="tabla-juego">
                    <div className="tabla-portada">
                      <PortadaJuego juego={juego} compacta />
                    </div>
                    <div>
                      <strong>{juego.nombre}</strong>
                      <small>
                        {juego.descuento > 0 ? `Descuento actual: -${juego.descuento}%` : 'Sin descuento'}
                      </small>
                    </div>
                  </div>
                </td>
                <td>{juego.estadistica.numVentas}</td>
                <td>{juego.estadistica.numAlquileres}</td>
                <td>{formatearEuros(juego.estadistica.dineroRecaudado)}</td>
                <td>{juego.estadistica.horasJugadas} h</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="texto-apagado admin-contador">
        Las devoluciones descuentan una venta y su importe del dinero recaudado. Las
        extensiones de alquiler suman un alquiler y su importe.
      </p>
    </div>
  );
}
