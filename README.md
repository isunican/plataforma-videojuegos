# PixelVault · Demo de la Plataforma de videojuegos

Demo funcional del caso de estudio **«Plataforma de videojuegos»** (Carlos Blanco), preparada para ejecutarse en local y desplegarse como sitio estático en **GitHub Pages**.

La demo implementa el diseño de [`casos-de-uso.md`](./casos-de-uso.md) manteniendo la arquitectura en 3 capas del documento original, adaptada a un entorno sin servidor:

- **Vistas**: React + TypeScript.
- **Negocio**: servicios que implementan las interfaces `IUsuarioAnonimo`, `IUsuario`, `IBibliotecaUsuario`, `IBusqueda`, `IBiblioteca`, `IBibliotecaAdministracion` e `IPayPal`.
- **Persistencia**: DAOs sobre `localStorage` del navegador (`DAOUsuarioLocal` y `DAOJuegoLocal`).
- **Servicio externo**: `PayPalMock`, una simulación de PayPal que registra todos los pagos realizados.

## Tecnologías

| Decisión | Elección | Motivo |
|---|---|---|
| Lenguaje | TypeScript | Tipado estático y modelado fiel de las clases del dominio |
| UI | React 19 | Componentes reutilizables para las vistas de usuario y administración |
| Empaquetador | Vite | Desarrollo rápido y build estático listo para GitHub Pages |
| Navegación | React Router con `HashRouter` | Enlaces profundos funcionan en GitHub Pages sin configurar redirecciones del servidor |
| Estilos | CSS propio con variables | Sin dependencias externas; portadas de juegos generadas con CSS |
| Persistencia | `localStorage` detrás de interfaces DAO | Sustituible por una base de datos real sin cambiar la capa de negocio |
| Datos de juegos | IGDB (importación en tiempo de build) | Juegos, portadas, capturas, tráilers, géneros y plataformas reales sin exponer credenciales en el frontend |
| Pagos | Mock de PayPal | Permite simular pagos y dejar registro de operaciones (RNF 10) |

> GitHub Pages solo sirve archivos estáticos, por lo que no se puede ejecutar un backend con base de datos ni una API real de PayPal. La demo traslada toda la lógica al navegador manteniendo las interfaces y responsabilidades del diseño.

## Cuentas de demostración

| Usuario | Contraseña | Rol | Contenido inicial |
|---|---|---|---|
| `admin` | `admin` | Administrador | Acceso al panel de administración |
| `demo` | `demo` | Usuario | Primer juego comprado e instalado, tercer juego alquilado y quinto en deseados con aviso |
| `ana` | `ana` | Usuario | Dos primeros juegos comprados y valoraciones de ejemplo |

Los datos se guardan en `localStorage` del navegador. El botón **«Reiniciar datos de demo»** del pie de página restaura el estado inicial.

## Ejecutar en local

Requisitos: Node.js 20+ (probado con Node 22).

```bash
npm install
npm run dev       # http://localhost:5173
```

Otros comandos:

```bash
npm test          # suite Vitest: 73 pruebas para los 34 casos de uso
npm run test:watch
npm run test:e2e  # construye y ejecuta las pruebas E2E con Playwright
npm run build     # comprueba tipos y genera dist/
npm run preview   # sirve dist/ en http://localhost:4173
npm run typecheck # solo comprobación de TypeScript
```

La primera vez que se ejecuten las pruebas E2E hay que instalar el navegador de Playwright:

```bash
npx playwright install chromium
```

## Desplegar en GitHub Pages

El repositorio incluye el workflow [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml), que construye la aplicación y la publica con GitHub Pages Actions.

1. Crea un repositorio en GitHub y sube el proyecto a la rama `main` (o `master`).
2. En el repositorio, entra en **Settings → Pages**.
3. En **Build and deployment → Source**, selecciona **GitHub Actions**.
4. Cada push a `main` (o `master`) construye y publica la demo automáticamente.
5. La URL tendrá la forma `https://<usuario>.github.io/<repositorio>/`.

Detalles de compatibilidad con Pages:

- `vite.config.ts` usa `base: './'`, por lo que los recursos se cargan con rutas relativas y funcionan tanto en la raíz como en la subruta del repositorio.
- Se usa `HashRouter` (`/#/juego/j1`, `/#/admin/juegos`…), de modo que recargar una página o compartir un enlace profundo no produce un 404.
- `package-lock.json` está incluido para que el workflow pueda usar `npm ci`.

## Datos reales de IGDB

La demo puede utilizar juegos reales de [IGDB](https://www.igdb.com). IGDB requiere credenciales de una aplicación de Twitch (`Client ID` y `Client Secret`). Esas credenciales **no se incluyen en el frontend**: GitHub Actions las usa como secretos para ejecutar el script `npm run igdb` durante el build y generar `src/datos/juegosIgdb.json`, un JSON estático que Vite empaqueta en la demo.

### Configurar las credenciales en GitHub

1. Crea una aplicación en la [consola de desarrolladores de Twitch](https://dev.twitch.tv/console/apps) y obtén su `Client ID` y `Client Secret`.
2. En el repositorio, entra en **Settings → Secrets and variables → Actions → New repository secret** y crea:
   - `IGDB_CLIENT_ID`
   - `IGDB_CLIENT_SECRET`
3. Lanza el workflow manualmente o haz push a `main`:
   ```bash
   gh workflow run deploy.yml --repo isunican/plataforma-videojuegos
   ```

El workflow [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) ejecuta `npm run igdb` en cada push, en cada ejecución manual y semanalmente (lunes a las 06:00 UTC). Si no hay secretos configurados o IGDB no responde, se usan los datos disponibles en el repositorio y el despliegue continúa.

### Actualizar los datos en local

```bash
IGDB_CLIENT_ID=tu_client_id IGDB_CLIENT_SECRET=tu_client_secret npm run igdb
npm run build
```

También se aceptan las variables `TWITCH_CLIENT_ID` y `TWITCH_CLIENT_SECRET`.

El script [`scripts/actualizar-igdb.mjs`](./scripts/actualizar-igdb.mjs):
- Solicita un token a Twitch e invoca la API de IGDB.
- Selecciona hasta 12 juegos populares con portada, descripción, género y al menos una plataforma de escritorio (Windows, Linux o macOS).
- Descarga los metadatos y genera URLs de portadas, capturas y vídeos de YouTube alojados en IGDB.
- Escribe el resultado en `src/datos/juegosIgdb.json`.

Si el JSON está vacío o tiene menos de 5 juegos, la demo usa el catálogo de ejemplo de reserva. Al cambiar de fuente de datos (de ejemplo a IGDB), la demo limpia el `localStorage` antiguo una sola vez para resembrar los datos.

> **Importante:** IGDB no ofrece precios de venta ni de alquiler. Los precios y descuentos que muestra la demo son valores simulados asignados de forma determinista a cada juego. Las portadas, capturas y miniaturas de vídeo se cargan desde `images.igdb.com` y `img.youtube.com`, por lo que se necesita conexión a Internet para verlas. En el pie de página y en la ficha de cada juego se muestra la atribución y el enlace a IGDB.

## Funcionalidades implementadas

### Gestión de usuarios
- Registro de usuario (desde la pantalla de registro y desde el panel de administración).
- Inicio y cierre de sesión.
- Ver y modificar el perfil.
- Eliminar la propia cuenta con confirmación.

### Gestión de la biblioteca global
- Catálogo con búsqueda por título y filtro por género y plataforma (accesible sin sesión).
- Ficha detallada: descripción, géneros, plataformas, precios, descuento, capturas, vídeos y valoraciones.
- Compra y alquiler mediante PayPal simulado, con confirmación previa.
- Cálculo del importe de compra aplicando el descuento actual y restando el importe acumulado de alquileres.
- Conversión de un alquiler activo en compra.
- Lista de deseados con opción de aviso de bajada de precio.
- Valoraciones (positiva/negativa) con comentario opcional, solo para juegos comprados, instalados y jugados.
- Avisos de bajada de precio: se muestran en el menú y en «Deseados» comparando el precio actual con el precio de referencia del momento en que se marcó el juego.

### Gestión de la biblioteca de usuario
- Biblioteca personal con búsqueda y filtro por tipo (comprados/alquilados).
- Instalar, desinstalar y jugar (cada sesión de juego añade 1 hora).
- Extender el alquiler indicando una nueva fecha de vencimiento y pagando su importe.
- Devolver un juego comprado si se cumplen las condiciones del diseño (no devuelto previamente, valoración negativa y menos de 15 días desde la compra), con reembolso por PayPal simulado.
- Historial de juegos devueltos o con alquiler vencido.

### Administración
- Búsqueda avanzada de juegos.
- Alta, modificación y borrado de juegos (con confirmación).
- Configuración masiva de descuentos para varios juegos.
- Estadísticas globales y por juego: ventas, alquileres, dinero recaudado y horas jugadas.
- Registro de pagos (RNF 10).
- Listado de usuarios y alta de nuevos usuarios.

## Arquitectura del código

```text
src/
├── dominio/                 # Clases y reglas del dominio
│   ├── tipos.ts             # Usuario, Juego, JuegoUsuario, Comprado, Alquilado, ...
│   └── reglas.ts            # Precios, descuentos, devoluciones, valoraciones, formato
├── persistencia/            # Implementación de las DAO
│   ├── almacenamiento.ts    # Interfaces de almacén y claves de localStorage
│   ├── datosIniciales.ts    # Datos semilla de la demo
│   ├── daoUsuarioLocal.ts   # DAOUsuario
│   └── daoJuegoLocal.ts     # DAOJuego
├── negocio/                 # Componentes de negocio e interfaces
│   ├── interfaces.ts        # IUsuarioAnonimo, IUsuario, IBiblioteca*, IBusqueda, IPayPal
│   ├── ServicioUsuarios.ts          # Gestión de usuario
│   ├── GestionBibliotecaGlobal.ts   # IBusqueda + IBiblioteca + IBibliotecaAdministracion
│   ├── GestionBibliotecaUsuario.ts  # IBibliotecaUsuario
│   ├── PayPalMock.ts                # IPayPal simulado con registro de pagos
│   └── contenedor.ts                # Composición e inyección de dependencias
├── estado/
│   └── AppContext.tsx       # Sesión, datos recargados, avisos y toasts
├── vistas/
│   ├── componentes/         # Cabecera, Pie, Modal, ConfirmModal, PortadaJuego...
│   └── paginas/             # Catálogo, ficha, biblioteca, deseados, perfil, login y admin
├── pruebas/                 # Suite Vitest de los 34 casos de uso
│   ├── ayudas.ts
│   ├── usuarios.test.ts
│   ├── bibliotecaUsuario.test.ts
│   ├── bibliotecaGlobal.test.ts
│   ├── administracion.test.ts
│   └── cobertura.test.ts
├── App.tsx                  # Rutas (HashRouter)
├── main.tsx
└── styles.css               # Tema visual completo y responsive
```

Flujo de dependencias: **vistas → interfaces de negocio → DAOs/almacén o IPayPal**. Las vistas nunca acceden directamente a `localStorage` ni a las clases DAO.

## Decisiones y adaptaciones respecto al diseño

- **Descuento**: se almacena como porcentaje `0..100` y el precio final se calcula como `precioBase * (1 - descuento / 100)`.
- **Identificadores**: los IDs de `Usuario` y `Juego` se generan en la capa de persistencia (`u1`, `u2`… y `j1`, `j2`…), tal como indica el diseño. Los objetos hijos (`JuegoUsuario`, `Deseado`, `Valoracion`) usan identificadores generados al crearse.
- **Estado de `JuegoUsuario`**: cada usuario mantiene una única entrada activa por juego. Al comprar un juego alquilado, la entrada de alquiler pasa a comprado conservando instalación y horas jugadas. Las entradas devueltas o con alquiler vencido quedan en el historial y no están disponibles en la biblioteca.
- **Aviso de bajada de precio**: se añadió el atributo `precioReferencia` a `Deseado` para poder comparar el precio actual con el del momento de marcarlo. El documento no detallaba el mecanismo de notificación.
- **Coste de extensión de alquiler**: se cobra el precio de alquiler vigente del juego (con el descuento actual). Cada extensión suma un alquiler y su importe a las estadísticas.
- **Devoluciones**: descuentan una venta y su importe de las estadísticas; las horas jugadas se conservan.
- **Jugar**: al no existir ejecución real del juego en una demo web estática, cada pulsación de «Jugar 1 h» simula una hora de juego para desbloquear la valoración.
- **Doble confirmación (RNF 05)**: las operaciones críticas (pagos, devoluciones, borrado de juegos y eliminación de cuenta) se realizan desde un botón de acción y un diálogo de confirmación posterior.
- **Registro de pagos (RNF 10)**: todas las operaciones de pago y devolución pasan por `PayPalMock`, que las guarda y las muestra en el panel de administración.
- **Datos de IGDB**: los juegos reales incluyen portada, capturas, tráilers, géneros y plataformas de IGDB. El catálogo se limita a 12 juegos y los precios/descuentos son simulados, ya que IGDB no comercializa ni publica precios.

## Alcance y limitaciones de la demo

La demo está orientada a probar el flujo funcional y el diseño en capas. No pretende sustituir una implementación de producción:

- No hay backend real, base de datos SQL ni autenticación segura. Las contraseñas se guardan en `localStorage` en claro y se muestran en el perfil para facilitar las pruebas.
- PayPal es una simulación: no hay conexión con la API real. La pasarela acepta los pagos válidos y no se simula el rechazo salvo por importes no válidos.
- La expiración de alquileres se calcula en el momento de consultar la biblioteca; no hay un proceso en segundo plano que ejecute `at(fechaVencimiento)`.
- Los avisos de bajada de precio son avisos dentro de la aplicación; no se envían correos ni notificaciones push.
- La interfaz está solo en español y no se ha realizado una auditoría formal de accesibilidad WAI.
- No se implementan funcionalmente los requisitos no funcionales de despliegue real (balanceador, servidores, copias de seguridad); se documentan en el caso de estudio. La demo sí adopta decisiones de diseño que los facilitan, como separar DAOs de usuarios y juegos.

## Casos de uso interactivos

La demo incluye una sección **«Casos de uso»** en la cabecera (`/#/casos-de-uso`) con los 34 casos de uso del diseño. Al pulsar **«Simular caso de uso»**:

1. Se reinician los datos de demo y se inicia sesión con el actor correspondiente (anónimo, usuario, administrador o PayPal simulado).
2. La aplicación navega sola por sus pantallas reales, rellena formularios, pulsa botones de la interfaz y ejecuta las operaciones de negocio.
3. Un panel flotante va explicando cada paso, resalta el elemento sobre el que actúa y muestra el avance. Se puede avanzar con **«Siguiente»** o detener con **«Detener»**.
4. Al terminar se muestra un resumen y se puede repetir el caso o volver a la lista.

La definición de los guiones está en `src/demo/casosDemo.ts` y el ejecutor en `src/vistas/componentes/DemoRunner.tsx`. No requiere servicios externos ni Playwright en producción: es automatización de interfaz que viaja dentro de la propia demo estática.

## Pruebas

La demo incluye una suite automatizada con **Vitest** que cubre los **34 casos de uso** y sus flujos alternativos principales:

- Las pruebas usan los servicios de negocio y las DAO reales sobre un almacén en memoria (`AlmacenMemoria`), por lo que cada prueba parte de datos limpios.
- Se comprueban pagos, devoluciones, estadísticas, descuentos, avisos, valoraciones, alquileres vencidos, errores de validación, etc.
- `src/pruebas/cobertura.test.ts` verifica que cada caso de uso de `casos-de-uso.md` tiene su bloque de pruebas dedicado.
- `e2e/` contiene pruebas de interfaz con Playwright sobre la aplicación compilada (servida con `vite preview`).
- El workflow de despliegue ejecuta `npm test` y `npm run test:e2e` antes de publicar: si falla alguna prueba, no se despliega.

Además hay **17 pruebas E2E de interfaz con Playwright** (`e2e/`) que recorren en un navegador real los flujos principales: catálogo y ficha anónima, rutas protegidas, registro/login/perfil/eliminación de cuenta, compra con crédito de alquiler, alquiler/instalación/juego/extensión, devolución completa con reembolso, deseados y aviso de bajada de precio, CRUD de juegos, descuentos, estadísticas, pagos y alta de usuarios desde administración, además de la propia página de casos de uso interactivos.

La matriz completa caso de uso → pruebas está en [`PRUEBAS.md`](./PRUEBAS.md).

## Documentación relacionada

- `Caso Videojuegos.pdf`: documento de diseño original (se mantiene en local y no se distribuye en este repositorio).
- [`casos-de-uso.md`](./casos-de-uso.md): especificación detallada de los 34 casos de uso.
- [`PRUEBAS.md`](./PRUEBAS.md): estrategia de pruebas y matriz de cobertura.
