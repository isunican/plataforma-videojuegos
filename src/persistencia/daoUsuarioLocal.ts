import type { Usuario } from '../dominio/tipos';
import {
  clonar,
  type Almacen,
  CLAVES,
} from './almacenamiento';
import { crearUsuariosIniciales } from './datosIniciales';

/**
 * Interfaz DAO de usuarios (capa de persistencia).
 * Los identificadores se generan internamente en la persistencia.
 */
export interface DAOUsuario {
  obtenerUsuarios(): Usuario[];
  obtenerUsuario(id: string): Usuario | null;
  crearUsuario(u: Usuario): Usuario;
  modificarUsuario(u: Usuario): boolean;
  eliminarUsuario(id: string): boolean;
}

export class DAOUsuarioLocal implements DAOUsuario {
  constructor(private readonly almacen: Almacen) {
    this.sembrarSiEsNecesario();
  }

  private sembrarSiEsNecesario(): void {
    const existentes = this.almacen.obtener<Usuario[]>(CLAVES.usuarios);
    if (existentes !== null) return;

    const usuarios = crearUsuariosIniciales();
    this.almacen.guardar(CLAVES.usuarios, usuarios);
    this.almacen.guardar(CLAVES.secuenciaUsuarios, usuarios.length);
  }

  private leer(): Usuario[] {
    return this.almacen.obtener<Usuario[]>(CLAVES.usuarios) ?? [];
  }

  private guardar(usuarios: Usuario[]): void {
    this.almacen.guardar(CLAVES.usuarios, usuarios);
  }

  private siguienteId(): string {
    const actual = this.almacen.obtener<number>(CLAVES.secuenciaUsuarios) ?? 0;
    const siguiente = actual + 1;
    this.almacen.guardar(CLAVES.secuenciaUsuarios, siguiente);
    return `u${siguiente}`;
  }

  obtenerUsuarios(): Usuario[] {
    return clonar(this.leer());
  }

  obtenerUsuario(id: string): Usuario | null {
    const usuario = this.leer().find((u) => u.id === id);
    return usuario ? clonar(usuario) : null;
  }

  crearUsuario(u: Usuario): Usuario {
    const usuarios = this.leer();
    const nuevo: Usuario = {
      ...clonar(u),
      id: this.siguienteId(),
    };
    usuarios.push(nuevo);
    this.guardar(usuarios);
    return clonar(nuevo);
  }

  modificarUsuario(u: Usuario): boolean {
    const usuarios = this.leer();
    const indice = usuarios.findIndex((existente) => existente.id === u.id);
    if (indice === -1) return false;
    usuarios[indice] = clonar(u);
    this.guardar(usuarios);
    return true;
  }

  eliminarUsuario(id: string): boolean {
    const usuarios = this.leer();
    const filtrados = usuarios.filter((u) => u.id !== id);
    if (filtrados.length === usuarios.length) return false;
    this.guardar(filtrados);
    return true;
  }
}
