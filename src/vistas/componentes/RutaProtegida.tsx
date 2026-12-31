import { useEffect, useRef, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useApp } from '../../estado/AppContext';

interface RutaProtegidaProps {
  children: ReactNode;
  soloAdmin?: boolean;
}

export function RutaProtegida({ children, soloAdmin = false }: RutaProtegidaProps) {
  const { usuario, esAdmin } = useApp();
  const location = useLocation();
  const usuarioPrevio = useRef(usuario);

  useEffect(() => {
    usuarioPrevio.current = usuario;
  }, [usuario]);

  if (!usuario) {
    // Si la sesión se acaba de cerrar (o la cuenta se acaba de eliminar),
    // volvemos al catálogo en lugar de mandar al usuario a la pantalla de login.
    if (usuarioPrevio.current !== null) {
      return <Navigate to="/" replace />;
    }
    return <Navigate to="/login" replace state={{ desde: location.pathname }} />;
  }

  if (soloAdmin && !esAdmin) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
