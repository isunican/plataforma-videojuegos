import { beforeEach, describe, expect, it } from 'vitest';
import type { TipoGenero } from '../dominio/tipos';
import {
  precioAlquiler,
  precioVenta,
  redondear,
} from '../dominio/reglas';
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

describe('Casos de uso · Gestión de biblioteca global', () => {
  let entorno: Entorno;

  beforeEach(() => {
    entorno = crearEntorno();
  });

  describe('Buscar juego', () => {
    it('lista todos los juegos de la biblioteca global', () => {
      const { servicios } = entorno;
      const todos = servicios.busqueda.listarJuegos();

      expect(todos.length).toBeGreaterThanOrEqual(5);
      expect(servicios.busqueda.buscarJuegoPorTitulo('').map((j) => j.id)).toEqual(
        todos.map((j) => j.id),
      );
      for (const item of todos) {
        expect(item.nombre).toBeTruthy();
        expect(item.generos.length).toBeGreaterThan(0);
        expect(item.plataformas.length).toBeGreaterThan(0);
      }
    });
  });

  describe('Buscar por título', () => {
    it('encuentra juegos por una parte del título sin distinguir mayúsculas', () => {
      const { servicios } = entorno;
      const j1 = juego(servicios, 'j1');
      const fragmento = j1.nombre.slice(0, Math.max(3, Math.floor(j1.nombre.length / 2)));

      const resultados = servicios.busqueda.buscarJuegoPorTitulo(fragmento.toUpperCase());

      expect(resultados.map((j) => j.id)).toContain('j1');
    });

    it('devuelve una lista vacía cuando no hay coincidencias', () => {
      const resultados = entorno.servicios.busqueda.buscarJuegoPorTitulo(
        'zzzz-titulo-inexistente-zzzz',
      );
      expect(resultados).toEqual([]);
    });
  });

  describe('Buscar por género', () => {
    it('devuelve solo los juegos que pertenecen al género indicado', () => {
      const { servicios } = entorno;
      const j1 = juego(servicios, 'j1');
      const genero = j1.generos[0];

      const resultados = servicios.busqueda.buscarJuegoPorGenero(genero);

      expect(resultados.length).toBeGreaterThan(0);
      expect(resultados.map((j) => j.id)).toContain('j1');
      expect(resultados.every((j) => j.generos.includes(genero))).toBe(true);
    });

    it('devuelve una lista vacía para un género sin juegos', () => {
      const resultados = entorno.servicios.busqueda.buscarJuegoPorGenero(
        'GeneroInexistente' as TipoGenero,
      );
      expect(resultados).toEqual([]);
    });
  });

  describe('Ver detalle de juego', () => {
    it('devuelve la información detallada de un juego existente', () => {
      const { servicios } = entorno;
      const j1 = juego(servicios, 'j1');
      const resultado = servicios.busqueda.verDetalleJuego('j1');

      expect(resultado.ok).toBe(true);
      expect(resultado.datos).toMatchObject({
        id: 'j1',
        nombre: j1.nombre,
        descripcion: j1.descripcion,
        precioBaseVenta: j1.precioBaseVenta,
        precioBaseAlquiler: j1.precioBaseAlquiler,
      });
      expect(resultado.datos?.capturas.length).toBe(j1.capturas.length);
    });

    it('devuelve error si el juego no existe', () => {
      const resultado = entorno.servicios.busqueda.verDetalleJuego('j999');
      expect(resultado.ok).toBe(false);
      expect(resultado.mensaje).toMatch(/no existe/i);
    });
  });

  describe('Alquilar', () => {
    it('alquila un juego, registra el pago y actualiza biblioteca y estadísticas', () => {
      const { servicios } = entorno;
      const j4 = juego(servicios, 'j4');
      const precio = precioAlquiler(j4);
      const statsAntes = { ...j4.estadistica };
      const pagosAntes = servicios.paypal.obtenerPagos().length;
      const fecha = fechaFutura(7);

      const resultado = servicios.biblioteca.alquilar(ID_DEMO, 'j4', fecha);

      expect(resultado.ok).toBe(true);
      expect(resultado.datos).toEqual({ importe: precio, fechaVencimiento: fecha });

      const demo = usuario(servicios, ID_DEMO);
      const alquiler = demo.juegos.find((ju) => ju.idJuego === 'j4');
      expect(alquiler).toMatchObject({
        idJuego: 'j4',
        tipo: 'alquilado',
        precio,
        instalado: false,
        horasJugadas: 0,
        fechaVencimiento: fecha,
        importeAcumulado: precio,
        vecesAlquilado: 1,
      });

      const j4Despues = juego(servicios, 'j4');
      expect(j4Despues.estadistica.numAlquileres).toBe(statsAntes.numAlquileres + 1);
      expect(j4Despues.estadistica.dineroRecaudado).toBe(
        redondear(statsAntes.dineroRecaudado + precio),
      );

      const pagos = servicios.paypal.obtenerPagos();
      expect(pagos.length).toBe(pagosAntes + 1);
      expect(pagos[pagos.length - 1]).toMatchObject({
        idOrigen: ID_DEMO,
        idDestino: 'SISTEMA',
        concepto: `ALQUILER:${j4.nombre}`,
        importe: precio,
      });
    });

    it('rechaza alquilar un juego comprado, uno ya alquilado o con fecha pasada', () => {
      const { servicios } = entorno;
      const comprado = servicios.biblioteca.alquilar(ID_DEMO, 'j1', fechaFutura(7));
      expect(comprado.ok).toBe(false);
      expect(comprado.mensaje).toMatch(/propiedad/i);

      const pasado = servicios.biblioteca.alquilar(ID_DEMO, 'j4', fechaPasada(1));
      expect(pasado.ok).toBe(false);
      expect(pasado.mensaje).toMatch(/posterior a la fecha actual/i);

      servicios.biblioteca.alquilar(ID_DEMO, 'j4', fechaFutura(7));
      const repetido = servicios.biblioteca.alquilar(ID_DEMO, 'j4', fechaFutura(10));
      expect(repetido.ok).toBe(false);
      expect(repetido.mensaje).toMatch(/ya está alquilado/i);
    });

    it('mantiene el juego en la lista de deseados después del alquiler', () => {
      const { servicios } = entorno;
      expect(
        usuario(servicios, ID_DEMO).deseados.some((d) => d.idJuego === 'j5'),
      ).toBe(true);

      const resultado = servicios.biblioteca.alquilar(ID_DEMO, 'j5', fechaFutura(7));

      expect(resultado.ok).toBe(true);
      expect(
        usuario(servicios, ID_DEMO).deseados.some((d) => d.idJuego === 'j5'),
      ).toBe(true);
    });

    it('permite realquilar un alquiler vencido acumulando importe y número de alquileres', () => {
      const { servicios, almacen } = entorno;
      const j4 = juego(servicios, 'j4');
      const precio = precioAlquiler(j4);
      servicios.biblioteca.alquilar(ID_DEMO, 'j4', fechaFutura(2));

      mutarUsuario(almacen, ID_DEMO, (demo) => {
        const alquiler = demo.juegos.find((ju) => ju.idJuego === 'j4');
        if (alquiler?.tipo === 'alquilado') alquiler.fechaVencimiento = fechaPasada(1);
      });

      const nuevaFecha = fechaFutura(9);
      const resultado = servicios.biblioteca.alquilar(ID_DEMO, 'j4', nuevaFecha);

      expect(resultado.ok).toBe(true);
      const demo = usuario(servicios, ID_DEMO);
      const alquileres = demo.juegos.filter((ju) => ju.idJuego === 'j4');
      expect(alquileres).toHaveLength(1);
      expect(alquileres[0]).toMatchObject({
        tipo: 'alquilado',
        fechaVencimiento: nuevaFecha,
        importeAcumulado: redondear(precio * 2),
        vecesAlquilado: 2,
        precio,
      });
    });
  });

  describe('Comprar', () => {
    it('compra un juego no comprado, registra el pago y actualiza las estadísticas', () => {
      const { servicios } = entorno;
      const j2 = juego(servicios, 'j2');
      const precio = precioVenta(j2);
      const statsAntes = { ...j2.estadistica };
      const pagosAntes = servicios.paypal.obtenerPagos().length;

      const resultado = servicios.biblioteca.comprar(ID_DEMO, 'j2');

      expect(resultado.ok).toBe(true);
      expect(resultado.datos?.importe).toBe(precio);

      const demo = usuario(servicios, ID_DEMO);
      const compra = demo.juegos.find((ju) => ju.idJuego === 'j2');
      expect(compra).toMatchObject({
        idJuego: 'j2',
        tipo: 'comprado',
        precio,
        instalado: false,
        horasJugadas: 0,
        devueltoPreviamente: false,
      });

      const j2Despues = juego(servicios, 'j2');
      expect(j2Despues.estadistica.numVentas).toBe(statsAntes.numVentas + 1);
      expect(j2Despues.estadistica.dineroRecaudado).toBe(
        redondear(statsAntes.dineroRecaudado + precio),
      );

      const pagos = servicios.paypal.obtenerPagos();
      expect(pagos.length).toBe(pagosAntes + 1);
      expect(pagos[pagos.length - 1]).toMatchObject({
        idOrigen: ID_DEMO,
        idDestino: 'SISTEMA',
        concepto: `COMPRA:${j2.nombre}`,
        importe: precio,
      });
    });

    it('rechaza comprar un juego ya comprado previamente', () => {
      const resultado = entorno.servicios.biblioteca.comprar(ID_DEMO, 'j1');
      expect(resultado.ok).toBe(false);
      expect(resultado.mensaje).toMatch(/ya fue comprado/i);
    });

    it('resta el importe acumulado de alquileres y convierte el alquiler activo en comprado', () => {
      const { servicios } = entorno;
      const j3 = juego(servicios, 'j3');
      const venta = precioVenta(j3);
      const alquiler = precioAlquiler(j3);
      const importeEsperado = Math.max(0, redondear(venta - alquiler));
      const statsAntes = { ...j3.estadistica };
      const demoAntes = usuario(servicios, ID_DEMO);
      const alquilerAntes = demoAntes.juegos.find((ju) => ju.idJuego === 'j3');
      expect(alquilerAntes).toMatchObject({
        id: 'ju2',
        tipo: 'alquilado',
        importeAcumulado: alquiler,
        instalado: true,
        horasJugadas: 1.5,
      });

      const resultado = servicios.biblioteca.comprar(ID_DEMO, 'j3');

      expect(resultado.ok).toBe(true);
      expect(resultado.datos?.importe).toBe(importeEsperado);

      const demo = usuario(servicios, ID_DEMO);
      const entradasJ3 = demo.juegos.filter((ju) => ju.idJuego === 'j3');
      expect(entradasJ3).toHaveLength(1);
      expect(entradasJ3[0]).toMatchObject({
        id: 'ju2',
        idJuego: 'j3',
        tipo: 'comprado',
        precio: importeEsperado,
        instalado: true,
        horasJugadas: 1.5,
        devueltoPreviamente: false,
      });

      const j3Despues = juego(servicios, 'j3');
      expect(j3Despues.estadistica.numVentas).toBe(statsAntes.numVentas + 1);
      expect(j3Despues.estadistica.dineroRecaudado).toBe(
        redondear(statsAntes.dineroRecaudado + importeEsperado),
      );

      const pagos = servicios.paypal.obtenerPagos();
      expect(pagos[pagos.length - 1]).toMatchObject({
        concepto: `COMPRA:${j3.nombre}`,
        importe: importeEsperado,
      });
    });

    it('elimina el juego de la lista de deseados al comprarlo', () => {
      const { servicios } = entorno;
      expect(
        usuario(servicios, ID_DEMO).deseados.some((d) => d.idJuego === 'j5'),
      ).toBe(true);

      const resultado = servicios.biblioteca.comprar(ID_DEMO, 'j5');

      expect(resultado.ok).toBe(true);
      const demo = usuario(servicios, ID_DEMO);
      expect(demo.deseados.some((d) => d.idJuego === 'j5')).toBe(false);
      expect(demo.juegos.some((ju) => ju.idJuego === 'j5' && ju.tipo === 'comprado')).toBe(
        true,
      );
    });

    it('rechaza la compra si el usuario o el juego no existen', () => {
      const { servicios } = entorno;
      expect(servicios.biblioteca.comprar('u999', 'j2').ok).toBe(false);
      expect(servicios.biblioteca.comprar(ID_DEMO, 'j999').ok).toBe(false);
    });
  });

  describe('Añadir juego a la biblioteca de usuario', () => {
    it('añade un juego Comprado con todos sus campos al comprar', () => {
      const { servicios } = entorno;
      const j2 = juego(servicios, 'j2');
      const precio = precioCompra(j2);

      servicios.biblioteca.comprar(ID_DEMO, 'j2');
      const demo = usuario(servicios, ID_DEMO);
      const entradas = demo.juegos.filter((ju) => ju.idJuego === 'j2');

      expect(entradas).toHaveLength(1);
      expect(entradas[0]).toMatchObject({
        idJuego: 'j2',
        tipo: 'comprado',
        precio,
        instalado: false,
        horasJugadas: 0,
        devueltoPreviamente: false,
      });
      expect(entradas[0].id).toBeTruthy();
      expect(Number.isNaN(new Date(entradas[0].fecha).getTime())).toBe(false);
    });

    it('añade un juego Alquilado con todos sus campos al alquilar y evita duplicados', () => {
      const { servicios } = entorno;
      const j4 = juego(servicios, 'j4');
      const precio = precioDeAlquiler(j4);
      const fecha = fechaFutura(5);

      servicios.biblioteca.alquilar(ID_DEMO, 'j4', fecha);
      servicios.biblioteca.alquilar(ID_DEMO, 'j4', fechaFutura(9));

      const demo = usuario(servicios, ID_DEMO);
      const entradas = demo.juegos.filter((ju) => ju.idJuego === 'j4');
      expect(entradas).toHaveLength(1);
      expect(entradas[0]).toMatchObject({
        idJuego: 'j4',
        tipo: 'alquilado',
        precio,
        instalado: false,
        horasJugadas: 0,
        fechaVencimiento: fecha,
        importeAcumulado: precio,
        vecesAlquilado: 1,
      });
    });
  });

  describe('Pagar', () => {
    it('registra un pago válido con identificador, fecha e importe redondeado', () => {
      const { servicios } = entorno;
      const pagosAntes = servicios.paypal.obtenerPagos();
      expect(pagosAntes.length).toBeGreaterThanOrEqual(4);

      const aceptado = servicios.paypal.pagar(
        ID_DEMO,
        'SISTEMA',
        'CONCEPTO:PRUEBA',
        12.345,
      );

      expect(aceptado).toBe(true);
      const pagos = servicios.paypal.obtenerPagos();
      expect(pagos).toHaveLength(pagosAntes.length + 1);
      const pago = pagos[pagos.length - 1];
      expect(pago).toMatchObject({
        id: `p${pagosAntes.length + 1}`,
        idOrigen: ID_DEMO,
        idDestino: 'SISTEMA',
        concepto: 'CONCEPTO:PRUEBA',
        importe: 12.35,
      });
      expect(Number.isNaN(new Date(pago.fecha).getTime())).toBe(false);
    });

    it('rechaza pagos con importe no válido o datos incompletos sin registrarlos', () => {
      const { servicios } = entorno;
      const antes = servicios.paypal.obtenerPagos().length;

      expect(servicios.paypal.pagar(ID_DEMO, 'SISTEMA', 'CERO', 0)).toBe(false);
      expect(servicios.paypal.pagar(ID_DEMO, 'SISTEMA', 'NEGATIVO', -5)).toBe(false);
      expect(servicios.paypal.pagar(ID_DEMO, 'SISTEMA', 'NAN', Number.NaN)).toBe(false);
      expect(servicios.paypal.pagar('', 'SISTEMA', 'SIN ORIGEN', 10)).toBe(false);
      expect(servicios.paypal.pagar(ID_DEMO, 'SISTEMA', '', 10)).toBe(false);

      expect(servicios.paypal.obtenerPagos().length).toBe(antes);
    });
  });

  describe('Desmarcar como deseado', () => {
    it('elimina un juego de la lista de deseados y es idempotente si no estaba', () => {
      const { servicios } = entorno;
      expect(
        usuario(servicios, ID_DEMO).deseados.some((d) => d.idJuego === 'j5'),
      ).toBe(true);

      const resultado = servicios.biblioteca.desmarcarComoDeseado(ID_DEMO, 'j5');

      expect(resultado.ok).toBe(true);
      expect(servicios.biblioteca.desmarcarComoDeseado(ID_DEMO, 'j5').ok).toBe(true);
      expect(
        usuario(servicios, ID_DEMO).deseados.some((d) => d.idJuego === 'j5'),
      ).toBe(false);
      expect(servicios.biblioteca.desmarcarComoDeseado('u999', 'j5').ok).toBe(false);
    });
  });

  describe('Marcar como deseado', () => {
    it('añade un juego a deseados con aviso y guarda el precio de referencia', () => {
      const { servicios } = entorno;
      const j2 = juego(servicios, 'j2');
      const resultado = servicios.biblioteca.marcarComoDeseado(ID_DEMO, 'j2', true);

      expect(resultado.ok).toBe(true);
      const deseo = usuario(servicios, ID_DEMO).deseados.find((d) => d.idJuego === 'j2');
      expect(deseo).toMatchObject({
        idJuego: 'j2',
        aviso: true,
        precioReferencia: precioVenta(j2),
      });
      expect(deseo?.id).toBeTruthy();
      expect(deseo?.fecha).toBeTruthy();
    });

    it('permite marcar sin aviso y rechaza duplicados o juegos inexistentes', () => {
      const { servicios } = entorno;
      const sinAviso = servicios.biblioteca.marcarComoDeseado(ID_DEMO, 'j4', false);
      expect(sinAviso.ok).toBe(true);
      expect(
        usuario(servicios, ID_DEMO).deseados.find((d) => d.idJuego === 'j4')?.aviso,
      ).toBe(false);

      const duplicado = servicios.biblioteca.marcarComoDeseado(ID_DEMO, 'j5', true);
      expect(duplicado.ok).toBe(false);
      expect(duplicado.mensaje).toMatch(/ya está/i);

      expect(servicios.biblioteca.marcarComoDeseado(ID_DEMO, 'j999', true).ok).toBe(false);
      expect(servicios.biblioteca.marcarComoDeseado('u999', 'j2', true).ok).toBe(false);
    });
  });

  describe('Añadir aviso', () => {
    it('activa el aviso de bajada de precio y detecta la rebaja tras configurar un descuento', () => {
      const { servicios } = entorno;
      const deseoAntes = usuario(servicios, ID_DEMO).deseados.find((d) => d.idJuego === 'j5');
      expect(deseoAntes).toMatchObject({
        aviso: true,
        precioReferencia: precioVenta(juego(servicios, 'j5')),
      });

      const descuento = servicios.administracion.configurarDescuentos(['j5'], 40);
      expect(descuento.ok).toBe(true);

      const precioActual = precioVenta(juego(servicios, 'j5'));
      const deseoDespues = usuario(servicios, ID_DEMO).deseados.find(
        (d) => d.idJuego === 'j5',
      );
      expect(deseoDespues?.aviso).toBe(true);
      expect(precioActual).toBeLessThan(deseoDespues!.precioReferencia);
    });

    it('no genera alerta de bajada de precio si el aviso está desactivado', () => {
      const { servicios } = entorno;
      servicios.biblioteca.marcarComoDeseado(ID_DEMO, 'j4', false);
      const deseo = usuario(servicios, ID_DEMO).deseados.find((d) => d.idJuego === 'j4');
      expect(deseo?.aviso).toBe(false);

      servicios.administracion.configurarDescuentos(['j4'], 30);
      const precioActual = precioVenta(juego(servicios, 'j4'));
      expect(precioActual).toBeLessThan(deseo!.precioReferencia);
      expect(deseo?.aviso).toBe(false);
    });
  });

  describe('Realizar valoración', () => {
    it('guarda una valoración de un juego comprado, instalado y jugado', () => {
      const { servicios } = entorno;
      const resultado = servicios.biblioteca.realizarValoracion(
        ID_DEMO,
        'j1',
        true,
        '  Muy buen juego  ',
      );

      expect(resultado.ok).toBe(true);
      const demo = usuario(servicios, ID_DEMO);
      expect(demo.valoraciones).toHaveLength(1);
      expect(demo.valoraciones[0]).toMatchObject({
        idJuego: 'j1',
        voto: true,
        comentario: 'Muy buen juego',
      });
      expect(demo.valoraciones[0].id).toBeTruthy();
      expect(Number.isNaN(new Date(demo.valoraciones[0].fecha).getTime())).toBe(false);

      const publicas = servicios.busqueda.obtenerValoracionesJuego('j1');
      expect(publicas.some((v) => v.autor === 'demo' && v.esPositiva)).toBe(true);
    });

    it('rechaza valorar un juego no comprado o una segunda valoración del mismo juego', () => {
      const { servicios } = entorno;
      const alquilado = servicios.biblioteca.realizarValoracion(ID_DEMO, 'j3', true, '');
      expect(alquilado.ok).toBe(false);
      expect(alquilado.mensaje).toMatch(/no está comprado/i);

      expect(servicios.biblioteca.realizarValoracion(ID_DEMO, 'j6', true, '').ok).toBe(false);

      expect(servicios.biblioteca.realizarValoracion(ID_DEMO, 'j1', true, '').ok).toBe(true);
      const repetida = servicios.biblioteca.realizarValoracion(ID_DEMO, 'j1', false, '');
      expect(repetida.ok).toBe(false);
      expect(repetida.mensaje).toMatch(/ya has realizado/i);
    });

    it('rechaza valorar si el juego no está instalado o no se ha jugado', () => {
      const { servicios } = entorno;
      servicios.biblioteca.comprar(ID_DEMO, 'j4');
      const compra = usuario(servicios, ID_DEMO).juegos.find((ju) => ju.idJuego === 'j4')!;

      const sinInstalar = servicios.biblioteca.realizarValoracion(ID_DEMO, 'j4', true, '');
      expect(sinInstalar.ok).toBe(false);
      expect(sinInstalar.mensaje).toMatch(/no está instalado/i);

      servicios.bibliotecaUsuario.instalar(ID_DEMO, compra.id);
      const sinJugar = servicios.biblioteca.realizarValoracion(ID_DEMO, 'j4', true, '');
      expect(sinJugar.ok).toBe(false);
      expect(sinJugar.mensaje).toMatch(/no ha sido jugado/i);

      servicios.bibliotecaUsuario.jugar(ID_DEMO, compra.id);
      const valida = servicios.biblioteca.realizarValoracion(ID_DEMO, 'j4', true, '');
      expect(valida.ok).toBe(true);
    });
  });

  describe('Escribir comentario', () => {
    it('guarda el comentario opcional junto con la valoración', () => {
      const { servicios } = entorno;
      const resultado = servicios.biblioteca.realizarValoracion(
        ID_DEMO,
        'j1',
        false,
        '  No me ha gustado el control  ',
      );

      expect(resultado.ok).toBe(true);
      const valoracion = usuario(servicios, ID_DEMO).valoraciones.find(
        (v) => v.idJuego === 'j1',
      );
      expect(valoracion?.comentario).toBe('No me ha gustado el control');
      const publica = servicios.busqueda
        .obtenerValoracionesJuego('j1')
        .find((v) => v.autor === 'demo');
      expect(publica).toMatchObject({
        voto: false,
        esPositiva: false,
        comentario: 'No me ha gustado el control',
      });
    });

    it('permite guardar la valoración sin comentario', () => {
      const { servicios } = entorno;
      servicios.biblioteca.comprar(ID_DEMO, 'j4');
      const compra = usuario(servicios, ID_DEMO).juegos.find((ju) => ju.idJuego === 'j4')!;
      servicios.bibliotecaUsuario.instalar(ID_DEMO, compra.id);
      servicios.bibliotecaUsuario.jugar(ID_DEMO, compra.id);

      const resultado = servicios.biblioteca.realizarValoracion(
        ID_DEMO,
        'j4',
        false,
        '',
      );

      expect(resultado.ok).toBe(true);
      const valoracion = usuario(servicios, ID_DEMO).valoraciones.find(
        (v) => v.idJuego === 'j4',
      );
      expect(valoracion).toMatchObject({ voto: false, comentario: '' });
    });
  });
});
