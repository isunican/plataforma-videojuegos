import { useMemo, useState, type FormEvent } from 'react';
import { esJuegoUsuarioActivo } from '../../../dominio/reglas';
import { useApp } from '../../../estado/AppContext';

export function AdminUsuarios() {
  const { servicios, juegos, exito, recargar } = useApp();

  const [nombre, setNombre] = useState('');
  const [password, setPassword] = useState('');
  const [errorRegistro, setErrorRegistro] = useState('');

  const usuarios = useMemo(
    () => servicios.usuarios.listarUsuarios(),
    [servicios, juegos],
  );

  const registrar = (evento: FormEvent) => {
    evento.preventDefault();
    setErrorRegistro('');
    const res = servicios.usuarios.registrarUsuario({ nombre, password });
    if (res.ok) {
      exito(res.mensaje);
      setNombre('');
      setPassword('');
      recargar();
    } else {
      setErrorRegistro(res.mensaje);
    }
  };

  return (
    <div className="admin-seccion admin-usuarios-rejilla">
      <section className="tarjeta seccion">
        <div className="seccion-cabecera">
          <h2>Registrar usuario</h2>
          <span className="seccion-subtitulo">
            El Administrador también puede dar de alta usuarios
          </span>
        </div>
        <p className="texto-apagado">
          Crea una cuenta nueva con rol de usuario. El identificador se asigna automáticamente
          en la capa de persistencia.
        </p>
        <form className="formulario" onSubmit={registrar} noValidate>
          <label className="campo">
            <span>Nombre de usuario</span>
            <input
              type="text"
              value={nombre}
              onChange={(evento) => setNombre(evento.target.value)}
              placeholder="Mínimo 2 caracteres"
              minLength={2}
              required
            />
          </label>
          <label className="campo">
            <span>Contraseña</span>
            <input
              type="password"
              value={password}
              onChange={(evento) => setPassword(evento.target.value)}
              placeholder="Mínimo 3 caracteres"
              minLength={3}
              required
            />
          </label>
          {errorRegistro && (
            <p className="mensaje-error" role="alert">
              {errorRegistro}
            </p>
          )}
          <button type="submit" className="boton boton-primario">
            Registrar usuario
          </button>
        </form>
      </section>

      <section className="seccion">
        <div className="seccion-cabecera seccion-cabecera-suelta">
          <h2>Usuarios registrados</h2>
          <span className="seccion-subtitulo">{usuarios.length} cuentas</span>
        </div>
        <div className="tabla-envoltorio">
          <table className="tabla">
            <thead>
              <tr>
                <th>ID</th>
                <th>Usuario</th>
                <th>Rol</th>
                <th>Biblioteca</th>
                <th>Deseados</th>
                <th>Valoraciones</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((usuario) => (
                <tr key={usuario.id}>
                  <td>{usuario.id}</td>
                  <td>
                    <strong>{usuario.nombre}</strong>
                  </td>
                  <td>
                    <span
                      className={`insignia-tipo ${
                        usuario.rol === 'administrador'
                          ? 'insignia-alquilado'
                          : 'insignia-comprado'
                      }`}
                    >
                      {usuario.rol === 'administrador' ? 'Administrador' : 'Usuario'}
                    </span>
                  </td>
                  <td>{usuario.juegos.filter((ju) => esJuegoUsuarioActivo(ju)).length}</td>
                  <td>{usuario.deseados.length}</td>
                  <td>{usuario.valoraciones.length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
