import { Navigate, NavLink, useParams } from 'react-router-dom';
import { AdminDescuentos } from './admin/AdminDescuentos';
import { AdminEstadisticas } from './admin/AdminEstadisticas';
import { AdminJuegos } from './admin/AdminJuegos';
import { AdminPagos } from './admin/AdminPagos';
import { AdminUsuarios } from './admin/AdminUsuarios';

const SECCIONES = [
  { id: 'juegos', texto: 'Juegos' },
  { id: 'descuentos', texto: 'Descuentos' },
  { id: 'estadisticas', texto: 'Estadísticas' },
  { id: 'pagos', texto: 'Pagos' },
  { id: 'usuarios', texto: 'Usuarios' },
] as const;

type Seccion = (typeof SECCIONES)[number]['id'];

export function AdminPage() {
  const { seccion } = useParams<{ seccion?: string }>();
  const seccionActual = (seccion ?? 'juegos') as Seccion;

  if (!SECCIONES.some((s) => s.id === seccionActual)) {
    return <Navigate to="/admin/juegos" replace />;
  }

  return (
    <div className="pagina">
      <div className="pagina-cabecera">
        <div>
          <span className="sobrelinea">Gestión de biblioteca global</span>
          <h1>Panel de administración</h1>
          <p>
            Gestiona el catálogo, configura descuentos, consulta estadísticas y revisa el
            registro de pagos.
          </p>
        </div>
      </div>

      <nav className="tabs-admin" aria-label="Secciones de administración">
        {SECCIONES.map((s) => (
          <NavLink
            key={s.id}
            to={`/admin/${s.id}`}
            className={({ isActive }) => `tab-admin ${isActive ? 'tab-admin-activo' : ''}`}
          >
            {s.texto}
          </NavLink>
        ))}
      </nav>

      {seccionActual === 'juegos' && <AdminJuegos />}
      {seccionActual === 'descuentos' && <AdminDescuentos />}
      {seccionActual === 'estadisticas' && <AdminEstadisticas />}
      {seccionActual === 'pagos' && <AdminPagos />}
      {seccionActual === 'usuarios' && <AdminUsuarios />}
    </div>
  );
}
