import {
  asegurarVersionDatos,
  crearAlmacenLocal,
  reiniciarDatosDemo,
  type Almacen,
} from '../persistencia/almacenamiento';
import { VERSION_DATOS } from '../persistencia/datosIniciales';
import { DAOJuegoLocal } from '../persistencia/daoJuegoLocal';
import { DAOUsuarioLocal } from '../persistencia/daoUsuarioLocal';
import { GestionBibliotecaGlobal } from './GestionBibliotecaGlobal';
import { GestionBibliotecaUsuario } from './GestionBibliotecaUsuario';
import { PayPalMock } from './PayPalMock';
import { ServicioUsuarios } from './ServicioUsuarios';

/**
 * Composición de la aplicación (wiring entre capas).
 * Las vistas solo conocen las interfaces de negocio, nunca las DAO.
 */
export function crearServicios(almacen: Almacen = crearAlmacenLocal()) {
  asegurarVersionDatos(almacen, VERSION_DATOS);
  const daoUsuario = new DAOUsuarioLocal(almacen);
  const daoJuego = new DAOJuegoLocal(almacen);
  const paypal = new PayPalMock(almacen);

  const usuarios = new ServicioUsuarios(daoUsuario);
  const bibliotecaGlobal = new GestionBibliotecaGlobal(daoUsuario, daoJuego, paypal);
  const bibliotecaUsuario = new GestionBibliotecaUsuario(daoUsuario, daoJuego, paypal);

  return {
    usuarios,
    bibliotecaGlobal,
    /** IBusqueda, IBiblioteca e IBibliotecaAdministracion */
    busqueda: bibliotecaGlobal,
    biblioteca: bibliotecaGlobal,
    administracion: bibliotecaGlobal,
    bibliotecaUsuario,
    paypal,
    almacen,
    reiniciar: () => reiniciarDatosDemo(almacen),
  };
}

export const servicios = crearServicios();

export type Servicios = ReturnType<typeof crearServicios>;
