import { beforeEach, describe, expect, it } from 'vitest';
import { esJuegoUsuarioActivo, redondear } from '../dominio/reglas';
import {
  crearEntorno,
  fechaFutura,
  fechaPasada,
  ID_DEMO,
  juego,
  mutarUsuario,
  precioDeAlquiler,
  precioCompra,
  usuario,
  type Entorno,
} from './ayudas';

describe('Casos de uso · Gestión de biblioteca de usuario', () => {
  let entorno: Entorno;

  beforeEach(() => {
    entorno = crearEntorno();
  });

  describe('Buscar juego en biblioteca de usuario', () => {
    it('encuentra un juego comprado y uno alquilado activos de la biblioteca', () => {
      const { servicios } = entorno;
      const comprado = servicios.bibliotecaUsuario.buscarJuegoDeUsuario(ID_DEMO, 'j1');
      const alquilado = servicios.bibliotecaUsuario.buscarJuegoDeUsuario(ID_DEMO, 'j3');

      expect(comprado?.tipo).toBe('comprado');
      expect(comprado?.id).toBe('ju1');
      expect(alquilado?.tipo).toBe('alquilado');
      expect(alquilado?.id).toBe('ju2');
    });

    it('devuelve null si el juego no está en la biblioteca o el alquiler está vencido', () => {
      const { servicios, almacen } = entorno;
      expect(servicios.bibliotecaUsuario.buscarJuegoDeUsuario(ID_DEMO, 'j4')).toBeNull();

      mutarUsuario(almacen, ID_DEMO, (demo) => {
        const alquiler = demo.juegos.find((ju) => ju.id === 'ju2');
        if (alquiler?.tipo === 'alquilado') {
          alquiler.fechaVencimiento = fechaPasada(1);
        }
      });
      expect(servicios.bibliotecaUsuario.buscarJuegoDeUsuario(ID_DEMO, 'j3')).toBeNull();
    });
  });

  describe('Ver detalle de uso de juego', () => {
    it('devuelve los datos de uso de un juego comprado y de uno alquilado', () => {
      const { servicios } = entorno;
      const comprado = servicios.bibliotecaUsuario.verDetalleDeUso(ID_DEMO, 'ju1');
      const alquilado = servicios.bibliotecaUsuario.verDetalleDeUso(ID_DEMO, 'ju2');

      expect(comprado).toMatchObject({
        id: 'ju1',
        idJuego: 'j1',
        tipo: 'comprado',
        instalado: true,
        horasJugadas: 3.5,
        devueltoPreviamente: false,
      });
      expect(alquilado).toMatchObject({
        id: 'ju2',
        idJuego: 'j3',
        tipo: 'alquilado',
        vecesAlquilado: 1,
      });
      expect(alquilado?.tipo === 'alquilado' && alquilado.fechaVencimiento).toBeTruthy();
      expect(servicios.bibliotecaUsuario.verDetalleDeUso(ID_DEMO, 'no-existe')).toBeNull();
      expect(servicios.bibliotecaUsuario.verDetalleDeUso('u999', 'ju1')).toBeNull();
    });
  });

  describe('Devolver juego', () => {
    it('acepta la devolución de un juego comprado con valoración negativa y menos de 15 días', () => {
      const { servicios } = entorno;
      const juegoComprado = juego(servicios, 'j1');
      const precio = precioCompra(juegoComprado);
      const statsAntes = { ...juegoComprado.estadistica };
      const pagosAntes = servicios.paypal.obtenerPagos().length;

      const valoracion = servicios.biblioteca.realizarValoracion(
        ID_DEMO,
        'j1',
        false,
        'No me ha gustado',
      );
      expect(valoracion.ok).toBe(true);

      const resultado = servicios.bibliotecaUsuario.devolverJuego(ID_DEMO, 'ju1');

      expect(resultado.ok).toBe(true);
      expect(resultado.datos?.importe).toBe(precio);

      const demo = usuario(servicios, ID_DEMO);
      const compra = demo.juegos.find((ju) => ju.id === 'ju1');
      expect(compra?.tipo === 'comprado' && compra.devueltoPreviamente).toBe(true);
      expect(compra && esJuegoUsuarioActivo(compra)).toBe(false);

      const juegoDespues = juego(servicios, 'j1');
      expect(juegoDespues.estadistica.numVentas).toBe(statsAntes.numVentas - 1);
      expect(juegoDespues.estadistica.dineroRecaudado).toBe(
        redondear(statsAntes.dineroRecaudado - precio),
      );
      expect(juegoDespues.estadistica.horasJugadas).toBe(statsAntes.horasJugadas);

      const pagos = servicios.paypal.obtenerPagos();
      expect(pagos.length).toBe(pagosAntes + 1);
      expect(pagos[pagos.length - 1]).toMatchObject({
        idOrigen: 'SISTEMA',
        idDestino: ID_DEMO,
        concepto: 'DEVOLUCION:j1',
        importe: precio,
      });

      const repetida = servicios.bibliotecaUsuario.devolverJuego(ID_DEMO, 'ju1');
      expect(repetida.ok).toBe(false);
      expect(repetida.mensaje).toMatch(/ya fue devuelto/i);
    });

    it('rechaza la devolución de un juego alquilado', () => {
      const resultado = entorno.servicios.bibliotecaUsuario.devolverJuego(ID_DEMO, 'ju2');
      expect(resultado.ok).toBe(false);
      expect(resultado.mensaje).toMatch(/no ha sido comprado/i);
    });

    it('rechaza la devolución sin valoración negativa o con valoración positiva', () => {
      const { servicios } = entorno;
      const sinValoracion = servicios.bibliotecaUsuario.devolverJuego(ID_DEMO, 'ju1');
      expect(sinValoracion.ok).toBe(false);
      expect(sinValoracion.mensaje).toMatch(/valoración negativa/i);

      const positivo = servicios.biblioteca.realizarValoracion(ID_DEMO, 'j1', true, '');
      expect(positivo.ok).toBe(true);
      const conPositiva = servicios.bibliotecaUsuario.devolverJuego(ID_DEMO, 'ju1');
      expect(conPositiva.ok).toBe(false);
      expect(conPositiva.mensaje).toMatch(/valoración negativa/i);
    });

    it('rechaza la devolución si han pasado más de 15 días desde la compra', () => {
      const { servicios, almacen } = entorno;
      mutarUsuario(almacen, ID_DEMO, (demo) => {
        const compra = demo.juegos.find((ju) => ju.id === 'ju1');
        if (compra) compra.fecha = fechaPasada(16);
      });
      servicios.biblioteca.realizarValoracion(ID_DEMO, 'j1', false, '');

      const resultado = servicios.bibliotecaUsuario.devolverJuego(ID_DEMO, 'ju1');
      expect(resultado.ok).toBe(false);
      expect(resultado.mensaje).toMatch(/15 días/i);
    });
  });

  describe('Extender alquiler', () => {
    it('amplía la fecha de vencimiento, cobra la extensión y actualiza el acumulado', () => {
      const { servicios } = entorno;
      const juegoAlquilado = juego(servicios, 'j3');
      const precio = precioDeAlquiler(juegoAlquilado);
      const statsAntes = { ...juegoAlquilado.estadistica };
      const demoAntes = usuario(servicios, ID_DEMO);
      const alquilerAntes = demoAntes.juegos.find((ju) => ju.id === 'ju2');
      const acumuladoAntes =
        alquilerAntes?.tipo === 'alquilado' ? alquilerAntes.importeAcumulado : 0;
      const nuevaFecha = fechaFutura(10);

      const resultado = servicios.bibliotecaUsuario.extenderAlquiler(
        ID_DEMO,
        'ju2',
        nuevaFecha,
      );

      expect(resultado.ok).toBe(true);
      expect(resultado.datos).toEqual({ importe: precio, fechaVencimiento: nuevaFecha });

      const demo = usuario(servicios, ID_DEMO);
      const alquiler = demo.juegos.find((ju) => ju.id === 'ju2');
      expect(alquiler?.tipo).toBe('alquilado');
      if (alquiler?.tipo === 'alquilado') {
        expect(alquiler.fechaVencimiento).toBe(nuevaFecha);
        expect(alquiler.importeAcumulado).toBe(redondear(acumuladoAntes + precio));
        expect(alquiler.precio).toBe(precio);
      }

      const juegoDespues = juego(servicios, 'j3');
      expect(juegoDespues.estadistica.numAlquileres).toBe(statsAntes.numAlquileres + 1);
      expect(juegoDespues.estadistica.dineroRecaudado).toBe(
        redondear(statsAntes.dineroRecaudado + precio),
      );

      const pagos = servicios.paypal.obtenerPagos();
      expect(pagos[pagos.length - 1]).toMatchObject({
        idOrigen: ID_DEMO,
        idDestino: 'SISTEMA',
        concepto: `EXTENSION:${juegoAlquilado.nombre}`,
        importe: precio,
      });
    });

    it('rechaza fechas no válidas, juegos comprados y alquileres vencidos', () => {
      const { servicios, almacen } = entorno;
      const fechaInvalida = servicios.bibliotecaUsuario.extenderAlquiler(
        ID_DEMO,
        'ju2',
        'no-es-una-fecha',
      );
      const fechaAnterior = servicios.bibliotecaUsuario.extenderAlquiler(
        ID_DEMO,
        'ju2',
        fechaFutura(1),
      );
      const comprado = servicios.bibliotecaUsuario.extenderAlquiler(
        ID_DEMO,
        'ju1',
        fechaFutura(10),
      );
      const inexistente = servicios.bibliotecaUsuario.extenderAlquiler(
        ID_DEMO,
        'no-existe',
        fechaFutura(10),
      );

      expect(fechaInvalida.ok).toBe(false);
      expect(fechaAnterior.ok).toBe(false);
      expect(fechaAnterior.mensaje).toMatch(/posterior/i);
      expect(comprado.ok).toBe(false);
      expect(comprado.mensaje).toMatch(/alquilado/i);
      expect(inexistente.ok).toBe(false);

      mutarUsuario(almacen, ID_DEMO, (demo) => {
        const alquiler = demo.juegos.find((ju) => ju.id === 'ju2');
        if (alquiler?.tipo === 'alquilado') alquiler.fechaVencimiento = fechaPasada(1);
      });
      const vencido = servicios.bibliotecaUsuario.extenderAlquiler(
        ID_DEMO,
        'ju2',
        fechaFutura(10),
      );
      expect(vencido.ok).toBe(false);
      expect(vencido.mensaje).toMatch(/vencido/i);
    });
  });

  describe('Instalar', () => {
    it('instala un juego comprado y rechaza instalarlo dos veces', () => {
      const { servicios } = entorno;
      servicios.biblioteca.comprar(ID_DEMO, 'j4');
      let demo = usuario(servicios, ID_DEMO);
      const compra = demo.juegos.find((ju) => ju.idJuego === 'j4');
      expect(compra?.instalado).toBe(false);

      const resultado = servicios.bibliotecaUsuario.instalar(ID_DEMO, compra!.id);
      expect(resultado.ok).toBe(true);

      demo = usuario(servicios, ID_DEMO);
      expect(demo.juegos.find((ju) => ju.id === compra!.id)?.instalado).toBe(true);

      const repetido = servicios.bibliotecaUsuario.instalar(ID_DEMO, compra!.id);
      expect(repetido.ok).toBe(false);
      expect(repetido.mensaje).toMatch(/ya está instalado/i);
      expect(servicios.bibliotecaUsuario.instalar(ID_DEMO, 'no-existe').ok).toBe(false);
    });

    it('rechaza instalar un alquiler vencido', () => {
      const { servicios, almacen } = entorno;
      mutarUsuario(almacen, ID_DEMO, (demo) => {
        const alquiler = demo.juegos.find((ju) => ju.id === 'ju2');
        if (alquiler?.tipo === 'alquilado') alquiler.fechaVencimiento = fechaPasada(1);
      });
      const resultado = servicios.bibliotecaUsuario.instalar(ID_DEMO, 'ju2');
      expect(resultado.ok).toBe(false);
      expect(resultado.mensaje).toMatch(/no está disponible/i);
    });
  });

  describe('Desinstalar', () => {
    it('desinstala un juego instalado y rechaza hacerlo si no lo está', () => {
      const { servicios } = entorno;
      const resultado = servicios.bibliotecaUsuario.desinstalar(ID_DEMO, 'ju1');
      expect(resultado.ok).toBe(true);
      expect(usuario(servicios, ID_DEMO).juegos.find((ju) => ju.id === 'ju1')?.instalado).toBe(
        false,
      );

      const repetido = servicios.bibliotecaUsuario.desinstalar(ID_DEMO, 'ju1');
      expect(repetido.ok).toBe(false);
      expect(repetido.mensaje).toMatch(/no está instalado/i);
      expect(servicios.bibliotecaUsuario.desinstalar(ID_DEMO, 'no-existe').ok).toBe(false);
    });
  });

  describe('Jugar', () => {
    it('suma una hora de juego al juego de usuario y a las estadísticas del juego', () => {
      const { servicios } = entorno;
      const statsAntes = juego(servicios, 'j1').estadistica.horasJugadas;

      const resultado = servicios.bibliotecaUsuario.jugar(ID_DEMO, 'ju1');

      expect(resultado.ok).toBe(true);
      expect(resultado.datos).toEqual({ horasJugadas: 4.5, horasSesion: 1 });
      expect(usuario(servicios, ID_DEMO).juegos.find((ju) => ju.id === 'ju1')?.horasJugadas).toBe(
        4.5,
      );
      expect(juego(servicios, 'j1').estadistica.horasJugadas).toBe(statsAntes + 1);
    });

    it('rechaza jugar si el juego no está instalado o no existe en la biblioteca', () => {
      const { servicios } = entorno;
      servicios.bibliotecaUsuario.desinstalar(ID_DEMO, 'ju2');
      const sinInstalar = servicios.bibliotecaUsuario.jugar(ID_DEMO, 'ju2');
      expect(sinInstalar.ok).toBe(false);
      expect(sinInstalar.mensaje).toMatch(/instalar/i);

      servicios.bibliotecaUsuario.desinstalar(ID_DEMO, 'ju1');
      const desinstalado = servicios.bibliotecaUsuario.jugar(ID_DEMO, 'ju1');
      expect(desinstalado.ok).toBe(false);
      expect(desinstalado.mensaje).toMatch(/instalar/i);
      expect(servicios.bibliotecaUsuario.jugar(ID_DEMO, 'no-existe').ok).toBe(false);
    });
  });
});
