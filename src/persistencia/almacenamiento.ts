/**
 * Capa de persistencia: adaptador de almacenamiento.
 * En la demo en navegador se usa localStorage; las DAO solo dependen de esta
 * interfaz, por lo que podrían sustituirse por una base de datos real.
 */

export interface Almacen {
  obtener<T>(clave: string): T | null;
  guardar<T>(clave: string, valor: T): void;
  eliminar(clave: string): void;
}

export const CLAVES = {
  usuarios: 'pv_usuarios',
  juegos: 'pv_juegos',
  pagos: 'pv_pagos',
  secuenciaUsuarios: 'pv_seq_usuarios',
  secuenciaJuegos: 'pv_seq_juegos',
  secuenciaPagos: 'pv_seq_pagos',
  sesion: 'pv_sesion',
  version: 'pv_version',
} as const;

export function clonar<T>(valor: T): T {
  return JSON.parse(JSON.stringify(valor)) as T;
}

export class AlmacenMemoria implements Almacen {
  private datos = new Map<string, string>();

  obtener<T>(clave: string): T | null {
    const bruto = this.datos.get(clave);
    if (bruto === undefined) return null;
    try {
      return JSON.parse(bruto) as T;
    } catch {
      return null;
    }
  }

  guardar<T>(clave: string, valor: T): void {
    this.datos.set(clave, JSON.stringify(valor));
  }

  eliminar(clave: string): void {
    this.datos.delete(clave);
  }
}

export function crearAlmacenLocal(): Almacen {
  if (typeof window === 'undefined' || !window.localStorage) {
    return new AlmacenMemoria();
  }

  return {
    obtener<T>(clave: string): T | null {
      try {
        const bruto = window.localStorage.getItem(clave);
        if (bruto === null) return null;
        return JSON.parse(bruto) as T;
      } catch {
        return null;
      }
    },
    guardar<T>(clave: string, valor: T): void {
      try {
        window.localStorage.setItem(clave, JSON.stringify(valor));
      } catch {
        // Si el navegador bloquea el almacenamiento, la demo funciona en memoria
        // solo mientras dure la sesión actual.
      }
    },
    eliminar(clave: string): void {
      try {
        window.localStorage.removeItem(clave);
      } catch {
        // Ignorar.
      }
    },
  };
}

/** Borra todos los datos de la demo para volver a sembrarlos al recargar. */
export function reiniciarDatosDemo(almacen: Almacen): void {
  Object.values(CLAVES).forEach((clave) => almacen.eliminar(clave));
}

/**
 * Si los datos semilla han cambiado de versión (por ejemplo, al incorporar
 * juegos reales de IGDB), limpia el almacenamiento para resembrar la demo.
 */
export function asegurarVersionDatos(almacen: Almacen, version: string): void {
  const actual = almacen.obtener<string>(CLAVES.version);
  if (actual === version) return;
  reiniciarDatosDemo(almacen);
  almacen.guardar(CLAVES.version, version);
}
