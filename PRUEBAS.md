# Pruebas de los casos de uso

La suite de pruebas está implementada con **Vitest** y verifica los **34 casos de uso** descritos en [`casos-de-uso.md`](./casos-de-uso.md).

## Ejecutar las pruebas

```bash
npm test          # ejecuta toda la suite una vez
npm run test:watch
npm run typecheck
```

## Qué se prueba

Las pruebas son de integración sobre la capa de negocio real:

- Se usan los servicios reales (`ServicioUsuarios`, `GestionBibliotecaGlobal`, `GestionBibliotecaUsuario`).
- Se usan las implementaciones reales de las DAO (`DAOUsuarioLocal`, `DAOJuegoLocal`).
- El almacenamiento es un `AlmacenMemoria`, por lo que cada prueba parte de un entorno limpio con los datos semilla.
- `PayPalMock` registra los pagos de verdad, permitiendo comprobar los importes, conceptos y el cumplimiento del RNF 10.

No se necesitan credenciales de IGDB ni conexión a Internet: las pruebas funcionan tanto con el catálogo de ejemplo como con el JSON de IGDB.

Además de los flujos principales, las pruebas cubren flujos alternativos relevantes: datos inválidos, duplicados, permisos/condiciones de devolución, alquileres vencidos, juegos ya comprados, operaciones inexistentes y actualizaciones de estadísticas.

`src/pruebas/cobertura.test.ts` lee los encabezados `###` de `casos-de-uso.md` y comprueba que cada uno de los 34 casos de uso tiene su bloque `describe(...)` en la suite, de modo que un caso nuevo sin pruebas hace fallar la suite.

## Matriz de cobertura

| # | Caso de uso | Archivo | Qué se comprueba |
|---|---|---|---|
| 1 | Registrar usuario | `src/pruebas/usuarios.test.ts` | Alta válida con ID asignado, duplicados, datos inválidos y alta con rol administrador |
| 2 | Iniciar sesión | `src/pruebas/usuarios.test.ts` | Credenciales válidas, contraseña incorrecta y usuario inexistente |
| 3 | Ver perfil | `src/pruebas/usuarios.test.ts` | Usuario existente y usuario inexistente |
| 4 | Modificar perfil | `src/pruebas/usuarios.test.ts` | Cambio de nombre y contraseña, duplicados y datos inválidos |
| 5 | Eliminar usuario | `src/pruebas/usuarios.test.ts` | Baja efectiva, pérdida de acceso y usuario inexistente |
| 6 | Cerrar sesión | `src/pruebas/usuarios.test.ts` | Usuario existente e inexistente |
| 7 | Buscar juego en biblioteca de usuario | `src/pruebas/bibliotecaUsuario.test.ts` | Juego comprado, alquilado activo, inexistente y alquiler vencido |
| 8 | Ver detalle de uso de juego | `src/pruebas/bibliotecaUsuario.test.ts` | Datos de compra y alquiler, juego o usuario inexistente |
| 9 | Devolver juego | `src/pruebas/bibliotecaUsuario.test.ts` | Devolución con reembolso y ajuste de estadísticas, alquilado, sin valoración negativa, positiva, más de 15 días y devolución repetida |
| 10 | Extender alquiler | `src/pruebas/bibliotecaUsuario.test.ts` | Ampliación de fecha, pago, acumulado y estadísticas; fechas inválidas, juego comprado, alquiler vencido e inexistente |
| 11 | Instalar | `src/pruebas/bibliotecaUsuario.test.ts` | Instalación correcta, doble instalación y alquiler vencido |
| 12 | Desinstalar | `src/pruebas/bibliotecaUsuario.test.ts` | Desinstalación correcta, juego no instalado e inexistente |
| 13 | Jugar | `src/pruebas/bibliotecaUsuario.test.ts` | Suma de horas al juego y a las estadísticas; juego no instalado o inexistente |
| 14 | Buscar juego | `src/pruebas/bibliotecaGlobal.test.ts` | Listado completo de la biblioteca global |
| 15 | Buscar por título | `src/pruebas/bibliotecaGlobal.test.ts` | Coincidencia parcial sin distinguir mayúsculas y búsqueda sin resultados |
| 16 | Buscar por género | `src/pruebas/bibliotecaGlobal.test.ts` | Filtrado por género y género sin juegos |
| 17 | Ver detalle de juego | `src/pruebas/bibliotecaGlobal.test.ts` | Datos completos del juego y juego inexistente |
| 18 | Alquilar | `src/pruebas/bibliotecaGlobal.test.ts` | Alta de alquiler, pago y estadísticas; juego ya comprado, alquiler duplicado, fecha pasada, permanencia en deseados y realquiler vencido con acumulación |
| 19 | Comprar | `src/pruebas/bibliotecaGlobal.test.ts` | Compra con pago y estadísticas; compra repetida; crédito de alquileres y conversión de alquiler en compra; borrado de deseados; usuario/juego inexistentes |
| 20 | Añadir juego a la biblioteca de usuario | `src/pruebas/bibliotecaGlobal.test.ts` | Campos completos del `Comprado` y del `Alquilado` añadidos y ausencia de duplicados |
| 21 | Pagar | `src/pruebas/bibliotecaGlobal.test.ts` | Registro de pago con ID, fecha e importe redondeado; rechazo de importes o datos inválidos sin registrar |
| 22 | Desmarcar como deseado | `src/pruebas/bibliotecaGlobal.test.ts` | Eliminación de deseados, idempotencia y usuario inexistente |
| 23 | Marcar como deseado | `src/pruebas/bibliotecaGlobal.test.ts` | Alta con y sin aviso, precio de referencia, duplicados, juego o usuario inexistente |
| 24 | Añadir aviso | `src/pruebas/bibliotecaGlobal.test.ts` | Aviso activo que detecta la bajada de precio tras un descuento y aviso desactivado que no alerta |
| 25 | Realizar valoración | `src/pruebas/bibliotecaGlobal.test.ts` | Valoración válida y pública, segunda valoración, juego no comprado/alquilado, no instalado y no jugado |
| 26 | Escribir comentario | `src/pruebas/bibliotecaGlobal.test.ts` | Comentario guardado y recortado, y valoración sin comentario |
| 27 | Buscar juego avanzada | `src/pruebas/administracion.test.ts` | Listado, filtro por plataforma, por género, combinación de criterios y sin resultados |
| 28 | Crear juego | `src/pruebas/administracion.test.ts` | Alta con ID, campos y estadísticas a cero; múltiples datos inválidos sin crear el juego |
| 29 | Modificar juego | `src/pruebas/administracion.test.ts` | Actualización conservando estadísticas; juego inexistente y datos inválidos |
| 30 | Borrar juego | `src/pruebas/administracion.test.ts` | Borrado y limpieza de referencias en bibliotecas, deseados y valoraciones; juego inexistente |
| 31 | Ver estadísticas | `src/pruebas/administracion.test.ts` | Disponibilidad de estadísticas globales y por juego |
| 32 | Ver estadísticas globales | `src/pruebas/administracion.test.ts` | Agregación exacta de todos los juegos y actualización tras compra y alquiler |
| 33 | Ver estadísticas de juego | `src/pruebas/administracion.test.ts` | Coincidencia con las estadísticas del juego, actualización tras compra y juego inexistente |
| 34 | Configurar descuentos | `src/pruebas/administracion.test.ts` | Aplicación a varios juegos y actualización de precios; descuento fuera de rango, lista vacía, juego inexistente y ausencia de cambios parciales |

## Pruebas E2E de interfaz (Playwright)

Además de las pruebas de negocio, la carpeta [`e2e/`](./e2e) contiene **17 pruebas E2E** que arrancan la aplicación compilada y la recorren con Chromium:

| Archivo | Flujo principal comprobado |
|---|---|
| `e2e/catalogo.spec.ts` | Búsqueda y filtro de catálogo, ficha anónima, redirección de rutas protegidas y bloqueo de acceso a administración para usuarios normales |
| `e2e/usuarios.spec.ts` | Registro, modificación de perfil, cierre de sesión, error de credenciales y eliminación de cuenta |
| `e2e/biblioteca.spec.ts` | Compra con crédito de alquiler, alquiler + instalación + juego + extensión, y flujo completo de compra + valoración negativa + devolución con reembolso |
| `e2e/deseados.spec.ts` | Marcar/desmarcar deseado y aviso de bajada de precio tras configurar un descuento desde administración |
| `e2e/administracion.spec.ts` | CRUD de juegos, búsqueda avanzada, descuentos, estadísticas, registro de pagos y alta de usuarios |
| `e2e/casos-demo.spec.ts` | Página de casos de uso interactivos: listado de los 34 casos, lista de pasos con estados hecho/actual/pendiente y simulaciones en directo de Comprar, Registrar usuario y Configurar descuentos |

Se ejecutan con:

```bash
npx playwright install chromium   # solo la primera vez
npm run test:e2e                  # construye la app y ejecuta Playwright
```

## Integración continua

El workflow [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) ejecuta `npm test` y `npm run test:e2e` antes de construir y desplegar en GitHub Pages. Si alguna prueba falla, el despliegue no continúa.
