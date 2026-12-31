import type { Juego, PagoRegistrado, Usuario } from '../dominio/tipos';
import { precioVenta } from '../dominio/reglas';

const DIA = 24 * 60 * 60 * 1000;

function haceDias(ahora: Date, dias: number): string {
  return new Date(ahora.getTime() - dias * DIA).toISOString();
}

function dentroDeDias(ahora: Date, dias: number): string {
  return new Date(ahora.getTime() + dias * DIA).toISOString();
}

function capturas(cantidad: number) {
  return Array.from({ length: cantidad }, (_, i) => ({ id: `cap-${i + 1}` }));
}

function videos(cantidad: number) {
  return Array.from({ length: cantidad }, (_, i) => ({ id: `vid-${i + 1}` }));
}

function juego(
  id: string,
  nombre: string,
  descripcion: string,
  precioBaseVenta: number,
  precioBaseAlquiler: number,
  descuento: number,
  generos: Juego['generos'],
  plataformas: Juego['plataformas'],
  estadistica: Juego['estadistica'],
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
    estadistica,
  };
}

export function crearJuegosIniciales(): Juego[] {
  return [
    juego(
      'j1',
      'Aetherfall',
      'Un RPG de acción de mundo abierto donde exploras islas flotantes, forjas alianzas con criaturas elementales y decides el destino de un reino al borde del colapso.',
      59.99,
      9.99,
      0,
      ['Accion', 'Rol'],
      ['windows', 'linux', 'osx'],
      { numVentas: 2, numAlquileres: 0, dineroRecaudado: 119.98, horasJugadas: 15.5 },
    ),
    juego(
      'j2',
      'Reinos de Ceniza',
      'Estrategia por turnos ambientada en un continente devastado por la guerra. Gestiona recursos, construye fortalezas y dirige ejércitos en batallas tácticas.',
      49.99,
      7.99,
      20,
      ['Rol', 'Estrategia'],
      ['windows', 'osx'],
      { numVentas: 1, numAlquileres: 0, dineroRecaudado: 39.99, horasJugadas: 8 },
    ),
    juego(
      'j3',
      'Neon Drift',
      'Carreras arcade a toda velocidad por circuitos cyberpunk. Domina el derrape, personaliza tu vehículo y compite en ligas nocturnas.',
      29.99,
      4.99,
      0,
      ['Deportivo', 'Accion'],
      ['windows', 'linux'],
      { numVentas: 0, numAlquileres: 1, dineroRecaudado: 4.99, horasJugadas: 1.5 },
    ),
    juego(
      'j4',
      'Crónicas de Eldoria',
      'Una aventura de rol clásica con combates por turnos, mazmorras llenas de secretos y una historia de cinco reinos entrelazados.',
      39.99,
      6.99,
      0,
      ['Rol', 'Estrategia'],
      ['windows', 'linux', 'osx'],
      { numVentas: 0, numAlquileres: 0, dineroRecaudado: 0, horasJugadas: 0 },
    ),
    juego(
      'j5',
      'Liga Estelar',
      'Fútbol futurista con equipos de toda la galaxia. Partidos rápidos, habilidades especiales y un modo carrera cooperativo.',
      24.99,
      4.99,
      10,
      ['Deportivo'],
      ['windows', 'linux', 'osx'],
      { numVentas: 0, numAlquileres: 0, dineroRecaudado: 0, horasJugadas: 0 },
    ),
    juego(
      'j6',
      'Sombras del Imperio',
      'Intriga política y estrategia en tiempo real. Infiltra espías, controla facciones y sobrevive a una corte llena de traiciones.',
      44.99,
      7.49,
      0,
      ['Estrategia', 'Rol'],
      ['windows', 'osx'],
      { numVentas: 0, numAlquileres: 0, dineroRecaudado: 0, horasJugadas: 0 },
    ),
    juego(
      'j7',
      'Coloso de Acero',
      'Combates cuerpo a cuerpo entre mechas gigantes. Aprende patrones, encadena golpes y destruye la armadura de tus rivales.',
      34.99,
      5.99,
      0,
      ['Lucha', 'Accion'],
      ['windows', 'linux'],
      { numVentas: 0, numAlquileres: 0, dineroRecaudado: 0, horasJugadas: 0 },
    ),
    juego(
      'j8',
      'Sinfonía de Guerra',
      'Estrategia táctica por turnos con escuadrones únicos y un sistema de moral dinámico. Cada decisión cambia el campo de batalla.',
      19.99,
      3.99,
      0,
      ['Estrategia', 'Lucha'],
      ['windows', 'linux'],
      { numVentas: 0, numAlquileres: 0, dineroRecaudado: 0, horasJugadas: 0 },
    ),
  ];
}

export function crearUsuariosIniciales(ahora: Date = new Date()): Usuario[] {
  const juegos = crearJuegosIniciales();
  const ligaEstelar = juegos.find((j) => j.id === 'j5');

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
        idJuego: 'j1',
        tipo: 'comprado',
        fecha: haceDias(ahora, 3),
        precio: 59.99,
        instalado: true,
        horasJugadas: 3.5,
        devueltoPreviamente: false,
      },
      {
        id: 'ju2',
        idJuego: 'j3',
        tipo: 'alquilado',
        fecha: haceDias(ahora, 1),
        precio: 4.99,
        instalado: true,
        horasJugadas: 1.5,
        fechaVencimiento: dentroDeDias(ahora, 5),
        importeAcumulado: 4.99,
        vecesAlquilado: 1,
      },
    ],
    deseados: [
      {
        id: 'd1',
        idJuego: 'j5',
        aviso: true,
        precioReferencia: ligaEstelar ? precioVenta(ligaEstelar) : 22.49,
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
        idJuego: 'j1',
        tipo: 'comprado',
        fecha: haceDias(ahora, 20),
        precio: 59.99,
        instalado: true,
        horasJugadas: 12,
        devueltoPreviamente: false,
      },
      {
        id: 'ju4',
        idJuego: 'j2',
        tipo: 'comprado',
        fecha: haceDias(ahora, 8),
        precio: 39.99,
        instalado: true,
        horasJugadas: 8,
        devueltoPreviamente: false,
      },
    ],
    deseados: [],
    valoraciones: [
      {
        id: 'v1',
        idJuego: 'j1',
        voto: true,
        comentario: 'Una aventura enorme y muy pulida. El mundo abierto engancha.',
        fecha: haceDias(ahora, 5),
      },
      {
        id: 'v2',
        idJuego: 'j2',
        voto: true,
        comentario: 'Estrategia profunda y muy rejugable.',
        fecha: haceDias(ahora, 2),
      },
    ],
  };

  return [admin, demo, ana];
}

export function crearPagosIniciales(ahora: Date = new Date()): PagoRegistrado[] {
  return [
    {
      id: 'p1',
      fecha: haceDias(ahora, 20),
      idOrigen: 'u3',
      idDestino: 'SISTEMA',
      concepto: 'COMPRA:Aetherfall',
      importe: 59.99,
    },
    {
      id: 'p2',
      fecha: haceDias(ahora, 8),
      idOrigen: 'u3',
      idDestino: 'SISTEMA',
      concepto: 'COMPRA:Reinos de Ceniza',
      importe: 39.99,
    },
    {
      id: 'p3',
      fecha: haceDias(ahora, 3),
      idOrigen: 'u2',
      idDestino: 'SISTEMA',
      concepto: 'COMPRA:Aetherfall',
      importe: 59.99,
    },
    {
      id: 'p4',
      fecha: haceDias(ahora, 1),
      idOrigen: 'u2',
      idDestino: 'SISTEMA',
      concepto: 'ALQUILER:Neon Drift',
      importe: 4.99,
    },
  ];
}
