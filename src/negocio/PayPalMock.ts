import type { PagoRegistrado } from '../dominio/tipos';
import { redondear } from '../dominio/reglas';
import {
  clonar,
  type Almacen,
  CLAVES,
} from '../persistencia/almacenamiento';
import { crearPagosIniciales } from '../persistencia/datosIniciales';
import type { IPayPal } from './interfaces';

/**
 * Simulación del servicio externo PayPal.
 * Registra todos los pagos realizados en el almacén (RNF 10).
 */
export class PayPalMock implements IPayPal {
  constructor(private readonly almacen: Almacen) {
    this.sembrarSiEsNecesario();
  }

  private sembrarSiEsNecesario(): void {
    const existentes = this.almacen.obtener<PagoRegistrado[]>(CLAVES.pagos);
    if (existentes !== null) return;

    const pagos = crearPagosIniciales();
    this.almacen.guardar(CLAVES.pagos, pagos);
    this.almacen.guardar(CLAVES.secuenciaPagos, pagos.length);
  }

  private leer(): PagoRegistrado[] {
    return this.almacen.obtener<PagoRegistrado[]>(CLAVES.pagos) ?? [];
  }

  private siguienteId(): string {
    const actual = this.almacen.obtener<number>(CLAVES.secuenciaPagos) ?? 0;
    const siguiente = actual + 1;
    this.almacen.guardar(CLAVES.secuenciaPagos, siguiente);
    return `p${siguiente}`;
  }

  pagar(
    idOrigen: string,
    idDestino: string,
    concepto: string,
    importe: number,
  ): boolean {
    if (!Number.isFinite(importe) || importe <= 0) return false;
    if (!idOrigen || !idDestino || !concepto) return false;

    const pagos = this.leer();
    pagos.push({
      id: this.siguienteId(),
      fecha: new Date().toISOString(),
      idOrigen,
      idDestino,
      concepto,
      importe: redondear(importe),
    });
    this.almacen.guardar(CLAVES.pagos, pagos);
    return true;
  }

  obtenerPagos(): PagoRegistrado[] {
    return clonar(this.leer());
  }
}
