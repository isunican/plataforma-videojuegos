import type { Servicios } from '../negocio/contenedor';
import type { Resultado } from '../negocio/interfaces';

export type ActorDemo = 'anonimo' | 'demo' | 'admin' | 'ana';

export type AreaDemo =
  | 'Gestión de usuarios'
  | 'Gestión de biblioteca de usuario'
  | 'Gestión de biblioteca global'
  | 'Administración';

/** Objetivo sobre el que actúa la simulación dentro del DOM real de la web. */
export interface ObjetivoDemo {
  selector?: string;
  /** Texto visible de un botón, enlace, etiqueta o control. */
  texto?: string;
  /** Etiqueta o aria-label de un campo de formulario. */
  campo?: string;
  /** Selector CSS del contenedor donde buscar. */
  dentro?: string;
}

export interface EscrituraDemo {
  campo: string;
  valor: string;
  dentro?: string;
}

export interface ApiPasoDemo {
  servicios: Servicios;
}

export type ResultadoPaso = Resultado<unknown> | void;

export interface PasoDemo {
  narracion: string;
  sesion?: ActorDemo;
  ruta?: string;
  escribir?: EscrituraDemo | EscrituraDemo[];
  seleccionar?: { campo: string; valor: string; dentro?: string };
  click?: ObjetivoDemo;
  resaltar?: string | ObjetivoDemo;
  accion?: (api: ApiPasoDemo) => ResultadoPaso;
  /** No muestra toast cuando la acción es preparación de escenario. */
  silencio?: boolean;
  /** Tiempo de espera antes de avanzar automáticamente (ms). */
  espera?: number;
}

export interface CasoDemo {
  id: string;
  nombre: string;
  area: AreaDemo;
  actor: string;
  descripcion: string;
  resumen: string;
  pasos: PasoDemo[];
}

const ID_USUARIO: Record<Exclude<ActorDemo, 'anonimo'>, string> = {
  demo: 'u2',
  admin: 'u1',
  ana: 'u3',
};

/** Inicia sesión como el actor indicado usando el servicio de usuarios real. */
export function idDeActor(actor: ActorDemo): string | null {
  return actor === 'anonimo' ? null : ID_USUARIO[actor];
}

export const CASOS_DEMO: CasoDemo[] = [
  // ------------------------------------------------------------------
  // Gestión de usuarios
  // ------------------------------------------------------------------
  {
    id: 'registrar-usuario',
    nombre: 'Registrar usuario',
    area: 'Gestión de usuarios',
    actor: 'Anónimo',
    descripcion:
      'Un visitante crea una cuenta nueva desde el formulario de registro y accede a la plataforma.',
    resumen: 'El usuario queda registrado con un identificador y con la sesión iniciada.',
    pasos: [
      { ruta: '/registro', narracion: 'Un visitante anónimo abre el formulario de registro.' },
      {
        escribir: [
          { campo: 'Nombre de usuario', valor: 'nuevo_demo' },
          { campo: 'Contraseña', valor: 'clave123' },
        ],
        narracion: 'Introduce un nombre disponible y una contraseña válida.',
      },
      {
        click: { texto: 'Registrarme y entrar' },
        narracion: 'Pulsa «Registrarme y entrar».',
      },
      {
        resaltar: '.cabecera-usuario',
        narracion: 'La cuenta se crea y el nuevo usuario entra directamente en la plataforma.',
      },
    ],
  },
  {
    id: 'iniciar-sesion',
    nombre: 'Iniciar sesión',
    area: 'Gestión de usuarios',
    actor: 'Anónimo',
    descripcion: 'Un usuario se autentica con sus credenciales y accede a sus funcionalidades.',
    resumen: 'La sesión se inicia y la cabecera muestra el usuario autenticado.',
    pasos: [
      { ruta: '/login', narracion: 'El visitante abre la pantalla de inicio de sesión.' },
      {
        escribir: [
          { campo: 'Nombre de usuario', valor: 'demo' },
          { campo: 'Contraseña', valor: 'demo' },
        ],
        narracion: 'Introduce las credenciales de la cuenta de demostración.',
      },
      { click: { texto: 'Entrar' }, narracion: 'Pulsa «Entrar».' },
      {
        resaltar: '.cabecera-usuario',
        narracion: 'El sistema devuelve el identificador del usuario y activa su sesión.',
      },
    ],
  },
  {
    id: 'ver-perfil',
    nombre: 'Ver perfil',
    area: 'Gestión de usuarios',
    actor: 'Usuario',
    descripcion: 'El usuario consulta los datos de su perfil y el resumen de su actividad.',
    resumen: 'El perfil muestra los datos personales y el resumen de biblioteca y valoraciones.',
    pasos: [
      { sesion: 'demo', ruta: '/perfil', narracion: 'El usuario demo accede a «Mi perfil».' },
      {
        resaltar: '.perfil-resumen',
        narracion: 'Se muestran su identidad, rol, juegos activos, deseados y valoraciones.',
      },
      {
        resaltar: '.perfil-datos',
        narracion: 'La consulta no modifica ningún dato del sistema.',
      },
    ],
  },
  {
    id: 'modificar-perfil',
    nombre: 'Modificar perfil',
    area: 'Gestión de usuarios',
    actor: 'Usuario',
    descripcion: 'El usuario cambia su nombre y guarda los cambios de su perfil.',
    resumen: 'Los nuevos datos se guardan y se reflejan inmediatamente en la cabecera.',
    pasos: [
      { sesion: 'demo', ruta: '/perfil', narracion: 'El usuario demo abre su perfil.' },
      {
        escribir: { campo: 'Nombre de usuario', valor: 'demo_actualizado' },
        narracion: 'Modifica el nombre de usuario en el formulario.',
      },
      {
        click: { texto: 'Guardar cambios' },
        narracion: 'Pulsa «Guardar cambios» y el sistema valida y actualiza el perfil.',
      },
      {
        resaltar: '.cabecera-usuario',
        narracion: 'El nuevo nombre aparece ya en la cabecera de la aplicación.',
      },
    ],
  },
  {
    id: 'eliminar-usuario',
    nombre: 'Eliminar usuario',
    area: 'Gestión de usuarios',
    actor: 'Usuario',
    descripcion: 'El usuario elimina su propia cuenta tras una confirmación explícita.',
    resumen: 'La cuenta y sus datos se borran y la sesión se cierra.',
    pasos: [
      { sesion: 'demo', ruta: '/perfil', narracion: 'El usuario demo accede a su perfil.' },
      {
        click: { texto: 'Eliminar mi cuenta' },
        narracion: 'Pulsa «Eliminar mi cuenta»; el sistema muestra la confirmación.',
      },
      {
        click: { texto: 'Eliminar cuenta definitivamente', dentro: '[role="dialog"]' },
        narracion: 'Confirma la eliminación en el diálogo de doble confirmación.',
      },
      {
        resaltar: '.cabecera-usuario',
        narracion: 'La cuenta desaparece, se cierra la sesión y vuelve la vista anónima.',
      },
    ],
  },
  {
    id: 'cerrar-sesion',
    nombre: 'Cerrar sesión',
    area: 'Gestión de usuarios',
    actor: 'Usuario',
    descripcion: 'El usuario cierra su sesión y vuelve al estado de usuario anónimo.',
    resumen: 'La sesión se invalida y la cabecera ofrece de nuevo iniciar sesión.',
    pasos: [
      { sesion: 'demo', ruta: '/perfil', narracion: 'El usuario demo está autenticado.' },
      {
        click: { texto: 'Cerrar sesión', dentro: '.cabecera-usuario' },
        narracion: 'Pulsa «Cerrar sesión» en la cabecera.',
      },
      {
        resaltar: '.cabecera-usuario',
        narracion: 'La aplicación vuelve al catálogo en modo anónimo.',
      },
    ],
  },

  // ------------------------------------------------------------------
  // Gestión de biblioteca de usuario
  // ------------------------------------------------------------------
  {
    id: 'buscar-juego-biblioteca',
    nombre: 'Buscar juego en biblioteca de usuario',
    area: 'Gestión de biblioteca de usuario',
    actor: 'Usuario',
    descripcion: 'El usuario busca un juego dentro de su biblioteca personal.',
    resumen: 'La biblioteca filtra sus juegos activos según el texto de búsqueda.',
    pasos: [
      { sesion: 'demo', ruta: '/biblioteca', narracion: 'El usuario demo abre su biblioteca.' },
      {
        escribir: { campo: 'Buscar juego en mi biblioteca', valor: 'a' },
        narracion: 'Escribe un texto en el buscador de su biblioteca.',
      },
      {
        resaltar: '.lista-biblioteca',
        narracion: 'La lista muestra únicamente los juegos que coinciden con la búsqueda.',
      },
    ],
  },
  {
    id: 'ver-detalle-uso',
    nombre: 'Ver detalle de uso de juego',
    area: 'Gestión de biblioteca de usuario',
    actor: 'Usuario',
    descripcion: 'El usuario consulta los datos de uso de un juego comprado y de uno alquilado.',
    resumen: 'Se muestran fecha, precio, instalación, horas y datos del alquiler.',
    pasos: [
      { sesion: 'demo', ruta: '/biblioteca', narracion: 'El usuario demo abre su biblioteca.' },
      {
        resaltar: '.juego-biblioteca:first-child',
        narracion: 'En el juego comprado se ven fecha de compra, precio, instalación y horas jugadas.',
      },
      {
        resaltar: '.juego-biblioteca:last-child',
        narracion: 'En el alquilado se añaden vencimiento, último alquiler, acumulado y veces alquilado.',
      },
    ],
  },
  {
    id: 'devolver-juego',
    nombre: 'Devolver juego',
    area: 'Gestión de biblioteca de usuario',
    actor: 'Usuario',
    descripcion:
      'El usuario devuelve un juego comprado con valoración negativa y recibe el reembolso por PayPal.',
    resumen: 'El juego pasa al historial como devuelto y PayPal abona el importe de compra.',
    pasos: [
      {
        sesion: 'demo',
        ruta: '/biblioteca',
        accion: ({ servicios }) =>
          servicios.biblioteca.realizarValoracion('u2', 'j1', false, 'No me ha gustado'),
        silencio: true,
        narracion:
          'El usuario compró el juego hace 3 días y ya tiene una valoración negativa.',
      },
      {
        click: { texto: 'Devolver', dentro: '.juego-biblioteca:first-child' },
        narracion: 'Pulsa «Devolver» sobre el juego comprado.',
      },
      {
        click: { texto: 'Recibir', dentro: '[role="dialog"]' },
        narracion: 'Confirma la devolución: el sistema realiza el pago de vuelta por PayPal.',
      },
      {
        resaltar: '.historial',
        narracion: 'El juego deja de estar activo y aparece en el historial como devuelto.',
      },
    ],
  },
  {
    id: 'extender-alquiler',
    nombre: 'Extender alquiler',
    area: 'Gestión de biblioteca de usuario',
    actor: 'Usuario',
    descripcion: 'El usuario prolonga la fecha de vencimiento de un alquiler pagando su importe.',
    resumen: 'La fecha de vencimiento y el importe acumulado quedan actualizados.',
    pasos: [
      { sesion: 'demo', ruta: '/biblioteca', narracion: 'El usuario demo abre su biblioteca.' },
      {
        resaltar: '.juego-biblioteca:last-child',
        narracion: 'Selecciona su juego alquilado, que está vigente hasta la fecha mostrada.',
      },
      {
        click: { texto: 'Extender alquiler', dentro: '.juego-biblioteca:last-child' },
        narracion: 'Pulsa «Extender alquiler» y elige la nueva fecha en el diálogo.',
      },
      {
        click: { texto: 'Pagar', dentro: '[role="dialog"]' },
        narracion: 'Paga la extensión mediante PayPal simulado.',
      },
      {
        resaltar: '.juego-biblioteca:last-child',
        narracion: 'El vencimiento se amplía y el importe acumulado aumenta.',
      },
    ],
  },
  {
    id: 'instalar',
    nombre: 'Instalar',
    area: 'Gestión de biblioteca de usuario',
    actor: 'Usuario',
    descripcion: 'El usuario instala un juego disponible en su biblioteca.',
    resumen: 'El juego queda marcado como instalado en la biblioteca del usuario.',
    pasos: [
      { sesion: 'demo', ruta: '/biblioteca', narracion: 'El usuario demo abre su biblioteca.' },
      {
        accion: ({ servicios }) => servicios.bibliotecaUsuario.desinstalar('u2', 'ju1'),
        silencio: true,
        narracion: 'Partimos de un juego que está desinstalado.',
      },
      {
        click: { texto: 'Instalar', dentro: '.juego-biblioteca:first-child' },
        narracion: 'Pulsa «Instalar» sobre el juego.',
      },
      {
        resaltar: '.juego-biblioteca:first-child',
        narracion: 'El juego aparece ahora como instalado y se habilita el botón Jugar.',
      },
    ],
  },
  {
    id: 'desinstalar',
    nombre: 'Desinstalar',
    area: 'Gestión de biblioteca de usuario',
    actor: 'Usuario',
    descripcion: 'El usuario desinstala un juego instalado de su biblioteca.',
    resumen: 'El juego queda marcado como no instalado conservando sus datos de uso.',
    pasos: [
      { sesion: 'demo', ruta: '/biblioteca', narracion: 'El usuario demo abre su biblioteca.' },
      {
        click: { texto: 'Desinstalar', dentro: '.juego-biblioteca:first-child' },
        narracion: 'Pulsa «Desinstalar» sobre el juego.',
      },
      {
        resaltar: '.juego-biblioteca:first-child',
        narracion: 'El juego pasa a «No instalado» y se conservan sus horas y su compra.',
      },
    ],
  },
  {
    id: 'jugar',
    nombre: 'Jugar',
    area: 'Gestión de biblioteca de usuario',
    actor: 'Usuario',
    descripcion: 'El usuario juega a un juego instalado y el sistema acumula horas de juego.',
    resumen: 'Las horas jugadas del juego y sus estadísticas se incrementan en una hora.',
    pasos: [
      { sesion: 'demo', ruta: '/biblioteca', narracion: 'El usuario demo abre su biblioteca.' },
      {
        click: { texto: 'Jugar 1 h', dentro: '.juego-biblioteca:first-child' },
        narracion: 'Pulsa «Jugar 1 h» sobre el juego instalado.',
      },
      {
        resaltar: '.juego-biblioteca:first-child',
        narracion: 'Las horas jugadas del juego se han actualizado.',
      },
    ],
  },

  // ------------------------------------------------------------------
  // Gestión de biblioteca global
  // ------------------------------------------------------------------
  {
    id: 'buscar-juego',
    nombre: 'Buscar juego',
    area: 'Gestión de biblioteca global',
    actor: 'Anónimo / Usuario',
    descripcion: 'Cualquier visitante consulta la biblioteca global de juegos.',
    resumen: 'El catálogo muestra los juegos disponibles y sus filtros de búsqueda.',
    pasos: [
      { ruta: '/', narracion: 'Un visitante anónimo entra en la biblioteca global.' },
      {
        resaltar: '.panel-filtros',
        narracion: 'Puede buscar por título y filtrar por género y plataforma.',
      },
      {
        resaltar: '.rejilla-juegos',
        narracion: 'Se muestra la lista de juegos con sus precios de venta y alquiler.',
      },
    ],
  },
  {
    id: 'buscar-por-titulo',
    nombre: 'Buscar por título',
    area: 'Gestión de biblioteca global',
    actor: 'Anónimo / Usuario',
    descripcion: 'El visitante busca juegos escribiendo parte del título.',
    resumen: 'El catálogo se filtra por las coincidencias del título introducido.',
    pasos: [
      { ruta: '/', narracion: 'El visitante abre el catálogo global.' },
      {
        escribir: { campo: 'Buscar juego por título', valor: 'a' },
        narracion: 'Escribe «a» en el buscador por título.',
      },
      {
        resaltar: '.rejilla-juegos',
        narracion: 'La lista se actualiza mostrando solo los juegos cuyo título coincide.',
      },
    ],
  },
  {
    id: 'buscar-por-genero',
    nombre: 'Buscar por género',
    area: 'Gestión de biblioteca global',
    actor: 'Anónimo / Usuario',
    descripcion: 'El visitante filtra los juegos por uno de los géneros disponibles.',
    resumen: 'El catálogo muestra solo los juegos que pertenecen al género elegido.',
    pasos: [
      { ruta: '/', narracion: 'El visitante abre el catálogo global.' },
      {
        seleccionar: { campo: 'Género', valor: 'Accion' },
        narracion: 'Selecciona el género «Acción» en el filtro.',
      },
      {
        resaltar: '.rejilla-juegos',
        narracion: 'El catálogo se filtra por ese género.',
      },
    ],
  },
  {
    id: 'ver-detalle-juego',
    nombre: 'Ver detalle de juego',
    area: 'Gestión de biblioteca global',
    actor: 'Anónimo / Usuario',
    descripcion: 'El visitante consulta la ficha completa de un juego del catálogo.',
    resumen: 'La ficha muestra descripción, precios, géneros, plataformas, multimedia y valoraciones.',
    pasos: [
      { ruta: '/juego/j1', narracion: 'El visitante abre la ficha de un juego.' },
      {
        resaltar: '.detalle-cabecera',
        narracion: 'La cabecera muestra géneros, plataformas, descripción, precios y valoraciones.',
      },
      {
        resaltar: '.galeria',
        narracion: 'También se muestran las capturas y los vídeos del juego.',
      },
    ],
  },
  {
    id: 'alquilar',
    nombre: 'Alquilar',
    area: 'Gestión de biblioteca global',
    actor: 'Usuario',
    descripcion: 'El usuario alquila un juego pagando el importe mediante PayPal simulado.',
    resumen: 'El juego se añade a la biblioteca del usuario como Alquilado hasta su vencimiento.',
    pasos: [
      { sesion: 'demo', ruta: '/juego/j4', narracion: 'El usuario demo consulta un juego del catálogo.' },
      {
        click: { texto: 'Alquilar por', dentro: '.detalle-acciones' },
        narracion: 'Pulsa «Alquilar» indicando la fecha de vencimiento.',
      },
      {
        resaltar: '[role="dialog"]',
        narracion: 'El sistema muestra el importe y pide confirmación para pagar con PayPal.',
      },
      {
        click: { texto: 'Pagar', dentro: '[role="dialog"]' },
        narracion: 'Confirma el pago del alquiler.',
      },
      {
        ruta: '/biblioteca',
        resaltar: '.juego-biblioteca:last-child',
        narracion: 'El juego aparece en la biblioteca del usuario como alquilado.',
      },
    ],
  },
  {
    id: 'comprar',
    nombre: 'Comprar',
    area: 'Gestión de biblioteca global',
    actor: 'Usuario',
    descripcion:
      'El usuario compra un juego que tenía alquilado, descontando el coste de los alquileres.',
    resumen: 'El alquiler se convierte en compra conservando instalación y horas jugadas.',
    pasos: [
      { sesion: 'demo', ruta: '/juego/j3', narracion: 'El usuario demo abre un juego que tiene alquilado.' },
      {
        resaltar: '.detalle-acciones',
        narracion: 'El desglose aplica el descuento actual y resta el crédito por alquileres.',
      },
      {
        click: { texto: 'Comprar por', dentro: '.detalle-acciones' },
        narracion: 'Pulsa «Comprar» y confirma el pago con PayPal.',
      },
      {
        click: { texto: 'Pagar', dentro: '[role="dialog"]' },
        narracion: 'El pago se valida y el sistema actualiza la biblioteca del usuario.',
      },
      {
        ruta: '/biblioteca',
        resaltar: '.juego-biblioteca:nth-child(2)',
        narracion: 'El juego figura ahora como Comprado, conservando instalación y horas.',
      },
    ],
  },
  {
    id: 'anadir-a-biblioteca',
    nombre: 'Añadir juego a la biblioteca de usuario',
    area: 'Gestión de biblioteca global',
    actor: 'Usuario',
    descripcion: 'Caso incluido en Alquilar y Comprar que incorpora el juego a la biblioteca personal.',
    resumen: 'El juego de usuario se crea con sus datos y queda disponible en la biblioteca.',
    pasos: [
      { sesion: 'demo', ruta: '/juego/j4', narracion: 'El usuario va a alquilar un juego del catálogo.' },
      {
        click: { texto: 'Alquilar por', dentro: '.detalle-acciones' },
        narracion: 'Pulsa «Alquilar» y confirma el pago.',
      },
      {
        click: { texto: 'Pagar', dentro: '[role="dialog"]' },
        narracion: 'Al validarse el pago se ejecuta la inclusión del juego en la biblioteca.',
      },
      {
        ruta: '/biblioteca',
        resaltar: '.juego-biblioteca:last-child',
        narracion: 'El nuevo JuegoUsuario aparece en la biblioteca como Alquilado.',
      },
    ],
  },
  {
    id: 'pagar',
    nombre: 'Pagar',
    area: 'Gestión de biblioteca global',
    actor: 'Usuario / PayPal',
    descripcion: 'El sistema realiza y registra el pago de una compra mediante PayPal simulado.',
    resumen: 'El pago queda registrado y es visible en el panel de administración (RNF 10).',
    pasos: [
      { sesion: 'demo', ruta: '/juego/j4', narracion: 'El usuario inicia la compra de un juego.' },
      {
        click: { texto: 'Comprar por', dentro: '.detalle-acciones' },
        narracion: 'Pulsa «Comprar»: se abre la confirmación del pago.',
      },
      {
        resaltar: '[role="dialog"]',
        narracion: 'El diálogo muestra el importe y el servicio externo PayPal simulado.',
      },
      {
        click: { texto: 'Pagar', dentro: '[role="dialog"]' },
        narracion: 'Confirma el pago.',
      },
      {
        sesion: 'admin',
        ruta: '/admin/pagos',
        resaltar: '.tabla tbody tr:first-child',
        narracion: 'El administrador comprueba que la operación de pago ha quedado registrada.',
      },
    ],
  },
  {
    id: 'desmarcar-como-deseado',
    nombre: 'Desmarcar como deseado',
    area: 'Gestión de biblioteca global',
    actor: 'Usuario',
    descripcion: 'El usuario elimina un juego de su lista de deseados.',
    resumen: 'El juego desaparece de la lista de deseados y deja de generar avisos.',
    pasos: [
      { sesion: 'demo', ruta: '/deseados', narracion: 'El usuario demo abre su lista de deseados.' },
      {
        resaltar: '.deseo-card:first-child',
        narracion: 'Selecciona un juego de su lista de deseados.',
      },
      {
        click: { texto: 'Quitar de deseados', dentro: '.deseo-card:first-child' },
        narracion: 'Pulsa «Quitar de deseados».',
      },
      {
        resaltar: '.pagina',
        narracion: 'El juego ya no está en la lista de deseados.',
      },
    ],
  },
  {
    id: 'marcar-como-deseado',
    nombre: 'Marcar como deseado',
    area: 'Gestión de biblioteca global',
    actor: 'Usuario',
    descripcion: 'El usuario añade un juego a su lista de deseados.',
    resumen: 'El juego queda añadido a la lista de deseados del usuario.',
    pasos: [
      { sesion: 'demo', ruta: '/juego/j4', narracion: 'El usuario demo consulta un juego del catálogo.' },
      {
        click: { texto: 'Añadir a deseados', dentro: '.detalle-acciones' },
        narracion: 'Pulsa «Añadir a deseados».',
      },
      {
        ruta: '/deseados',
        resaltar: '.deseo-card:last-child',
        narracion: 'El juego aparece ahora en la lista de deseados del usuario.',
      },
    ],
  },
  {
    id: 'anadir-aviso',
    nombre: 'Añadir aviso',
    area: 'Gestión de biblioteca global',
    actor: 'Usuario',
    descripcion:
      'Al marcar un juego como deseado, el usuario activa el aviso de bajada de precio.',
    resumen: 'El juego queda en deseados con el aviso activado para futuras rebajas.',
    pasos: [
      { sesion: 'demo', ruta: '/juego/j6', narracion: 'El usuario demo abre un juego que le interesa.' },
      {
        resaltar: '.checkbox-linea',
        narracion: 'Deja marcada la casilla «Avisarme si baja de precio».',
      },
      {
        click: { texto: 'Añadir a deseados', dentro: '.detalle-acciones' },
        narracion: 'Pulsa «Añadir a deseados» con el aviso activado.',
      },
      {
        ruta: '/deseados',
        resaltar: '.deseo-card:last-child',
        narracion: 'El juego queda en deseados con el aviso de bajada de precio activo.',
      },
    ],
  },
  {
    id: 'realizar-valoracion',
    nombre: 'Realizar valoración',
    area: 'Gestión de biblioteca global',
    actor: 'Usuario',
    descripcion:
      'El usuario valora positivamente un juego que ha comprado, instalado y jugado.',
    resumen: 'La valoración queda guardada y visible en la ficha pública del juego.',
    pasos: [
      { sesion: 'demo', ruta: '/biblioteca', narracion: 'El usuario demo abre su biblioteca.' },
      {
        click: { texto: 'Valorar', dentro: '.juego-biblioteca:first-child' },
        narracion: 'Pulsa «Valorar» sobre el juego comprado, instalado y jugado.',
      },
      {
        click: { texto: 'Positiva', dentro: '[role="dialog"]' },
        narracion: 'Selecciona una valoración positiva.',
      },
      {
        click: { texto: 'Guardar valoración', dentro: '[role="dialog"]' },
        narracion: 'Pulsa «Guardar valoración».',
      },
      {
        resaltar: '.juego-biblioteca:first-child',
        narracion: 'El juego aparece ya como valorado positivamente.',
      },
    ],
  },
  {
    id: 'escribir-comentario',
    nombre: 'Escribir comentario',
    area: 'Gestión de biblioteca global',
    actor: 'Usuario',
    descripcion: 'El usuario acompaña su valoración con un comentario de texto opcional.',
    resumen: 'La valoración y el comentario se muestran juntos en la ficha del juego.',
    pasos: [
      { sesion: 'demo', ruta: '/biblioteca', narracion: 'El usuario demo abre su biblioteca.' },
      {
        click: { texto: 'Valorar', dentro: '.juego-biblioteca:first-child' },
        narracion: 'Pulsa «Valorar» y elige un voto positivo.',
      },
      {
        click: { texto: 'Positiva', dentro: '[role="dialog"]' },
        narracion: 'Selecciona la valoración positiva.',
      },
      {
        escribir: {
          campo: 'Comentario (opcional)',
          valor: 'Un gran juego, muy recomendable.',
          dentro: '[role="dialog"]',
        },
        narracion: 'Escribe un comentario opcional.',
      },
      {
        click: { texto: 'Guardar valoración', dentro: '[role="dialog"]' },
        narracion: 'Guarda la valoración con el comentario.',
      },
      {
        ruta: '/juego/j1',
        resaltar: '.lista-valoraciones',
        narracion: 'El comentario aparece publicado en las valoraciones de la ficha.',
      },
    ],
  },

  // ------------------------------------------------------------------
  // Administración (Gestión de biblioteca global)
  // ------------------------------------------------------------------
  {
    id: 'buscar-juego-avanzada',
    nombre: 'Buscar juego avanzada',
    area: 'Administración',
    actor: 'Administrador',
    descripcion: 'El administrador filtra el catálogo con la búsqueda avanzada.',
    resumen: 'La tabla muestra los juegos que cumplen los criterios introducidos.',
    pasos: [
      { sesion: 'admin', ruta: '/admin/juegos', narracion: 'El administrador abre la gestión de juegos.' },
      {
        escribir: { campo: 'Buscar juego avanzada', valor: 'windows' },
        narracion: 'Escribe «windows» para filtrar por plataforma.',
      },
      {
        resaltar: '.tabla',
        narracion: 'La búsqueda avanzada muestra solo los juegos que cumplen el criterio.',
      },
    ],
  },
  {
    id: 'crear-juego',
    nombre: 'Crear juego',
    area: 'Administración',
    actor: 'Administrador',
    descripcion: 'El administrador da de alta un nuevo juego en la biblioteca global.',
    resumen: 'El juego se crea con un identificador y queda disponible en el catálogo.',
    pasos: [
      { sesion: 'admin', ruta: '/admin/juegos', narracion: 'El administrador abre la gestión de juegos.' },
      {
        click: { texto: 'Nuevo juego' },
        narracion: 'Pulsa «Nuevo juego» para abrir el formulario de alta.',
      },
      {
        escribir: [
          { campo: 'Nombre *', valor: 'Juego Demo Interactivo', dentro: '[role="dialog"]' },
          {
            campo: 'Descripción *',
            valor: 'Juego creado durante la simulación interactiva de casos de uso.',
            dentro: '[role="dialog"]',
          },
          { campo: 'Precio base de venta (€) *', valor: '19.99', dentro: '[role="dialog"]' },
          { campo: 'Precio base de alquiler (€) *', valor: '3.99', dentro: '[role="dialog"]' },
        ],
        narracion: 'Rellena nombre, descripción y precios base.',
      },
      {
        click: { texto: 'Lucha', dentro: '[role="dialog"]' },
        narracion: 'Selecciona el género «Lucha».',
      },
      {
        click: { texto: 'Crear juego', dentro: '[role="dialog"]' },
        narracion: 'Pulsa «Crear juego» y el sistema valida y guarda el nuevo juego.',
      },
      {
        resaltar: '.tabla tbody tr:last-child',
        narracion: 'El juego creado aparece al final de la tabla del catálogo.',
      },
    ],
  },
  {
    id: 'modificar-juego',
    nombre: 'Modificar juego',
    area: 'Administración',
    actor: 'Administrador',
    descripcion: 'El administrador modifica los datos de un juego existente.',
    resumen: 'Los cambios se guardan conservando las estadísticas del juego.',
    pasos: [
      { sesion: 'admin', ruta: '/admin/juegos', narracion: 'El administrador abre la gestión de juegos.' },
      {
        click: { texto: 'Editar', dentro: '.tabla tbody tr:first-child' },
        narracion: 'Pulsa «Editar» sobre el primer juego de la tabla.',
      },
      {
        escribir: { campo: 'Nombre *', valor: 'Juego Modificado Demo', dentro: '[role="dialog"]' },
        narracion: 'Cambia el nombre del juego en el formulario.',
      },
      {
        click: { texto: 'Guardar cambios', dentro: '[role="dialog"]' },
        narracion: 'Pulsa «Guardar cambios».',
      },
      {
        resaltar: '.tabla tbody tr:first-child',
        narracion: 'La tabla muestra ya el nombre actualizado.',
      },
    ],
  },
  {
    id: 'borrar-juego',
    nombre: 'Borrar juego',
    area: 'Administración',
    actor: 'Administrador',
    descripcion: 'El administrador elimina un juego de la biblioteca global con confirmación.',
    resumen: 'El juego y sus referencias en usuarios y valoraciones se eliminan.',
    pasos: [
      { sesion: 'admin', ruta: '/admin/juegos', narracion: 'El administrador abre la gestión de juegos.' },
      {
        click: { texto: 'Borrar', dentro: '.tabla tbody tr:first-child' },
        narracion: 'Pulsa «Borrar» sobre el primer juego.',
      },
      {
        click: { texto: 'Borrar juego definitivamente', dentro: '[role="dialog"]' },
        narracion: 'Confirma el borrado en el diálogo de doble confirmación.',
      },
      {
        resaltar: '.tabla',
        narracion: 'El juego desaparece del catálogo junto con sus referencias.',
      },
    ],
  },
  {
    id: 'ver-estadisticas',
    nombre: 'Ver estadísticas',
    area: 'Administración',
    actor: 'Administrador',
    descripcion: 'El administrador consulta las estadísticas globales y por juego.',
    resumen: 'Se muestran los totales generales y la tabla desglosada por juego.',
    pasos: [
      { sesion: 'admin', ruta: '/admin/estadisticas', narracion: 'El administrador abre las estadísticas.' },
      {
        resaltar: '.rejilla-estadisticas',
        narracion: 'Las tarjetas resumen ventas, alquileres, dinero recaudado y horas jugadas.',
      },
      {
        resaltar: '.tabla',
        narracion: 'La tabla permite consultar las estadísticas personalizadas de cada juego.',
      },
    ],
  },
  {
    id: 'ver-estadisticas-globales',
    nombre: 'Ver estadísticas globales',
    area: 'Administración',
    actor: 'Administrador',
    descripcion: 'El administrador consulta los totales globales de la plataforma.',
    resumen: 'Se muestran ventas, alquileres, ingresos y horas jugadas totales.',
    pasos: [
      { sesion: 'admin', ruta: '/admin/estadisticas', narracion: 'El administrador abre las estadísticas.' },
      {
        resaltar: '.rejilla-estadisticas',
        narracion: 'Las tarjetas globales agregan los totales de ventas, alquileres, dinero y horas.',
      },
      {
        resaltar: '.resumen-global',
        narracion: 'También se muestran indicadores agregados como el ticket medio.',
      },
    ],
  },
  {
    id: 'ver-estadisticas-juego',
    nombre: 'Ver estadísticas de juego',
    area: 'Administración',
    actor: 'Administrador',
    descripcion: 'El administrador consulta las estadísticas de un juego concreto.',
    resumen: 'Cada fila muestra ventas, alquileres, recaudación y horas de un juego.',
    pasos: [
      { sesion: 'admin', ruta: '/admin/estadisticas', narracion: 'El administrador abre las estadísticas.' },
      {
        resaltar: '.tabla tbody tr:first-child',
        narracion: 'Cada juego tiene su propia fila con los totales personalizados.',
      },
    ],
  },
  {
    id: 'configurar-descuentos',
    nombre: 'Configurar descuentos',
    area: 'Administración',
    actor: 'Administrador',
    descripcion: 'El administrador aplica un descuento a un conjunto de juegos del catálogo.',
    resumen: 'Los juegos seleccionados actualizan su descuento y su precio de venta.',
    pasos: [
      { sesion: 'admin', ruta: '/admin/descuentos', narracion: 'El administrador abre «Descuentos».' },
      {
        click: { selector: '.tabla tbody tr:first-child input[type="checkbox"]' },
        narracion: 'Selecciona un juego de la lista.',
      },
      {
        escribir: { campo: 'Descuento a aplicar (%)', valor: '25' },
        narracion: 'Indica un descuento del 25 %.',
      },
      {
        click: { texto: 'Aplicar 25' },
        narracion: 'Pulsa el botón para aplicar el descuento al juego seleccionado.',
      },
      {
        resaltar: '.tabla tbody tr:first-child',
        narracion: 'El descuento y el nuevo precio de venta aparecen actualizados.',
      },
    ],
  },
];

export function obtenerCasoDemo(id: string | null): CasoDemo | undefined {
  return CASOS_DEMO.find((caso) => caso.id === id);
}

export const AREAS_DEMO: AreaDemo[] = [
  'Gestión de usuarios',
  'Gestión de biblioteca de usuario',
  'Gestión de biblioteca global',
  'Administración',
];
