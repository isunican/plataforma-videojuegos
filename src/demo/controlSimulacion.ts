import { servicios } from '../negocio/contenedor';

export const CLAVE_SIMULACION = 'pv_simulacion_caso';

/**
 * Lanza la simulación de un caso de uso: guarda el caso pendiente en
 * sessionStorage, reinicia los datos de demo (localStorage) y recarga la app
 * para arrancar siempre desde un estado limpio y conocido.
 */
export function lanzarSimulacionCaso(idCaso: string): void {
  try {
    sessionStorage.setItem(CLAVE_SIMULACION, idCaso);
  } catch {
    // Si sessionStorage no está disponible, la recarga no podrá continuar.
  }
  servicios.reiniciar();
  window.location.hash = '#/casos-de-uso';
  window.location.reload();
}
