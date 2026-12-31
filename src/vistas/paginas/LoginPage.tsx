import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../../estado/AppContext';

interface LoginPageProps {
  modo: 'login' | 'registro';
}

interface EstadoNavegacion {
  desde?: string;
}

export function LoginPage({ modo }: LoginPageProps) {
  const { servicios, usuario, abrirSesion, exito, error } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const estado = location.state as EstadoNavegacion | null;

  const [nombre, setNombre] = useState('');
  const [password, setPassword] = useState('');
  const [mensajeError, setMensajeError] = useState('');

  if (usuario) {
    return <Navigate to={estado?.desde ?? '/'} replace />;
  }

  const enviar = (evento: FormEvent) => {
    evento.preventDefault();
    setMensajeError('');

    if (modo === 'login') {
      const resultado = servicios.usuarios.iniciarSesion(nombre, password);
      if (!resultado.ok || !resultado.datos) {
        setMensajeError(resultado.mensaje);
        return;
      }
      abrirSesion(resultado.datos);
      exito(resultado.mensaje);
      navigate(estado?.desde ?? '/', { replace: true });
      return;
    }

    const registro = servicios.usuarios.registrarUsuario({ nombre, password });
    if (!registro.ok) {
      setMensajeError(registro.mensaje);
      return;
    }

    const inicio = servicios.usuarios.iniciarSesion(nombre, password);
    if (inicio.ok && inicio.datos) {
      abrirSesion(inicio.datos);
      exito(registro.mensaje);
      navigate('/', { replace: true });
    } else {
      error('Usuario registrado, pero no se pudo iniciar sesión automáticamente.');
      navigate('/login', { replace: true });
    }
  };

  const rellenar = (usuarioDemo: string, claveDemo: string) => {
    setNombre(usuarioDemo);
    setPassword(claveDemo);
    setMensajeError('');
  };

  return (
    <div className="pagina-login">
      <section className="login-presentacion">
        <span className="sobrelinea">Caso de estudio · IS1</span>
        <h1>
          Tu biblioteca de videojuegos, <span className="texto-degradado">siempre contigo</span>
        </h1>
        <p>
          Compra, alquila y valora tus juegos favoritos. Gestiona tu lista de deseados,
          recibe avisos de bajada de precio y descubre nuevos títulos cada semana.
        </p>
        <ul className="login-ventajas">
          <li>
            <span aria-hidden="true">◆</span> Alquila y amplía el alquiler cuando quieras
          </li>
          <li>
            <span aria-hidden="true">◆</span> El coste de tus alquileres se descuenta al comprar
          </li>
          <li>
            <span aria-hidden="true">◆</span> Avisos de bajada de precio en tu lista de deseados
          </li>
          <li>
            <span aria-hidden="true">◆</span> Valoraciones solo de jugadores que han jugado
          </li>
        </ul>
      </section>

      <section className="tarjeta login-tarjeta">
        <div className="login-cabecera">
          <h2>{modo === 'login' ? 'Iniciar sesión' : 'Crear una cuenta'}</h2>
          <p>
            {modo === 'login'
              ? 'Accede con tus credenciales para comprar, alquilar y valorar.'
              : 'Regístrate para empezar a construir tu biblioteca.'}
          </p>
        </div>

        {modo === 'login' && (
          <div className="demo-credenciales">
            <p>Cuentas de demostración:</p>
            <div className="demo-botones">
              <button type="button" className="chip-demo" onClick={() => rellenar('demo', 'demo')}>
                Usuario · demo / demo
              </button>
              <button type="button" className="chip-demo" onClick={() => rellenar('admin', 'admin')}>
                Admin · admin / admin
              </button>
              <button type="button" className="chip-demo" onClick={() => rellenar('ana', 'ana')}>
                Ana · ana / ana
              </button>
            </div>
          </div>
        )}

        <form className="formulario" onSubmit={enviar} noValidate>
          <label className="campo">
            <span>Nombre de usuario</span>
            <input
              type="text"
              name="nombre"
              autoComplete="username"
              value={nombre}
              onChange={(evento) => setNombre(evento.target.value)}
              placeholder="Tu nombre de usuario"
              required
              minLength={2}
              autoFocus
            />
          </label>

          <label className="campo">
            <span>Contraseña</span>
            <input
              type="password"
              name="password"
              autoComplete={modo === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(evento) => setPassword(evento.target.value)}
              placeholder={modo === 'login' ? 'Tu contraseña' : 'Mínimo 3 caracteres'}
              required
              minLength={3}
            />
          </label>

          {mensajeError && (
            <p className="mensaje-error" role="alert">
              {mensajeError}
            </p>
          )}

          <button type="submit" className="boton boton-primario boton-bloque">
            {modo === 'login' ? 'Entrar' : 'Registrarme y entrar'}
          </button>
        </form>

        <p className="login-cambio">
          {modo === 'login' ? (
            <>
              ¿No tienes cuenta?{' '}
              <Link to="/registro" state={estado}>
                Regístrate gratis
              </Link>
            </>
          ) : (
            <>
              ¿Ya tienes cuenta?{' '}
              <Link to="/login" state={estado}>
                Inicia sesión
              </Link>
            </>
          )}
        </p>
      </section>
    </div>
  );
}
