import type {
  Captura,
  Juego,
  JuegoIgdb,
  PagoRegistrado,
  Usuario,
  Video,
} from '../dominio/tipos';
import { precioAlquiler, precioVenta, redondear } from '../dominio/reglas';
import juegosIgdbRaw from '../datos/juegosIgdb.json';

const DIA = 24 * 60 * 60 * 1000;

const juegosIgdb = juegosIgdbRaw as unknown as JuegoIgdb[];

/** Indica si se están usando datos reales importados de IGDB. */
export const usandoDatosIgdb = juegosIgdb.length >= 5;

/**
 * Versión de los datos semilla. Al cambiar (por ejemplo, al pasar a datos de
 * IGDB), la demo limpia el localStorage antiguo y vuelve a sembrar.
 */
export const VERSION_DATOS = usandoDatosIgdb ? 'datos-igdb-1' : 'datos-demo-1';

function haceDias(ahora: Date, dias: number): string {
  return new Date(ahora.getTime() - dias * DIA).toISOString();
}

function dentroDeDias(ahora: Date, dias: number): string {
  return new Date(ahora.getTime() + dias * DIA).toISOString();
}

function capturas(cantidad: number): Captura[] {
  return Array.from({ length: cantidad }, (_, i) => ({ id: `cap-${i + 1}` }));
}

function videos(cantidad: number): Video[] {
  return Array.from({ length: cantidad }, (_, i) => ({ id: `vid-${i + 1}` }));
}

function estadisticaVacia(): Juego['estadistica'] {
  return { numVentas: 0, numAlquileres: 0, dineroRecaudado: 0, horasJugadas: 0 };
}

function juegoEjemplo(
  id: string,
  nombre: string,
  descripcion: string,
  precioBaseVenta: number,
  precioBaseAlquiler: number,
  descuento: number,
  generos: Juego['generos'],
  plataformas: Juego['plataformas'],
): Juego {
  return {
    id,
    nombre,
    descripcion,
    precioBaseVenta,
    precioBaseAlquiler,
    descuento,
    generos,
    plataformas,
    capturas: capturas(3),
    videos: videos(1),
    estadistica: estadisticaVacia(),
  };
}

/** Datos de ejemplo (se usan mientras no haya datos reales de IGDB). */
function crearJuegosEjemplo(): Juego[] {
  return [
    juegoEjemplo(
      'j1',
      'Aetherfall',
      'Un RPG de acción de mundo abierto donde exploras islas flotantes, forjas alianzas con criaturas elementales y decides el destino de un reino al borde del colapso.',
      59.99,
      9.99,
      0,
      ['Accion', 'Rol'],
      ['windows', 'linux', 'osx'],
    ),
    juegoEjemplo(
      'j2',
      'Reinos de Ceniza',
      'Estrategia por turnos ambientada en un continente devastado por la guerra. Gestiona recursos, construye fortalezas y dirige ejércitos en batallas tácticas.',
      49.99,
      7.99,
      20,
      ['Rol', 'Estrategia'],
      ['windows', 'osx'],
    ),
    juegoEjemplo(
      'j3',
      'Neon Drift',
      'Carreras arcade a toda velocidad por circuitos cyberpunk. Domina el derrape, personaliza tu vehículo y compite en ligas nocturnas.',
      29.99,
      4.99,
      0,
      ['Deportivo', 'Accion'],
      ['windows', 'linux'],
    ),
    juegoEjemplo(
      'j4',
      'Crónicas de Eldoria',
      'Una aventura de rol clásica con combates por turnos, mazmorras llenas de secretos y una historia de cinco reinos entrelazados.',
      39.99,
      6.99,
      0,
      ['Rol', 'Estrategia'],
      ['windows', 'linux', 'osx'],
    ),
    juegoEjemplo(
      'j5',
      'Liga Estelar',
      'Fútbol futurista con equipos de toda la galaxia. Partidos rápidos, habilidades especiales y un modo carrera cooperativo.',
      24.99,
      4.99,
      10,
      ['Deportivo'],
      ['windows', 'linux', 'osx'],
    ),
    juegoEjemplo(
      'j6',
      'Sombras del Imperio',
      'Intriga política y estrategia en tiempo real. Infiltra espías, controla facciones y sobrevive a una corte llena de traiciones.',
      44.99,
      7.49,
      0,
      ['Estrategia', 'Rol'],
      ['windows', 'osx'],
    ),
    juegoEjemplo(
      'j7',
      'Coloso de Acero',
      'Combates cuerpo a cuerpo entre mechas gigantes. Aprende patrones, encadena golpes y destruye la armadura de tus rivales.',
      34.99,
      5.99,
      0,
      ['Lucha', 'Accion'],
      ['windows', 'linux'],
    ),
    juegoEjemplo(
      'j8',
      'Sinfonía de Guerra',
      'Estrategia táctica por turnos con escuadrones únicos y un sistema de moral dinámico. Cada decisión cambia el campo de batalla.',
      19.99,
      3.99,
      0,
      ['Estrategia', 'Lucha'],
      ['windows', 'linux'],
    ),
  ];
}

/**
 * Convierte los juegos descargados de IGDB al modelo Juego.
 * IGDB no proporciona precios ni descuentos: se asignan valores de demo
 * deterministas según la posición en el catálogo.
 */
function crearJuegosDesdeIgdb(): Juego[] {
  const preciosVenta = [59.99, 49.99, 39.99, 29.99, 49.99, 39.99, 59.99, 29.99, 49.99, 39.99, 59.99, 29.99];
  const preciosAlquiler = [9.99, 7.99, 6.99, 4.99, 7.99, 6.99, 9.99, 4.99, 7.99, 6.99, 9.99, 4.99];

  return juegosIgdb.slice(0, 12).map((item, indice) => {
    const posicion = indice % preciosVenta.length;
    const precioBaseVenta = preciosVenta[posicion];
    const precioBaseAlquiler = preciosAlquiler[posicion];
    const descuento = indice % 5 === 1 ? 20 : indice % 6 === 3 ? 10 : 0;

    return {
      id: `j${indice + 1}`,
      nombre: item.nombre,
      descripcion: item.descripcion,
      precioBaseVenta,
      precioBaseAlquiler,
      descuento,
      generos: [...item.generos],
      plataformas: [...item.plataformas],
      capturas: (item.capturas ?? []).map((captura) => ({ ...captura })),
      videos: (item.videos ?? []).map((video) => ({ ...video })),
      estadistica: estadisticaVacia(),
      portadaUrl: item.portadaUrl,
      igdbId: item.igdbId,
      igdbUrl: item.igdbUrl,
      lanzamiento: item.lanzamiento,
    };
  });
}

interface DatosIniciales {
  juegos: Juego[];
  usuarios: Usuario[];
  pagos: PagoRegistrado[];
}

/**
 * Construye de una sola vez los datos iniciales coherentes: catálogo, usuarios
 * de demostración, estadísticas y pagos asociados a las operaciones sembradas.
 */
function construirDatosIniciales(ahora: Date = new Date()): DatosIniciales {
  const juegos = usandoDatosIgdb ? crearJuegosDesdeIgdb() : crearJuegosEjemplo();

  const jPrincipal = juegos[0];
  const jSecundario = juegos[1];
  const jAlquiler = juegos[2];
  const jDeseado = juegos[4];

  const precioCompraPrincipal = precioVenta(jPrincipal);
  const precioCompraSecundario = precioVenta(jSecundario);
  const precioAlquilerJuego = precioAlquiler(jAlquiler);
  const precioReferenciaDeseado = precioVenta(jDeseado);

  const admin: Usuario = {
    id: 'u1',
    nombre: 'admin',
    password: 'admin',
    rol: 'administrador',
    juegos: [],
    deseados: [],
    valoraciones: [],
  };

  const demo: Usuario = {
    id: 'u2',
    nombre: 'demo',
    password: 'demo',
    rol: 'usuario',
    juegos: [
      {
        id: 'ju1',
        idJuego: jPrincipal.id,
        tipo: 'comprado',
        fecha: haceDias(ahora, 3),
        precio: precioCompraPrincipal,
        instalado: true,
        horasJugadas: 3.5,
        devueltoPreviamente: false,
      },
      {
        id: 'ju2',
        idJuego: jAlquiler.id,
        tipo: 'alquilado',
        fecha: haceDias(ahora, 1),
        precio: precioAlquilerJuego,
        instalado: true,
        horasJugadas: 1.5,
        fechaVencimiento: dentroDeDias(ahora, 5),
        importeAcumulado: precioAlquilerJuego,
        vecesAlquilado: 1,
      },
    ],
    deseados: [
      {
        id: 'd1',
        idJuego: jDeseado.id,
        aviso: true,
        precioReferencia: precioReferenciaDeseado,
        fecha: haceDias(ahora, 2),
      },
    ],
    valoraciones: [],
  };

  const ana: Usuario = {
    id: 'u3',
    nombre: 'ana',
    password: 'ana',
    rol: 'usuario',
    juegos: [
      {
        id: 'ju3',
        idJuego: jPrincipal.id,
        tipo: 'comprado',
        fecha: haceDias(ahora, 20),
        precio: precioCompraPrincipal,
        instalado: true,
        horasJugadas: 12,
        devueltoPreviamente: false,
      },
      {
        id: 'ju4',
        idJuego: jSecundario.id,
        tipo: 'comprado',
        fecha: haceDias(ahora, 8),
        precio: precioCompraSecundario,
        instalado: true,
        horasJugadas: 8,
        devueltoPreviamente: false,
      },
    ],
    deseados: [],
    valoraciones: [
      {
        id: 'v1',
        idJuego: jPrincipal.id,
        voto: true,
        comentario: 'Una experiencia muy recomendable, con mucho contenido y buen acabado.',
        fecha: haceDias(ahora, 5),
      },
      {
        id: 'v2',
        idJuego: jSecundario.id,
        voto: true,
        comentario: 'Muy entretenido y con una curva de aprendizaje muy bien llevada.',
        fecha: haceDias(ahora, 2),
      },
    ],
  };

  const usuarios = [admin, demo, ana];

  // Estadísticas y pagos sembrados a partir de las operaciones anteriores.
  const estadisticas = new Map<string, Juego['estadistica']>(
    juegos.map((juego) => [juego.id, estadisticaVacia()]),
  );
  const pagos: PagoRegistrado[] = [];

  for (const usuario of [demo, ana]) {
    for (const ju of usuario.juegos) {
      const juego = juegos.find((j) => j.id === ju.idJuego);
      const estadistica = estadisticas.get(ju.idJuego);
      if (!juego || !estadistica) continue;

      if (ju.tipo === 'comprado') {
        estadistica.numVentas += 1;
        estadistica.dineroRecaudado = redondear(estadistica.dineroRecaudado + ju.precio);
        estadistica.horasJugadas = redondear(estadistica.horasJugadas + ju.horasJugadas);
        pagos.push({
          id: `p${pagos.length + 1}`,
          fecha: ju.fecha,
          idOrigen: usuario.id,
          idDestino: 'SISTEMA',
          concepto: `COMPRA:${juego.nombre}`,
          importe: ju.precio,
        });
      } else {
        estadistica.numAlquileres += 1;
        estadistica.dineroRecaudado = redondear(
          estadistica.dineroRecaudado + ju.importeAcumulado,
        );
        estadistica.horasJugadas = redondear(estadistica.horasJugadas + ju.horasJugadas);
        pagos.push({
          id: `p${pagos.length + 1}`,
          fecha: ju.fecha,
          idOrigen: usuario.id,
          idDestino: 'SISTEMA',
          concepto: `ALQUILER:${juego.nombre}`,
          importe: ju.importeAcumulado,
        });
      }
    }
  }

  for (const juego of juegos) {
    juego.estadistica = estadisticas.get(juego.id) ?? estadisticaVacia();
  }

  return { juegos, usuarios, pagos };
}

export function crearJuegosIniciales(): Juego[] {
  return construirDatosIniciales().juegos;
}

export function crearUsuariosIniciales(ahora: Date = new Date()): Usuario[] {
  return construirDatosIniciales(ahora).usuarios;
}

export function crearPagosIniciales(ahora: Date = new Date()): PagoRegistrado[] {
  return construirDatosIniciales(ahora).pagos;
}
