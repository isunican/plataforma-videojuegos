import type { Usuario } from '../dominio/tipos';
import type { DAOUsuario } from '../persistencia/daoUsuarioLocal';
import {
  type CambiosPerfil,
  type DatosRegistro,
  exito,
  fallo,
  type IUsuario,
  type IUsuarioAnonimo,
  type Resultado,
} from './interfaces';

/**
 * Componente de negocio «Gestión de usuario».
 * Proporciona las interfaces IUsuarioAnonimo e IUsuario.
 */
export class ServicioUsuarios implements IUsuarioAnonimo, IUsuario {
  constructor(private readonly daoUsuario: DAOUsuario) {}

  private normalizarNombre(nombre: string): string {
    return nombre.trim().toLowerCase();
  }

  registrarUsuario(datos: DatosRegistro): Resultado<Usuario> {
    const nombre = datos.nombre.trim();
    const password = datos.password;
    const rol = datos.rol ?? 'usuario';

    if (nombre.length < 2) {
      return fallo('El nombre de usuario debe tener al menos 2 caracteres.');
    }
    if (password.length < 3) {
      return fallo('La contraseña debe tener al menos 3 caracteres.');
    }

    const usuarios = this.daoUsuario.obtenerUsuarios();
    if (usuarios.some((u) => this.normalizarNombre(u.nombre) === this.normalizarNombre(nombre))) {
      return fallo('Ya existe un usuario con ese nombre.');
    }

    const creado = this.daoUsuario.crearUsuario({
      id: '',
      nombre,
      password,
      rol,
      juegos: [],
      deseados: [],
      valoraciones: [],
    });

    return exito(`Usuario «${creado.nombre}» registrado correctamente.`, creado);
  }

  iniciarSesion(nombre: string, password: string): Resultado<string> {
    const usuarios = this.daoUsuario.obtenerUsuarios();
    const usuario = usuarios.find(
      (u) =>
        this.normalizarNombre(u.nombre) === this.normalizarNombre(nombre) &&
        u.password === password,
    );
    if (!usuario) {
      return fallo('Usuario o contraseña incorrectos.');
    }
    return exito(`Sesión iniciada como ${usuario.nombre}.`, usuario.id);
  }

  verPerfil(id: string): Resultado<Usuario> {
    const usuario = this.daoUsuario.obtenerUsuario(id);
    if (!usuario) return fallo('El usuario no existe.');
    return exito('', usuario);
  }

  modificarPerfil(id: string, cambios: CambiosPerfil): Resultado<void> {
    const usuario = this.daoUsuario.obtenerUsuario(id);
    if (!usuario) return fallo('El usuario no existe.');

    const nombre = cambios.nombre.trim();
    if (nombre.length < 2) {
      return fallo('El nombre de usuario debe tener al menos 2 caracteres.');
    }
    if (cambios.password.length < 3) {
      return fallo('La contraseña debe tener al menos 3 caracteres.');
    }

    const usuarios = this.daoUsuario.obtenerUsuarios();
    if (
      usuarios.some(
        (u) =>
          u.id !== id &&
          this.normalizarNombre(u.nombre) === this.normalizarNombre(nombre),
      )
    ) {
      return fallo('Ya existe otro usuario con ese nombre.');
    }

    usuario.nombre = nombre;
    usuario.password = cambios.password;
    if (!this.daoUsuario.modificarUsuario(usuario)) {
      return fallo('No se pudo actualizar el perfil.');
    }
    return exito('Perfil actualizado correctamente.');
  }

  eliminarUsuario(id: string): Resultado<void> {
    if (!this.daoUsuario.eliminarUsuario(id)) {
      return fallo('No se pudo eliminar la cuenta.');
    }
    return exito('Cuenta eliminada correctamente.');
  }

  cerrarSesion(id: string): boolean {
    return this.daoUsuario.obtenerUsuario(id) !== null;
  }

  /** Operación de consulta añadida para la vista de administración. */
  listarUsuarios(): Usuario[] {
    return this.daoUsuario.obtenerUsuarios();
  }
}
