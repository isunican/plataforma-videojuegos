import type { Juego } from '../dominio/tipos';
import {
  clonar,
  type Almacen,
  CLAVES,
} from './almacenamiento';
import { crearJuegosIniciales } from './datosIniciales';

/**
 * Interfaz DAO de la biblioteca global (capa de persistencia).
 * Los identificadores se generan internamente en la persistencia.
 */
export interface DAOJuego {
  obtenerJuegos(): Juego[];
  obtenerJuego(id: string): Juego | null;
  crearJuego(j: Juego): Juego;
  modificarJuego(j: Juego): boolean;
  eliminarJuego(id: string): boolean;
}

export class DAOJuegoLocal implements DAOJuego {
  constructor(private readonly almacen: Almacen) {
    this.sembrarSiEsNecesario();
  }

  private sembrarSiEsNecesario(): void {
    const existentes = this.almacen.obtener<Juego[]>(CLAVES.juegos);
    if (existentes !== null) return;

    const juegos = crearJuegosIniciales();
    this.almacen.guardar(CLAVES.juegos, juegos);
    this.almacen.guardar(CLAVES.secuenciaJuegos, juegos.length);
  }

  private leer(): Juego[] {
    return this.almacen.obtener<Juego[]>(CLAVES.juegos) ?? [];
  }

  private guardar(juegos: Juego[]): void {
    this.almacen.guardar(CLAVES.juegos, juegos);
  }

  private siguienteId(): string {
    const actual = this.almacen.obtener<number>(CLAVES.secuenciaJuegos) ?? 0;
    const siguiente = actual + 1;
    this.almacen.guardar(CLAVES.secuenciaJuegos, siguiente);
    return `j${siguiente}`;
  }

  obtenerJuegos(): Juego[] {
    return clonar(this.leer());
  }

  obtenerJuego(id: string): Juego | null {
    const juego = this.leer().find((j) => j.id === id);
    return juego ? clonar(juego) : null;
  }

  crearJuego(j: Juego): Juego {
    const juegos = this.leer();
    const nuevo: Juego = {
      ...clonar(j),
      id: this.siguienteId(),
    };
    juegos.push(nuevo);
    this.guardar(juegos);
    return clonar(nuevo);
  }

  modificarJuego(j: Juego): boolean {
    const juegos = this.leer();
    const indice = juegos.findIndex((existente) => existente.id === j.id);
    if (indice === -1) return false;
    juegos[indice] = clonar(j);
    this.guardar(juegos);
    return true;
  }

  eliminarJuego(id: string): boolean {
    const juegos = this.leer();
    const filtrados = juegos.filter((j) => j.id !== id);
    if (filtrados.length === juegos.length) return false;
    this.guardar(filtrados);
    return true;
  }
}
