import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Juego, Usuario } from '../dominio/tipos';
import { precioVenta } from '../dominio/reglas';
import { CLAVES } from '../persistencia/almacenamiento';
import { servicios, type Servicios } from '../negocio/contenedor';

export type TipoToast = 'exito' | 'error' | 'info';

export interface Toast {
  id: number;
  mensaje: string;
  tipo: TipoToast;
}

export interface AlertaDeseado {
  juego: Juego;
  precioAnterior: number;
  precioActual: number;
}

interface AppContextoValor {
  servicios: Servicios;
  usuario: Usuario | null;
  usuarioId: string | null;
  esAdmin: boolean;
  juegos: Juego[];
  toasts: Toast[];
  alertasDeseados: AlertaDeseado[];
  notificar: (mensaje: string, tipo?: TipoToast) => void;
  exito: (mensaje: string) => void;
  error: (mensaje: string) => void;
  abrirSesion: (idUsuario: string) => void;
  cerrarSesion: () => void;
  recargar: () => void;
  reiniciarDemo: () => void;
  descartarToast: (id: number) => void;
}

const AppContexto = createContext<AppContextoValor | null>(null);

function leerUsuarioInicial(): { id: string | null; usuario: Usuario | null } {
  const id = servicios.almacen.obtener<string>(CLAVES.sesion);
  if (!id) return { id: null, usuario: null };
  const perfil = servicios.usuarios.verPerfil(id);
  if (!perfil.ok || !perfil.datos) {
    servicios.almacen.eliminar(CLAVES.sesion);
    return { id: null, usuario: null };
  }
  return { id, usuario: perfil.datos };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const inicial = useMemo(leerUsuarioInicial, []);
  const [usuarioId, setUsuarioId] = useState<string | null>(inicial.id);
  const [usuario, setUsuario] = useState<Usuario | null>(inicial.usuario);
  const [juegos, setJuegos] = useState<Juego[]>(() => servicios.busqueda.listarJuegos());
  const [toasts, setToasts] = useState<Toast[]>([]);
  const siguienteToast = useRef(1);

  const descartarToast = useCallback((id: number) => {
    setToasts((actuales) => actuales.filter((t) => t.id !== id));
  }, []);

  const notificar = useCallback(
    (mensaje: string, tipo: TipoToast = 'info') => {
      const id = siguienteToast.current++;
      setToasts((actuales) => [...actuales, { id, mensaje, tipo }]);
      window.setTimeout(() => descartarToast(id), 4500);
    },
    [descartarToast],
  );

  const exito = useCallback((mensaje: string) => notificar(mensaje, 'exito'), [notificar]);
  const error = useCallback((mensaje: string) => notificar(mensaje, 'error'), [notificar]);

  const recargar = useCallback(() => {
    setJuegos(servicios.busqueda.listarJuegos());
    if (!usuarioId) {
      setUsuario(null);
      return;
    }
    const perfil = servicios.usuarios.verPerfil(usuarioId);
    if (perfil.ok && perfil.datos) {
      setUsuario(perfil.datos);
    } else {
      servicios.almacen.eliminar(CLAVES.sesion);
      setUsuarioId(null);
      setUsuario(null);
    }
  }, [usuarioId]);

  const abrirSesion = useCallback((idUsuario: string) => {
    const perfil = servicios.usuarios.verPerfil(idUsuario);
    if (!perfil.ok || !perfil.datos) return;
    servicios.almacen.guardar(CLAVES.sesion, idUsuario);
    setUsuarioId(idUsuario);
    setUsuario(perfil.datos);
    setJuegos(servicios.busqueda.listarJuegos());
  }, []);

  const cerrarSesion = useCallback(() => {
    if (usuarioId) {
      servicios.usuarios.cerrarSesion(usuarioId);
    }
    servicios.almacen.eliminar(CLAVES.sesion);
    setUsuarioId(null);
    setUsuario(null);
    notificar('Sesión cerrada.');
  }, [usuarioId, notificar]);

  const reiniciarDemo = useCallback(() => {
    servicios.reiniciar();
    window.location.reload();
  }, []);

  const alertasDeseados = useMemo<AlertaDeseado[]>(() => {
    if (!usuario) return [];
    const alertas: AlertaDeseado[] = [];
    for (const deseo of usuario.deseados) {
      if (!deseo.aviso) continue;
      const juego = juegos.find((j) => j.id === deseo.idJuego);
      if (!juego) continue;
      const actual = precioVenta(juego);
      if (actual < deseo.precioReferencia - 0.001) {
        alertas.push({
          juego,
          precioAnterior: deseo.precioReferencia,
          precioActual: actual,
        });
      }
    }
    return alertas;
  }, [usuario, juegos]);

  const valor = useMemo<AppContextoValor>(
    () => ({
      servicios,
      usuario,
      usuarioId,
      esAdmin: usuario?.rol === 'administrador',
      juegos,
      toasts,
      alertasDeseados,
      notificar,
      exito,
      error,
      abrirSesion,
      cerrarSesion,
      recargar,
      reiniciarDemo,
      descartarToast,
    }),
    [
      usuario,
      usuarioId,
      juegos,
      toasts,
      alertasDeseados,
      notificar,
      exito,
      error,
      abrirSesion,
      cerrarSesion,
      recargar,
      reiniciarDemo,
      descartarToast,
    ],
  );

  return <AppContexto.Provider value={valor}>{children}</AppContexto.Provider>;
}

export function useApp(): AppContextoValor {
  const contexto = useContext(AppContexto);
  if (!contexto) {
    throw new Error('useApp debe usarse dentro de AppProvider');
  }
  return contexto;
}
