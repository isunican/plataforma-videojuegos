import { useMemo } from 'react';
import { formatearEuros, formatearFechaHora } from '../../../dominio/reglas';
import { useApp } from '../../../estado/AppContext';

export function AdminPagos() {
  const { servicios, juegos } = useApp();

  const pagos = useMemo(
    () =>
      servicios.paypal
        .obtenerPagos()
        .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime()),
    // `juegos` cambia tras cada operación que recarga el contexto.
    [servicios, juegos],
  );

  const usuarios = useMemo(
    () => servicios.usuarios.listarUsuarios(),
    [servicios, juegos],
  );

  const nombreParticipante = (id: string): string => {
    if (id === 'SISTEMA') return 'Sistema (plataforma)';
    return usuarios.find((u) => u.id === id)?.nombre ?? id;
  };

  const total = pagos.reduce((suma, pago) => suma + pago.importe, 0);

  return (
    <div className="admin-seccion">
      <section className="tarjeta seccion">
        <div className="seccion-cabecera">
          <h2>Registro de pagos</h2>
          <span className="seccion-subtitulo">
            RNF 10 · todas las operaciones con pagos quedan registradas
          </span>
        </div>
        <p className="texto-apagado">
          Se registran las compras, alquileres, extensiones de alquiler y devoluciones. Los
          pagos de compra y alquiler van del usuario al sistema; las devoluciones, del sistema
          al usuario. Todos se realizan mediante el servicio PayPal simulado.
        </p>
        <div className="resumen-global">
          <div>
            <span>Operaciones registradas</span>
            <strong>{pagos.length}</strong>
          </div>
          <div>
            <span>Importe total registrado</span>
            <strong>{formatearEuros(total)}</strong>
          </div>
        </div>
      </section>

      <div className="tabla-envoltorio">
        <table className="tabla">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Origen</th>
              <th>Destino</th>
              <th>Concepto</th>
              <th>Importe</th>
            </tr>
          </thead>
          <tbody>
            {pagos.length === 0 ? (
              <tr>
                <td colSpan={5} className="tabla-vacia">
                  Todavía no hay pagos registrados.
                </td>
              </tr>
            ) : (
              pagos.map((pago) => (
                <tr key={pago.id}>
                  <td>{formatearFechaHora(pago.fecha)}</td>
                  <td>{nombreParticipante(pago.idOrigen)}</td>
                  <td>{nombreParticipante(pago.idDestino)}</td>
                  <td>
                    <span className="etiqueta etiqueta-suave">{pago.concepto}</span>
                  </td>
                  <td>
                    <strong>{formatearEuros(pago.importe)}</strong>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
