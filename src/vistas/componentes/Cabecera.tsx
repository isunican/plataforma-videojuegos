import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../estado/AppContext';

export function Cabecera() {
  const { usuario, esAdmin, alertasDeseados, cerrarSesion } = useApp();
  const navigate = useNavigate();

  const enlaces = [
    { a: '/', texto: 'Catálogo', fin: true },
    { a: '/casos-de-uso', texto: 'Casos de uso', fin: false },
    ...(usuario ? [{ a: '/biblioteca', texto: 'Mi biblioteca', fin: false }] : []),
    ...(usuario
      ? [
          {
            a: '/deseados',
            texto: `Deseados${alertasDeseados.length > 0 ? ` (${alertasDeseados.length})` : ''}`,
            fin: false,
            alerta: alertasDeseados.length > 0,
          },
        ]
      : []),
    ...(esAdmin ? [{ a: '/admin/juegos', texto: 'Administración', fin: false }] : []),
  ];

  return (
    <header className="cabecera">
      <div className="contenedor cabecera-interior">
        <Link to="/" className="marca" aria-label="PixelVault, inicio">
          <span className="marca-icono" aria-hidden="true">
            ◈
          </span>
          <span>
            <strong>PixelVault</strong>
            <small>Plataforma de videojuegos</small>
          </span>
        </Link>

        <nav className="nav-principal" aria-label="Navegación principal">
          {enlaces.map((enlace) => (
            <NavLink
              key={enlace.a}
              to={enlace.a}
              end={enlace.fin}
              className={({ isActive }) =>
                `nav-enlace ${isActive ? 'nav-enlace-activo' : ''} ${
                  'alerta' in enlace && enlace.alerta ? 'nav-enlace-alerta' : ''
                }`
              }
            >
              {enlace.texto}
            </NavLink>
          ))}
        </nav>

        <div className="cabecera-usuario">
          {usuario ? (
            <>
              <Link to="/perfil" className="usuario-chip" title="Ver mi perfil">
                <span className="usuario-avatar" aria-hidden="true">
                  {usuario.nombre.slice(0, 1).toUpperCase()}
                </span>
                <span className="usuario-datos">
                  <strong>{usuario.nombre}</strong>
                  <small>{esAdmin ? 'Administrador' : 'Usuario'}</small>
                </span>
              </Link>
              <button
                type="button"
                className="boton boton-fantasma boton-pequeno"
                onClick={() => {
                  navigate('/');
                  cerrarSesion();
                }}
              >
                Cerrar sesión
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="boton boton-primario boton-pequeno">
                Iniciar sesión
              </Link>
              <Link to="/registro" className="boton boton-fantasma boton-pequeno">
                Registrarse
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
