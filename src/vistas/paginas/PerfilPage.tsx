import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { esJuegoUsuarioActivo } from '../../dominio/reglas';
import { useApp } from '../../estado/AppContext';
import { ConfirmModal } from '../componentes/ConfirmModal';

export function PerfilPage() {
  const { servicios, usuario, esAdmin, exito, error, recargar, cerrarSesion } = useApp();
  const navigate = useNavigate();

  const [nombre, setNombre] = useState(usuario?.nombre ?? '');
  const [password, setPassword] = useState(usuario?.password ?? '');
  const [confirmarEliminar, setConfirmarEliminar] = useState(false);

  useEffect(() => {
    if (usuario) {
      setNombre(usuario.nombre);
      setPassword(usuario.password);
    }
  }, [usuario?.id, usuario?.nombre, usuario?.password]);

  if (!usuario) return null;

  const guardar = (evento: FormEvent) => {
    evento.preventDefault();
    const res = servicios.usuarios.modificarPerfil(usuario.id, { nombre, password });
    if (res.ok) {
      exito(res.mensaje);
      recargar();
    } else {
      error(res.mensaje);
    }
  };

  const eliminarCuenta = () => {
    const res = servicios.usuarios.eliminarUsuario(usuario.id);
    if (res.ok) {
      exito(res.mensaje);
      setConfirmarEliminar(false);
      navigate('/', { replace: true });
      cerrarSesion();
    } else {
      error(res.mensaje);
    }
  };

  const juegosActivos = usuario.juegos.filter((ju) => esJuegoUsuarioActivo(ju)).length;

  return (
    <div className="pagina">
      <div className="pagina-cabecera">
        <div>
          <span className="sobrelinea">Cuenta</span>
          <h1>Mi perfil</h1>
          <p>Consulta y modifica los datos de tu cuenta.</p>
        </div>
        {esAdmin && (
          <Link to="/admin/juegos" className="boton boton-secundario">
            Ir al panel de administración
          </Link>
        )}
      </div>

      <div className="perfil-rejilla">
        <section className="tarjeta seccion perfil-resumen">
          <span className="usuario-avatar usuario-avatar-grande" aria-hidden="true">
            {usuario.nombre.slice(0, 1).toUpperCase()}
          </span>
          <h2>{usuario.nombre}</h2>
          <span className={`insignia-tipo ${esAdmin ? 'insignia-alquilado' : 'insignia-comprado'}`}>
            {esAdmin ? 'Administrador' : 'Usuario'}
          </span>
          <dl className="perfil-datos">
            <div>
              <dt>Identificador</dt>
              <dd>{usuario.id}</dd>
            </div>
            <div>
              <dt>Juegos activos</dt>
              <dd>{juegosActivos}</dd>
            </div>
            <div>
              <dt>Deseados</dt>
              <dd>{usuario.deseados.length}</dd>
            </div>
            <div>
              <dt>Valoraciones</dt>
              <dd>{usuario.valoraciones.length}</dd>
            </div>
          </dl>
        </section>

        <section className="tarjeta seccion">
          <div className="seccion-cabecera">
            <h2>Datos de la cuenta</h2>
            <span className="seccion-subtitulo">Solo tú puedes ver y modificar estos datos</span>
          </div>
          <form className="formulario" onSubmit={guardar}>
            <label className="campo">
              <span>Nombre de usuario</span>
              <input
                type="text"
                value={nombre}
                onChange={(evento) => setNombre(evento.target.value)}
                minLength={2}
                required
              />
            </label>
            <label className="campo">
              <span>Contraseña</span>
              <input
                type="text"
                value={password}
                onChange={(evento) => setPassword(evento.target.value)}
                minLength={3}
                required
              />
              <small className="campo-ayuda">
                En esta demo la contraseña se guarda en el navegador y se muestra para
                facilitar las pruebas.
              </small>
            </label>
            <button type="submit" className="boton boton-primario">
              Guardar cambios
            </button>
          </form>

          <div className="zona-peligro">
            <h3>Eliminar cuenta</h3>
            <p>
              Se eliminarán tu perfil, tu biblioteca, tu lista de deseados y tus valoraciones.
              Esta acción no se puede deshacer.
            </p>
            <button
              type="button"
              className="boton boton-peligro"
              onClick={() => setConfirmarEliminar(true)}
            >
              Eliminar mi cuenta
            </button>
          </div>
        </section>
      </div>

      <ConfirmModal
        abierto={confirmarEliminar}
        titulo="Eliminar tu cuenta"
        peligro
        textoConfirmar="Eliminar cuenta definitivamente"
        onCancelar={() => setConfirmarEliminar(false)}
        onConfirmar={eliminarCuenta}
      >
        <p>
          ¿Seguro que quieres eliminar la cuenta <strong>{usuario.nombre}</strong>? Se
          borrarán todos tus datos y se cerrará tu sesión.
        </p>
        <p className="texto-apagado">Esta acción es irreversible.</p>
      </ConfirmModal>
    </div>
  );
}
