import { beforeEach, describe, expect, it } from 'vitest';
import { ETIQUETA_GENERO } from '../dominio/tipos';
import { precioAlquiler, precioVenta, redondear } from '../dominio/reglas';
import {
  crearEntorno,
  datosJuego,
  fechaFutura,
  ID_ANA,
  ID_DEMO,
  juego,
  precioCompra,
  usuario,
  type Entorno,
} from './ayudas';

describe('Casos de uso · Administración de biblioteca global', () => {
  let entorno: Entorno;

  beforeEach(() => {
    entorno = crearEntorno();
  });

  describe('Buscar juego avanzada', () => {
    it('filtra por plataforma, género y combinación de criterios', () => {
      const { servicios } = entorno;
      const todos = servicios.administracion.buscarJuegoAvanzada('');
      expect(todos.length).toBe(servicios.busqueda.listarJuegos().length);

      const windows = servicios.administracion.buscarJuegoAvanzada('WINDOWS');
      expect(windows.length).toBeGreaterThan(0);
      expect(windows.every((j) => j.plataformas.includes('windows'))).toBe(true);

      const j1 = juego(servicios, 'j1');
      const genero = j1.generos[0];
      const etiqueta = ETIQUETA_GENERO[genero];
      const porGenero = servicios.administracion.buscarJuegoAvanzada(etiqueta);
      expect(porGenero.length).toBeGreaterThan(0);
      expect(porGenero.map((j) => j.id)).toContain('j1');

      const primeraPalabra = j1.nombre.split(/\s+/)[0];
      const combinada = servicios.administracion.buscarJuegoAvanzada(
        `${primeraPalabra} ${etiqueta}`,
      );
      expect(combinada.map((j) => j.id)).toContain('j1');
    });

    it('devuelve una lista vacía si no hay coincidencias', () => {
      const resultados = entorno.servicios.administracion.buscarJuegoAvanzada(
        'zzzz-inexistente-zzzz',
      );
      expect(resultados).toEqual([]);
    });
  });

  describe('Crear juego', () => {
    it('crea un juego con identificador, campos por defecto y estadísticas a cero', () => {
      const { servicios } = entorno;
      const antes = servicios.busqueda.listarJuegos().length;
      const datos = datosJuego({
        nombre: '  Juego de Prueba  ',
        descripcion: '  Descripción de prueba para el catálogo.  ',
        precioBaseVenta: 19.99,
        precioBaseAlquiler: 3.99,
        descuento: 5,
        generos: ['Accion', 'Rol'],
        plataformas: ['windows', 'linux'],
        capturas: 2,
        videos: 1,
      });

      const resultado = servicios.administracion.crearJuego(datos);

      expect(resultado.ok).toBe(true);
      const creado = resultado.datos!;
      expect(creado.id).toMatch(/^j\d+$/);
      expect(servicios.busqueda.listarJuegos()).toHaveLength(antes + 1);
      expect(creado).toMatchObject({
        nombre: 'Juego de Prueba',
        descripcion: 'Descripción de prueba para el catálogo.',
        precioBaseVenta: 19.99,
        precioBaseAlquiler: 3.99,
        descuento: 5,
        generos: ['Accion', 'Rol'],
        plataformas: ['windows', 'linux'],
        estadistica: {
          numVentas: 0,
          numAlquileres: 0,
          dineroRecaudado: 0,
          horasJugadas: 0,
        },
      });
      expect(creado.capturas).toHaveLength(2);
      expect(creado.videos).toHaveLength(1);
      expect(juego(servicios, creado.id).nombre).toBe('Juego de Prueba');
    });

    it('rechaza datos inválidos sin añadir el juego', () => {
      const { servicios } = entorno;
      const antes = servicios.busqueda.listarJuegos().length;
      const casosInvalidos = [
        datosJuego({ nombre: ' ' }),
        datosJuego({ descripcion: 'abc' }),
        datosJuego({ precioBaseVenta: -1 }),
        datosJuego({ precioBaseAlquiler: Number.NaN }),
        datosJuego({ descuento: 101 }),
        datosJuego({ generos: [] }),
        datosJuego({ plataformas: [] }),
        datosJuego({ capturas: -1 }),
        datosJuego({ videos: 1.5 }),
      ];

      for (const datos of casosInvalidos) {
        const resultado = servicios.administracion.crearJuego(datos);
        expect(resultado.ok).toBe(false);
        expect(resultado.mensaje.length).toBeGreaterThan(0);
      }
      expect(servicios.busqueda.listarJuegos()).toHaveLength(antes);
    });
  });

  describe('Modificar juego', () => {
    it('actualiza los datos del juego conservando sus estadísticas', () => {
      const { servicios } = entorno;
      const original = juego(servicios, 'j1');
      const estadisticaOriginal = { ...original.estadistica };

      const resultado = servicios.administracion.modificarJuego(
        'j1',
        datosJuego({
          nombre: 'Juego Editado',
          descripcion: 'Nueva descripción del juego editado.',
          precioBaseVenta: 29.99,
          precioBaseAlquiler: 4.99,
          descuento: 15,
          generos: ['Rol', 'Estrategia'],
          plataformas: ['linux', 'osx'],
          capturas: 1,
          videos: 0,
        }),
      );

      expect(resultado.ok).toBe(true);
      const actualizado = juego(servicios, 'j1');
      expect(actualizado).toMatchObject({
        id: 'j1',
        nombre: 'Juego Editado',
        descripcion: 'Nueva descripción del juego editado.',
        precioBaseVenta: 29.99,
        precioBaseAlquiler: 4.99,
        descuento: 15,
        generos: ['Rol', 'Estrategia'],
        plataformas: ['linux', 'osx'],
        estadistica: estadisticaOriginal,
      });
      expect(actualizado.capturas).toHaveLength(1);
      expect(actualizado.videos).toHaveLength(0);
    });

    it('rechaza juegos inexistentes o datos inválidos sin modificar el juego', () => {
      const { servicios } = entorno;
      const original = juego(servicios, 'j1');

      expect(servicios.administracion.modificarJuego('j999', datosJuego()).ok).toBe(false);
      const invalido = servicios.administracion.modificarJuego(
        'j1',
        datosJuego({ nombre: '' }),
      );
      expect(invalido.ok).toBe(false);
      expect(juego(servicios, 'j1').nombre).toBe(original.nombre);
    });
  });

  describe('Borrar juego', () => {
    it('elimina el juego y limpia las referencias en usuarios y valoraciones', () => {
      const { servicios } = entorno;
      const anaAntes = usuario(servicios, ID_ANA);
      expect(anaAntes.juegos.some((ju) => ju.idJuego === 'j2')).toBe(true);
      expect(anaAntes.valoraciones.some((v) => v.idJuego === 'j2')).toBe(true);

      const resultado = servicios.administracion.eliminarJuego('j2');

      expect(resultado.ok).toBe(true);
      expect(servicios.busqueda.listarJuegos().some((j) => j.id === 'j2')).toBe(false);
      expect(servicios.busqueda.verDetalleJuego('j2').ok).toBe(false);
      const anaDespues = usuario(servicios, ID_ANA);
      expect(anaDespues.juegos.some((ju) => ju.idJuego === 'j2')).toBe(false);
      expect(anaDespues.deseados.some((d) => d.idJuego === 'j2')).toBe(false);
      expect(anaDespues.valoraciones.some((v) => v.idJuego === 'j2')).toBe(false);
    });

    it('limpia la lista de deseados de los usuarios al borrar un juego', () => {
      const { servicios } = entorno;
      expect(
        usuario(servicios, ID_DEMO).deseados.some((d) => d.idJuego === 'j5'),
      ).toBe(true);

      const resultado = servicios.administracion.eliminarJuego('j5');

      expect(resultado.ok).toBe(true);
      expect(
        usuario(servicios, ID_DEMO).deseados.some((d) => d.idJuego === 'j5'),
      ).toBe(false);
    });

    it('devuelve error si el juego a borrar no existe', () => {
      const resultado = entorno.servicios.administracion.eliminarJuego('j999');
      expect(resultado.ok).toBe(false);
      expect(resultado.mensaje).toMatch(/no existe/i);
    });
  });

  describe('Ver estadísticas', () => {
    it('permite consultar tanto totales globales como por juego', () => {
      const { servicios } = entorno;
      const global = servicios.administracion.verEstadisticasGlobales();
      const porJuego = servicios.administracion.verEstadisticasDeJuego('j1');

      expect(global).toEqual(
        expect.objectContaining({
          numVentas: expect.any(Number),
          numAlquileres: expect.any(Number),
          dineroRecaudado: expect.any(Number),
          horasJugadas: expect.any(Number),
        }),
      );
      expect(porJuego.ok).toBe(true);
      expect(porJuego.datos).toEqual(
        expect.objectContaining({
          numVentas: expect.any(Number),
          numAlquileres: expect.any(Number),
          dineroRecaudado: expect.any(Number),
          horasJugadas: expect.any(Number),
        }),
      );
    });

    describe('Ver estadísticas globales', () => {
      it('agrega las estadísticas de todos los juegos y se actualiza con las operaciones', () => {
        const { servicios } = entorno;
        const sumarJuegos = () =>
          servicios.busqueda.listarJuegos().reduce(
            (total, item) => ({
              numVentas: total.numVentas + item.estadistica.numVentas,
              numAlquileres: total.numAlquileres + item.estadistica.numAlquileres,
              dineroRecaudado: redondear(
                total.dineroRecaudado + item.estadistica.dineroRecaudado,
              ),
              horasJugadas: redondear(total.horasJugadas + item.estadistica.horasJugadas),
            }),
            { numVentas: 0, numAlquileres: 0, dineroRecaudado: 0, horasJugadas: 0 },
          );

        const inicial = servicios.administracion.verEstadisticasGlobales();
        expect(inicial).toEqual(sumarJuegos());
        expect(inicial.numVentas).toBe(3);
        expect(inicial.numAlquileres).toBe(1);

        const j2 = juego(servicios, 'j2');
        const importeCompra = precioCompra(j2);
        const j4 = juego(servicios, 'j4');
        const importeAlquiler = precioAlquiler(j4);

        servicios.biblioteca.comprar(ID_DEMO, 'j2');
        servicios.biblioteca.alquilar(ID_DEMO, 'j4', fechaFutura(5));

        const actualizada = servicios.administracion.verEstadisticasGlobales();
        expect(actualizada.numVentas).toBe(4);
        expect(actualizada.numAlquileres).toBe(2);
        expect(actualizada.dineroRecaudado).toBe(
          redondear(inicial.dineroRecaudado + importeCompra + importeAlquiler),
        );
      });
    });

    describe('Ver estadísticas de juego', () => {
      it('devuelve las estadísticas del juego y refleja nuevas operaciones sobre él', () => {
        const { servicios } = entorno;
        const j2 = juego(servicios, 'j2');
        const inicial = servicios.administracion.verEstadisticasDeJuego('j2');
        expect(inicial.ok).toBe(true);
        expect(inicial.datos).toEqual(j2.estadistica);

        const precio = precioVenta(j2);
        servicios.biblioteca.comprar(ID_DEMO, 'j2');
        const actualizada = servicios.administracion.verEstadisticasDeJuego('j2');

        expect(actualizada.ok).toBe(true);
        expect(actualizada.datos).toEqual({
          numVentas: j2.estadistica.numVentas + 1,
          numAlquileres: j2.estadistica.numAlquileres,
          dineroRecaudado: redondear(j2.estadistica.dineroRecaudado + precio),
          horasJugadas: j2.estadistica.horasJugadas,
        });
        expect(servicios.administracion.verEstadisticasDeJuego('j999').ok).toBe(false);
      });
    });
  });

  describe('Configurar descuentos', () => {
    it('aplica el descuento a todos los juegos seleccionados y actualiza sus precios', () => {
      const { servicios } = entorno;
      const j1Antes = juego(servicios, 'j1');
      const j2Antes = juego(servicios, 'j2');

      const resultado = servicios.administracion.configurarDescuentos(['j1', 'j2'], 30);

      expect(resultado.ok).toBe(true);
      const j1 = juego(servicios, 'j1');
      const j2 = juego(servicios, 'j2');
      expect(j1.descuento).toBe(30);
      expect(j2.descuento).toBe(30);
      expect(precioVenta(j1)).toBe(redondear(j1.precioBaseVenta * 0.7));
      expect(precioVenta(j2)).toBe(redondear(j2.precioBaseVenta * 0.7));
      expect(j1.estadistica).toEqual(j1Antes.estadistica);
      expect(j2.estadistica).toEqual(j2Antes.estadistica);
    });

    it('rechaza descuentos fuera de rango, listas vacías y juegos inexistentes sin cambios parciales', () => {
      const { servicios } = entorno;
      const descuentoInicial = juego(servicios, 'j1').descuento;

      expect(servicios.administracion.configurarDescuentos([], 10).ok).toBe(false);
      expect(servicios.administracion.configurarDescuentos(['j1'], -1).ok).toBe(false);
      expect(servicios.administracion.configurarDescuentos(['j1'], 101).ok).toBe(false);
      const inexistente = servicios.administracion.configurarDescuentos(
        ['j1', 'j999'],
        25,
      );
      expect(inexistente.ok).toBe(false);
      expect(juego(servicios, 'j1').descuento).toBe(descuentoInicial);
    });
  });
});
