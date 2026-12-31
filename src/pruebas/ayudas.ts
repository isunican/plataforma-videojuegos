import type { DatosJuego, Juego, Usuario } from '../dominio/tipos';
import { precioAlquiler, precioVenta } from '../dominio/reglas';
import {
  AlmacenMemoria,
  CLAVES,
  type Almacen,
} from '../persistencia/almacenamiento';
import { crearServicios, type Servicios } from '../negocio/contenedor';

export interface Entorno {
  almacen: Almacen;
  servicios: Servicios;
}

export const ID_ADMIN = 'u1';
export const ID_DEMO = 'u2';
export const ID_ANA = 'u3';
export const DIA_MS = 24 * 60 * 60 * 1000;

/** Entorno limpio con DAOs y servicios reales sobre un almacén en memoria. */
export function crearEntorno(): Entorno {
  const almacen = new AlmacenMemoria();
  const servicios = crearServicios(almacen);
  return { almacen, servicios };
}

export function juego(servicios: Servicios, id: string): Juego {
  const resultado = servicios.busqueda.verDetalleJuego(id);
  if (!resultado.ok || !resultado.datos) {
    throw new Error(`No se encontró el juego ${id}`);
  }
  return resultado.datos;
}

export function usuario(servicios: Servicios, id: string): Usuario {
  const resultado = servicios.usuarios.verPerfil(id);
  if (!resultado.ok || !resultado.datos) {
    throw new Error(`No se encontró el usuario ${id}`);
  }
  return resultado.datos;
}

export function fechaFutura(dias = 7): string {
  return new Date(Date.now() + dias * DIA_MS).toISOString();
}

export function fechaPasada(dias = 7): string {
  return new Date(Date.now() - dias * DIA_MS).toISOString();
}

/** Modifica directamente el usuario persistido (para preparar escenarios). */
export function mutarUsuario(
  almacen: Almacen,
  idUsuario: string,
  mutador: (usuario: Usuario) => void,
): void {
  const usuarios = almacen.obtener<Usuario[]>(CLAVES.usuarios) ?? [];
  const encontrado = usuarios.find((u) => u.id === idUsuario);
  if (!encontrado) throw new Error(`No se encontró el usuario ${idUsuario}`);
  mutador(encontrado);
  almacen.guardar(CLAVES.usuarios, usuarios);
}

export function datosJuego(overrides: Partial<DatosJuego> = {}): DatosJuego {
  return {
    nombre: 'Juego de Prueba',
    descripcion: 'Descripción de prueba para el catálogo.',
    precioBaseVenta: 19.99,
    precioBaseAlquiler: 3.99,
    descuento: 0,
    generos: ['Accion'],
    plataformas: ['windows'],
    capturas: 2,
    videos: 1,
    ...overrides,
  };
}

export function precioCompra(juegoDatos: Juego): number {
  return precioVenta(juegoDatos);
}

export function precioDeAlquiler(juegoDatos: Juego): number {
  return precioAlquiler(juegoDatos);
}
