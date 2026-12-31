# Casos de uso — Plataforma de videojuegos

Documento de especificación de los casos de uso del caso de estudio **«Plataforma de videojuegos»** (Carlos Blanco).

Los casos de uso **Comprar** y **Realizar valoración** se transcriben literalmente de las plantillas incluidas en el documento original. El resto de casos de uso se detallan siguiendo exactamente la misma plantilla.

## Índice

- [Gestión de usuarios](#gestión-de-usuarios)
  - Registrar usuario
  - Iniciar sesión
  - Ver perfil
  - Modificar perfil
  - Eliminar usuario
  - Cerrar sesión
- [Gestión de biblioteca de usuario](#gestión-de-biblioteca-de-usuario)
  - Buscar juego en biblioteca de usuario
  - Ver detalle de uso de juego
  - Devolver juego
  - Extender alquiler
  - Instalar
  - Desinstalar
  - Jugar
- [Gestión de biblioteca global](#gestión-de-biblioteca-global)
  - Buscar juego
  - Buscar por título
  - Buscar por género
  - Ver detalle de juego
  - Alquilar
  - Comprar
  - Añadir juego a la biblioteca de usuario
  - Pagar
  - Desmarcar como deseado
  - Marcar como deseado
  - Añadir aviso
  - Realizar valoración
  - Escribir comentario
  - Buscar juego avanzada
  - Crear juego
  - Modificar juego
  - Borrar juego
  - Ver estadísticas
  - Ver estadísticas globales
  - Ver estadísticas de juego
  - Configurar descuentos

---

## Gestión de usuarios

### Registrar usuario

| Campo | Contenido |
|---|---|
| **Nombre** | Registrar usuario |
| **Descripción** | El Anónimo o el Administrador crea una nueva cuenta de usuario en la plataforma |
| **Actores primarios** | Anónimo, Administrador |
| **Actores secundarios** | |
| **Evento de activación** | El caso de uso comienza cuando el Anónimo o el Administrador selecciona la opción de registrar un nuevo usuario |
| **Precondiciones** | El usuario no dispone de una cuenta previa en la plataforma y no existe otro usuario con el mismo nombre |
| **Flujo principal** | 1. El sistema solicita los datos del nuevo usuario<br>2. El actor introduce los datos personales y las credenciales del nuevo usuario<br>3. El sistema valida que los datos son correctos y que el nombre de usuario no está en uso<br>4. El sistema crea el usuario en persistencia (registrarUsuario(u: Usuario): boolean), asignándole un identificador<br>5. El sistema informa de que el registro se ha realizado correctamente |
| **Postcondiciones** | El nuevo usuario queda registrado en el sistema con un identificador generado por la capa de persistencia y puede iniciar sesión |
| **Flujos alternativos** | 2a. Datos obligatorios incompletos o inválidos<br>1. El sistema muestra un error y vuelve al paso 2.<br>3a. Ya existe un usuario con ese nombre<br>1. El sistema muestra un error y vuelve al paso 2. |

### Iniciar sesión

| Campo | Contenido |
|---|---|
| **Nombre** | Iniciar sesión |
| **Descripción** | El Anónimo se autentica con sus credenciales y accede a las funcionalidades de usuario registrado |
| **Actores primarios** | Anónimo |
| **Actores secundarios** | |
| **Evento de activación** | El caso de uso comienza cuando el Anónimo selecciona la opción de iniciar sesión |
| **Precondiciones** | El actor no ha iniciado sesión y dispone de una cuenta registrada en la plataforma |
| **Flujo principal** | 1. El sistema solicita el nombre de usuario y la contraseña<br>2. El Anónimo introduce sus credenciales<br>3. El sistema comprueba que existe un usuario con ese nombre y que la contraseña coincide (iniciarSesion(nombre: String, password: String): String)<br>4. El sistema devuelve el identificador del usuario, que será necesario para realizar la mayoría de operaciones sobre su perfil o su biblioteca de juegos<br>5. El sistema muestra la vista de usuario con las funcionalidades de usuario registrado |
| **Postcondiciones** | El usuario queda autenticado y asociado a su identificador de usuario |
| **Flujos alternativos** | 2a. Credenciales incompletas o incorrectas<br>1. El sistema muestra un error y vuelve al paso 2. |

### Ver perfil

| Campo | Contenido |
|---|---|
| **Nombre** | Ver perfil |
| **Descripción** | El Usuario o el Administrador consulta los datos de su perfil |
| **Actores primarios** | Usuario, Administrador |
| **Actores secundarios** | |
| **Evento de activación** | El caso de uso comienza cuando el Usuario o el Administrador selecciona la opción de ver perfil |
| **Precondiciones** | El actor ha iniciado sesión en la plataforma |
| **Flujo principal** | 1. El sistema obtiene los datos del usuario a partir de su identificador (verPerfil(id: String): Usuario)<br>2. El sistema muestra los datos del perfil del usuario<br>&nbsp;&nbsp;&nbsp;&nbsp;extension point: modificar<br>3. El caso de uso finaliza |
| **Postcondiciones** | Se muestran los datos del perfil del usuario sin modificar el sistema |
| **Flujos alternativos** | 1a. El identificador no corresponde a ningún usuario<br>1. El sistema muestra un error y termina.<br>2a. El actor decide modificar el perfil<br>1. Se ejecuta la extensión Modificar perfil (condición: modificar). |

### Modificar perfil

| Campo | Contenido |
|---|---|
| **Nombre** | Modificar perfil |
| **Descripción** | El Usuario o el Administrador modifica los datos de su propio perfil |
| **Actores primarios** | Usuario, Administrador |
| **Actores secundarios** | |
| **Evento de activación** | El caso de uso comienza cuando el Usuario o el Administrador selecciona la opción de modificar perfil, o cuando se ejecuta la extensión «extend» desde Ver perfil en el punto de extensión modificar |
| **Precondiciones** | El actor ha iniciado sesión y su perfil existe en el sistema |
| **Flujo principal** | 1. El sistema muestra los datos actuales del perfil<br>2. El actor introduce los nuevos datos del perfil<br>3. El sistema valida los datos introducidos<br>4. El sistema actualiza el usuario en persistencia (modificarPerfil(u: Usuario): boolean)<br>5. El sistema informa de que el perfil se ha modificado correctamente |
| **Postcondiciones** | Los datos del perfil del usuario quedan actualizados en el sistema |
| **Flujos alternativos** | 1a. El actor no ha iniciado sesión<br>1. El sistema muestra un error y termina.<br>3a. Los datos introducidos no son válidos<br>1. El sistema muestra un error y vuelve al paso 2. |

### Eliminar usuario

| Campo | Contenido |
|---|---|
| **Nombre** | Eliminar usuario |
| **Descripción** | El Usuario o el Administrador elimina su propia cuenta de la plataforma |
| **Actores primarios** | Usuario, Administrador |
| **Actores secundarios** | |
| **Evento de activación** | El caso de uso comienza cuando el Usuario o el Administrador selecciona la opción de eliminar usuario |
| **Precondiciones** | El actor ha iniciado sesión y su cuenta existe en el sistema |
| **Flujo principal** | 1. El sistema muestra los datos de la cuenta y solicita confirmación para eliminarla<br>2. El actor confirma la eliminación (doble confirmación, RNF 05)<br>3. El sistema elimina la cuenta y sus datos asociados en persistencia (eliminarUsuario(id: String): boolean)<br>4. El sistema cierra la sesión, redirige a la vista de usuario anónimo e informa de que la cuenta se ha eliminado |
| **Postcondiciones** | La cuenta del usuario y sus datos asociados quedan eliminados del sistema; el usuario no puede volver a iniciar sesión con ella |
| **Flujos alternativos** | 2a. El actor cancela la confirmación<br>1. El caso de uso termina sin eliminar la cuenta.<br>3a. Se produce un error al eliminar la cuenta<br>1. El sistema informa del error, no elimina la cuenta y mantiene la sesión. |

### Cerrar sesión

| Campo | Contenido |
|---|---|
| **Nombre** | Cerrar sesión |
| **Descripción** | El Usuario finaliza su sesión y vuelve al estado de usuario anónimo |
| **Actores primarios** | Usuario |
| **Actores secundarios** | |
| **Evento de activación** | El caso de uso comienza cuando el Usuario selecciona la opción de cerrar sesión |
| **Precondiciones** | El Usuario ha iniciado sesión |
| **Flujo principal** | 1. El Usuario selecciona la opción de cerrar sesión<br>2. El sistema invalida la sesión del usuario (cerrarSesion(id: String): boolean)<br>3. El sistema redirige a la vista de usuario anónimo |
| **Postcondiciones** | El usuario deja de estar autenticado y solo dispone de las funcionalidades de usuario anónimo |
| **Flujos alternativos** | — |

---

## Gestión de biblioteca de usuario

### Buscar juego en biblioteca de usuario

| Campo | Contenido |
|---|---|
| **Nombre** | Buscar juego en biblioteca de usuario |
| **Descripción** | El Usuario busca un juego dentro de su biblioteca personal de juegos |
| **Actores primarios** | Usuario |
| **Actores secundarios** | |
| **Evento de activación** | El caso de uso comienza cuando el Usuario selecciona la opción de buscar un juego en su biblioteca |
| **Precondiciones** | El Usuario ha iniciado sesión en la plataforma |
| **Flujo principal** | 1. El sistema solicita el juego a buscar en la biblioteca del usuario<br>2. El Usuario introduce el criterio de búsqueda (identificador o datos del juego)<br>3. El sistema obtiene el usuario y el juego y recorre los juegos de usuario del usuario hasta localizar el que se corresponde con el juego buscado (buscarJuegoDeUsuario(idUsr: String, idJuego: String): JuegoUsuario)<br>4. El sistema devuelve y muestra el juego de usuario encontrado |
| **Postcondiciones** | Se muestra el JuegoUsuario localizado en la biblioteca del usuario |
| **Flujos alternativos** | 3a. El juego no se encuentra en la biblioteca del usuario<br>1. El sistema informa de que el juego no está en su biblioteca y termina. |

### Ver detalle de uso de juego

| Campo | Contenido |
|---|---|
| **Nombre** | Ver detalle de uso de juego |
| **Descripción** | El Usuario consulta los datos concretos de uso de un juego de su biblioteca personal |
| **Actores primarios** | Usuario |
| **Actores secundarios** | |
| **Evento de activación** | El caso de uso comienza cuando el Usuario selecciona la opción de ver el detalle de uso de un juego de su biblioteca |
| **Precondiciones** | El Usuario ha iniciado sesión y el juego está disponible en su biblioteca |
| **Flujo principal** | 1. include(Buscar juego en biblioteca de usuario)<br>2. El sistema obtiene el juego de usuario correspondiente (verDetalleDeUso(idUsr: String, idJuegoUsr: String): JuegoUsuario)<br>3. El sistema muestra el detalle de uso del juego: tipo (Comprado o Alquilado), fecha, precio, si está instalado, horas jugadas y, según el caso, si se devolvió previamente o la fecha de vencimiento, el importe acumulado y las veces alquilado |
| **Postcondiciones** | Se muestra la información de uso del juego sin modificar el sistema |
| **Flujos alternativos** | 1a. El juego no está en la biblioteca del usuario<br>1. El sistema muestra un error y termina. |

### Devolver juego

| Campo | Contenido |
|---|---|
| **Nombre** | Devolver juego |
| **Descripción** | El Usuario devuelve un juego comprado y el sistema le reembolsa su importe mediante PayPal |
| **Actores primarios** | Usuario |
| **Actores secundarios** | PayPal (a través de Pagar) |
| **Evento de activación** | El caso de uso comienza cuando el Usuario selecciona la opción de devolver un juego comprado de su biblioteca |
| **Precondiciones** | El Usuario ha iniciado sesión; el juego ha sido comprado (no alquilado); no ha sido devuelto anteriormente; existe una valoración negativa del usuario sobre ese juego; y no han pasado más de 15 días desde la fecha de compra |
| **Flujo principal** | 1. El sistema obtiene el juego de usuario a partir del usuario y del juego (obtenerJuegoDeUsuario)<br>2. El sistema comprueba que el juego es de tipo Comprado<br>3. El sistema comprueba que no ha sido devuelto previamente (devueltoPreviamente = false)<br>4. El sistema comprueba que no han pasado más de 15 días desde la fecha de compra (fechaActual - fecha &lt; 15 días)<br>5. El sistema comprueba que existe una valoración del usuario sobre el juego con voto negativo<br>6. El sistema marca el juego como devuelto (devueltoPreviamente = true) y lo marca como no comprado (pasa al estado No activo y deja de estar disponible en la biblioteca)<br>7. include(Pagar): el sistema realiza el pago de la devolución al usuario por PayPal (pagar(SISTEMA, idUsr, "DEVOLUCION"+ju.juego.id, ju.precio))<br>8. El sistema informa de que la devolución se ha realizado con éxito y devuelve true |
| **Postcondiciones** | El juego queda marcado como devuelto, deja de estar disponible como comprado en la biblioteca del usuario y se ha abonado al usuario el importe de la compra por PayPal |
| **Flujos alternativos** | 2a. El juego es Alquilado<br>1. El sistema informa de que no es posible realizar la operación, devuelve false y termina.<br>3a. El juego ya fue devuelto anteriormente<br>1. El sistema informa de que no es posible realizar la operación, devuelve false y termina.<br>4a. Han pasado 15 días o más desde la fecha de compra<br>1. El sistema informa de que no es posible realizar la operación, devuelve false y termina.<br>5a. No existe una valoración negativa del usuario sobre el juego<br>1. El sistema informa de que no es posible realizar la operación, devuelve false y termina.<br>7a. PayPal no valida o no completa el pago de la devolución<br>1. El sistema informa de que no es posible realizar la operación y devuelve false. |

### Extender alquiler

| Campo | Contenido |
|---|---|
| **Nombre** | Extender alquiler |
| **Descripción** | El Usuario prolonga la fecha de vencimiento de un juego alquilado realizando el pago correspondiente |
| **Actores primarios** | Usuario |
| **Actores secundarios** | PayPal (a través de Pagar) |
| **Evento de activación** | El caso de uso comienza cuando el Usuario selecciona la opción de extender el alquiler de un juego alquilado de su biblioteca |
| **Precondiciones** | El Usuario ha iniciado sesión y el juego está alquilado actualmente en su biblioteca (alquiler vigente, antes de la fecha de vencimiento) |
| **Flujo principal** | 1. El sistema obtiene el juego de usuario y comprueba que está en estado Alquilado<br>2. El sistema solicita la nueva fecha de vencimiento (tiempo de extensión)<br>3. El Usuario indica la nueva fecha de vencimiento<br>4. El sistema valida que la nueva fecha es posterior a la fecha de vencimiento actual<br>5. El sistema calcula el importe de la extensión<br>6. include(Pagar): el Usuario paga el importe de la extensión mediante PayPal<br>7. El sistema actualiza la fecha de vencimiento y suma el importe de la extensión al importe acumulado gastado en alquileres (extenderAlquiler(idUsr: String, idJuegoUsr: String, tiempoExtension: Date): boolean)<br>8. El sistema guarda la modificación del juego de usuario en persistencia e informa de que la extensión se ha realizado correctamente |
| **Postcondiciones** | El alquiler del juego continúa activo hasta la nueva fecha de vencimiento y el importe acumulado gastado en alquileres queda actualizado |
| **Flujos alternativos** | 1a. El juego no está alquilado actualmente (está comprado o no activo)<br>1. El sistema informa de que no es posible realizar la operación y termina.<br>3a. La nueva fecha de vencimiento no es posterior a la actual<br>1. El sistema muestra un error y vuelve al paso 2.<br>6a. El pago no se valida<br>1. El sistema informa del error y no modifica el alquiler. |

### Instalar

| Campo | Contenido |
|---|---|
| **Nombre** | Instalar |
| **Descripción** | El Usuario instala en su equipo un juego disponible en su biblioteca |
| **Actores primarios** | Usuario |
| **Actores secundarios** | |
| **Evento de activación** | El caso de uso comienza cuando el Usuario selecciona la opción de instalar un juego de su biblioteca |
| **Precondiciones** | El Usuario ha iniciado sesión; el juego está disponible en su biblioteca (comprado o con alquiler vigente) y no está instalado actualmente |
| **Flujo principal** | 1. El sistema comprueba que el juego está disponible en la biblioteca del usuario y que no está ya instalado<br>2. El sistema instala el juego y marca el JuegoUsuario como instalado (instalar(idUsr: String, idJuegoUsr: String): boolean)<br>3. El sistema guarda la modificación en persistencia<br>4. El sistema informa de que la instalación se ha completado |
| **Postcondiciones** | El juego queda marcado como instalado en la biblioteca del usuario |
| **Flujos alternativos** | 1a. El juego no está disponible en la biblioteca del usuario o ya está instalado<br>1. El sistema muestra un error y termina. |

### Desinstalar

| Campo | Contenido |
|---|---|
| **Nombre** | Desinstalar |
| **Descripción** | El Usuario desinstala un juego que tiene instalado en su equipo |
| **Actores primarios** | Usuario |
| **Actores secundarios** | |
| **Evento de activación** | El caso de uso comienza cuando el Usuario selecciona la opción de desinstalar un juego instalado de su biblioteca |
| **Precondiciones** | El Usuario ha iniciado sesión; el juego está disponible en su biblioteca y está instalado actualmente |
| **Flujo principal** | 1. El sistema comprueba que el juego está disponible en la biblioteca del usuario y que está instalado<br>2. El sistema desinstala el juego y marca el JuegoUsuario como no instalado (desinstalar(idUsr: String, idJuegoUsr: String): boolean)<br>3. El sistema guarda la modificación en persistencia<br>4. El sistema informa de que la desinstalación se ha completado |
| **Postcondiciones** | El juego queda marcado como no instalado en la biblioteca del usuario, conservándose el resto de sus datos de uso (fecha, precio, horas jugadas, etc.) |
| **Flujos alternativos** | 1a. El juego no está disponible en la biblioteca del usuario o no está instalado<br>1. El sistema muestra un error y termina. |

### Jugar

| Campo | Contenido |
|---|---|
| **Nombre** | Jugar |
| **Descripción** | El Usuario ejecuta un juego instalado de su biblioteca y el sistema acumula las horas jugadas |
| **Actores primarios** | Usuario |
| **Actores secundarios** | |
| **Evento de activación** | El caso de uso comienza cuando el Usuario selecciona la opción de jugar a un juego instalado de su biblioteca |
| **Precondiciones** | El Usuario ha iniciado sesión; el juego está disponible en su biblioteca (comprado o con alquiler vigente) y está instalado actualmente |
| **Flujo principal** | 1. El sistema comprueba que el juego está disponible en la biblioteca del usuario y que está instalado<br>2. El sistema inicia la ejecución del juego (jugar(idUsr: String, idJuegoUsr: String): boolean)<br>3. El sistema contabiliza el tiempo de juego y actualiza las horas jugadas del JuegoUsuario<br>4. Al finalizar la partida, el sistema guarda las horas jugadas actualizadas en persistencia |
| **Postcondiciones** | Las horas jugadas del juego quedan actualizadas; si el juego es comprado, el usuario cumple los requisitos de uso para poder realizar una valoración sobre él |
| **Flujos alternativos** | 1a. El juego no está disponible en la biblioteca del usuario<br>1. El sistema muestra un error y termina.<br>1b. El juego no está instalado<br>1. El sistema muestra un error y termina. |

---

## Gestión de biblioteca global

### Buscar juego

| Campo | Contenido |
|---|---|
| **Nombre** | Buscar juego |
| **Descripción** | El Anónimo o el Usuario busca juegos en la biblioteca global mediante un criterio de búsqueda |
| **Actores primarios** | Anónimo, Usuario |
| **Actores secundarios** | |
| **Evento de activación** | El caso de uso comienza cuando el actor selecciona la opción de buscar un juego en la biblioteca global |
| **Precondiciones** | Ninguna; el caso de uso es accesible sin autenticación |
| **Flujo principal** | 1. El sistema solicita el criterio de búsqueda (título o género)<br>2. El actor indica el criterio de búsqueda (ver Buscar por título y Buscar por género)<br>3. El sistema busca en la biblioteca global los juegos que cumplen el criterio<br>4. El sistema muestra la lista de juegos encontrados con su información básica |
| **Postcondiciones** | Se muestra la lista de juegos de la biblioteca global que cumplen el criterio de búsqueda |
| **Flujos alternativos** | 4a. No existe ningún juego que cumpla el criterio de búsqueda<br>1. El sistema muestra una lista vacía o un mensaje indicando que no hay resultados. |

### Buscar por título

| Campo | Contenido |
|---|---|
| **Nombre** | Buscar por título |
| **Descripción** | El Anónimo o el Usuario busca en la biblioteca global los juegos cuyo título coincide con el texto indicado. Es una especialización (generalización) de Buscar juego |
| **Actores primarios** | Anónimo, Usuario |
| **Actores secundarios** | |
| **Evento de activación** | El caso de uso comienza cuando el actor selecciona la opción de buscar por título |
| **Precondiciones** | Ninguna; el caso de uso es accesible sin autenticación |
| **Flujo principal** | 1. El sistema solicita el título o parte del título a buscar<br>2. El actor introduce el texto del título<br>3. El sistema obtiene los juegos de la biblioteca global cuyo título coincide (buscarJuegoPorTitulo(titulo: String): Juego[*])<br>4. El sistema muestra la lista de juegos encontrados |
| **Postcondiciones** | Se muestran los juegos cuyo título coincide con el texto introducido |
| **Flujos alternativos** | 4a. No existe ningún juego cuyo título coincida<br>1. El sistema muestra una lista vacía o un mensaje indicando que no hay resultados. |

### Buscar por género

| Campo | Contenido |
|---|---|
| **Nombre** | Buscar por género |
| **Descripción** | El Anónimo o el Usuario busca en la biblioteca global los juegos de un género determinado. Es una especialización (generalización) de Buscar juego |
| **Actores primarios** | Anónimo, Usuario |
| **Actores secundarios** | |
| **Evento de activación** | El caso de uso comienza cuando el actor selecciona la opción de buscar por género |
| **Precondiciones** | Ninguna; el caso de uso es accesible sin autenticación |
| **Flujo principal** | 1. El sistema muestra los géneros disponibles (Accion, Rol, Estrategia, Deportivo, Lucha)<br>2. El actor selecciona un género (TipoGenero)<br>3. El sistema obtiene los juegos de la biblioteca global de ese género (buscarJuegoPorGenero(genero: TipoGenero): Juego[*])<br>4. El sistema muestra la lista de juegos encontrados |
| **Postcondiciones** | Se muestran los juegos que pertenecen al género seleccionado |
| **Flujos alternativos** | 4a. No existe ningún juego del género seleccionado<br>1. El sistema muestra una lista vacía o un mensaje indicando que no hay resultados. |

### Ver detalle de juego

| Campo | Contenido |
|---|---|
| **Nombre** | Ver detalle de juego |
| **Descripción** | El Anónimo o el Usuario consulta la información detallada de un juego de la biblioteca global |
| **Actores primarios** | Anónimo, Usuario |
| **Actores secundarios** | |
| **Evento de activación** | El caso de uso comienza cuando el actor selecciona un juego de la biblioteca global para ver su detalle |
| **Precondiciones** | El juego seleccionado existe en la biblioteca global |
| **Flujo principal** | 1. include(Buscar juego)<br>2. El actor selecciona un juego de la lista de resultados<br>3. El sistema obtiene los datos del juego, su material multimedia (capturas y vídeos), sus géneros, plataformas, precios, descuento actual y valoraciones (verDetalleJuego(id: String): Juego)<br>4. El sistema muestra la ficha detallada del juego |
| **Postcondiciones** | Se muestra la información detallada del juego sin modificar el sistema |
| **Flujos alternativos** | 2a. El juego seleccionado no existe<br>1. El sistema muestra un error y termina. |

### Alquilar

| Campo | Contenido |
|---|---|
| **Nombre** | Alquilar |
| **Descripción** | El Usuario alquila un juego de la biblioteca global pagando su precio de alquiler mediante PayPal; el juego pasa a formar parte de su biblioteca hasta la fecha de vencimiento |
| **Actores primarios** | Usuario |
| **Actores secundarios** | PayPal (a través de Pagar) |
| **Evento de activación** | El caso de uso comienza cuando el Usuario selecciona la opción de alquilar un juego de la biblioteca global |
| **Precondiciones** | El Usuario ha iniciado sesión; el juego no está comprado ni alquilado actualmente por el Usuario (no está disponible en su biblioteca como compra o alquiler vigente) |
| **Flujo principal** | 1. El sistema obtiene el usuario y el juego y comprueba que el juego no es propiedad del usuario ni está alquilado actualmente por él<br>2. El sistema muestra las condiciones del alquiler y solicita el tiempo de alquiler<br>3. El Usuario indica el tiempo de alquiler (fecha de vencimiento)<br>4. El sistema calcula la fecha de vencimiento y el importe del alquiler a partir del precio base de alquiler aplicando el descuento actual<br>5. include(Pagar): el Usuario paga el importe del alquiler mediante PayPal<br>6. include(Añadir juego a la biblioteca de usuario): el juego se añade a la biblioteca del usuario como Alquilado, con la fecha de alquiler, la fecha de vencimiento, el precio del último alquiler, el importe acumulado y el número de veces alquilado<br>7. El sistema informa de que el alquiler se ha realizado correctamente |
| **Postcondiciones** | El juego queda disponible en la biblioteca del usuario en estado Alquilado hasta la fecha de vencimiento. Si el juego estaba en la lista de deseados, sigue estando en ella tras el alquiler |
| **Flujos alternativos** | 1a. El juego ya es propiedad del usuario o está alquilado actualmente<br>1. El sistema informa de que no es posible realizar el alquiler y termina.<br>1b. El usuario alquiló el juego anteriormente pero el alquiler ya venció<br>1. Se realiza un nuevo alquiler, actualizando la fecha de vencimiento y el precio del último alquiler, sumando el nuevo importe al importe acumulado e incrementando el número de veces alquilado.<br>3a. La fecha de vencimiento indicada no es válida (anterior o igual a la fecha actual)<br>1. El sistema muestra un error y vuelve al paso 2.<br>5a. El pago no se valida<br>1. El sistema informa del error y el juego no se añade a la biblioteca. |

### Comprar

| Campo | Contenido |
|---|---|
| **Nombre** | Comprar |
| **Descripción** | El Usuario realiza la compra de un juego |
| **Actores primarios** | Usuario |
| **Actores secundarios** | |
| **Evento de activación** | El caso de uso comienza cuando el Usuario selecciona la opción de comprar |
| **Precondiciones** | El juego no ha sido comprado previamente por el Usuario y no está actualmente disponible en su biblioteca |
| **Flujo principal** | 1. El sistema calcula el importe del juego aplicando los descuentos<br>2. include(Pagar)<br>3. include(Añadir juego a la biblioteca de usuario)<br>4. include(Desmarcar como deseado) |
| **Postcondiciones** | El juego queda añadido a la biblioteca del usuario como comprado |
| **Flujos alternativos** | 1a. El juego ha sido alquilado previamente<br>1. El sistema calcula el importe del juego aplicando los descuentos y restando la suma del coste de los alquileres |

### Añadir juego a la biblioteca de usuario

| Campo | Contenido |
|---|---|
| **Nombre** | Añadir juego a la biblioteca de usuario |
| **Descripción** | El sistema incorpora un juego a la biblioteca personal del Usuario como comprado o alquilado |
| **Actores primarios** | Usuario (caso de uso incluido, invocado desde Alquilar y Comprar) |
| **Actores secundarios** | |
| **Evento de activación** | El caso de uso se ejecuta como caso de uso incluido («include») desde Alquilar o Comprar, una vez validado el pago |
| **Precondiciones** | El usuario está autenticado; el juego existe en la biblioteca global; el pago de la compra o del alquiler se ha realizado correctamente; el juego no está ya en la biblioteca del usuario en el estado que se va a añadir |
| **Flujo principal** | 1. El sistema crea el JuegoUsuario correspondiente (Comprado o Alquilado) con los datos de la operación: fecha, precio, instalado = false, horasJugadas = 0 y, según el caso, devueltoPreviamente = false o los datos del alquiler<br>2. El sistema añade el juego de usuario a la lista de juegos del usuario y lo asocia al juego de la biblioteca global<br>3. El sistema actualiza el usuario (modificarUsuario(u)) y el juego (modificarJuego(j)) en persistencia<br>4. El sistema confirma que el juego ya está disponible en la biblioteca del usuario |
| **Postcondiciones** | El juego forma parte de la biblioteca del usuario como Comprado o Alquilado y queda actualizado en el correspondiente estado |
| **Flujos alternativos** | 1a. El juego ya estaba en la biblioteca del usuario en el estado correspondiente<br>1. El sistema no lo duplica y continúa con el resultado de la operación que lo invocó. |

### Pagar

| Campo | Contenido |
|---|---|
| **Nombre** | Pagar |
| **Descripción** | El sistema realiza el pago correspondiente a una operación económica del Usuario (compra, alquiler, extensión de alquiler o devolución) mediante PayPal |
| **Actores primarios** | Usuario |
| **Actores secundarios** | PayPal (servicio externo de pago) |
| **Evento de activación** | El caso de uso se ejecuta como caso de uso incluido («include») desde Alquilar, Comprar, Extender alquiler o Devolver juego |
| **Precondiciones** | El usuario está autenticado (salvo en la devolución, en la que el pago se realiza desde el sistema al usuario); se ha calculado el importe y se conocen el origen, el destino y el concepto del pago |
| **Flujo principal** | 1. El sistema determina los datos del pago: identificador de origen (idUsr en compras, alquileres y extensiones; SISTEMA en devoluciones), identificador de destino (SISTEMA en compras, alquileres y extensiones; idUsr en devoluciones), concepto e importe<br>2. El sistema solicita el pago al servicio externo PayPal (IPayPal.pagar(idOrigen: String, idDestino: String, concepto: String, importe: float): boolean)<br>3. PayPal procesa el pago y devuelve el resultado (verdadero si se completa, falso en caso contrario)<br>4. El sistema registra la operación de pago realizada (RNF 10) y comunica el resultado a la operación que lo ha invocado |
| **Postcondiciones** | Si el pago se completa, queda registrado en la base de datos y se comunica el éxito a la operación que lo ha invocado |
| **Flujos alternativos** | 1a. El importe del pago no es válido (nulo o negativo)<br>1. El sistema muestra un error, devuelve false y la operación no continúa.<br>2a. PayPal rechaza el pago o no lo valida<br>1. El sistema recibe false, informa del error y la operación que incluyó Pagar no continúa. |

### Desmarcar como deseado

| Campo | Contenido |
|---|---|
| **Nombre** | Desmarcar como deseado |
| **Descripción** | El Usuario elimina un juego de su lista de juegos deseados |
| **Actores primarios** | Usuario (también se ejecuta como caso de uso incluido desde Comprar) |
| **Actores secundarios** | |
| **Evento de activación** | El caso de uso comienza cuando el Usuario selecciona la opción de desmarcar como deseado un juego de su lista de deseados, o cuando se ejecuta como «include» desde Comprar |
| **Precondiciones** | El usuario está autenticado y el juego se encuentra en la lista de deseados del usuario |
| **Flujo principal** | 1. El sistema localiza el juego en la lista de deseados del usuario<br>2. El sistema elimina el Deseado correspondiente de la lista, junto con su indicación de aviso si la tenía<br>3. El sistema actualiza el usuario en persistencia (modificarUsuario)<br>4. El sistema informa de que el juego ya no está en la lista de deseados |
| **Postcondiciones** | El juego deja de estar en la lista de deseados del usuario y no se generarán avisos de bajada de precio asociados a él |
| **Flujos alternativos** | 1a. El juego no está en la lista de deseados (por ejemplo, al ejecutarse desde Comprar)<br>1. El sistema no modifica nada y continúa con la operación que lo invocó. |

### Marcar como deseado

| Campo | Contenido |
|---|---|
| **Nombre** | Marcar como deseado |
| **Descripción** | El Usuario añade un juego a su lista de juegos deseados, pudiendo indicar si desea recibir un aviso si el juego baja de precio |
| **Actores primarios** | Usuario |
| **Actores secundarios** | |
| **Evento de activación** | El caso de uso comienza cuando el Usuario selecciona la opción de marcar como deseado un juego de la biblioteca global |
| **Precondiciones** | El Usuario ha iniciado sesión, el juego existe en la biblioteca global y no está ya en su lista de deseados |
| **Flujo principal** | 1. El sistema comprueba que el juego no está ya en la lista de deseados del usuario<br>2. El sistema solicita si el usuario desea recibir un aviso si el juego baja de precio<br>3. El Usuario indica si desea recibir el aviso<br>&nbsp;&nbsp;&nbsp;&nbsp;extension point: aviso<br>4. El sistema crea un objeto Deseado con el juego y el valor de aviso correspondiente y lo añade a la lista de deseados del usuario<br>5. El sistema guarda la modificación del usuario en persistencia (marcarComoDeseado(idUsr: String, idJuego: String, aviso: boolean): boolean)<br>6. El sistema informa de que el juego se ha añadido a la lista de deseados |
| **Postcondiciones** | El juego queda añadido a la lista de deseados del usuario con la indicación de aviso elegida |
| **Flujos alternativos** | 1a. El juego ya está en la lista de deseados del usuario<br>1. El sistema no lo añade de nuevo y muestra un mensaje.<br>3a. El Usuario no desea recibir aviso<br>1. Se crea el Deseado con aviso = false y continúa en el paso 4.<br>3b. El Usuario desea recibir aviso<br>1. Se ejecuta la extensión Añadir aviso (condición: aviso). |

### Añadir aviso

| Campo | Contenido |
|---|---|
| **Nombre** | Añadir aviso |
| **Descripción** | El Usuario indica que desea que el sistema le avise si el juego marcado como deseado baja de precio |
| **Actores primarios** | Usuario |
| **Actores secundarios** | |
| **Evento de activación** | El caso de uso se ejecuta durante Marcar como deseado, en el punto de extensión aviso, cuando el Usuario indica que desea recibir un aviso si el juego baja de precio (condición: aviso) |
| **Precondiciones** | Se está ejecutando Marcar como deseado y el juego se está añadiendo a la lista de deseados del usuario |
| **Flujo principal** | 1. El sistema establece el atributo aviso del Deseado a verdadero<br>2. El sistema guarda la lista de deseados actualizada del usuario en persistencia<br>3. El sistema confirma que el usuario recibirá un aviso si el juego baja de precio |
| **Postcondiciones** | El juego queda en la lista de deseados con el aviso activado; el sistema notificará al usuario si el precio del juego baja |
| **Flujos alternativos** | 1a. El Usuario cancela el aviso<br>1. El atributo aviso permanece en false y continúa la ejecución de Marcar como deseado. |

### Realizar valoración

| Campo | Contenido |
|---|---|
| **Nombre** | Realizar valoración |
| **Descripción** | El usuario valora un juego que ha comprado, instalado y jugado |
| **Actores primarios** | Usuario |
| **Actores secundarios** | |
| **Evento de activación** | El caso de uso comienza cuando el Usuario selecciona la opción de realizar valoración |
| **Precondiciones** | El juego ha sido comprado previamente por el Usuario y está actualmente disponible en su biblioteca |
| **Flujo principal** | 1. El Usuario introduce la valoración del juego (positiva o negativa)<br>2. El sistema añade la fecha actual a la valoración<br>&nbsp;&nbsp;&nbsp;&nbsp;extension point: comentario<br>3. El sistema guarda la valoración |
| **Postcondiciones** | La valoración queda añadida a la lista de valoraciones del usuario y a la lista de valoraciones realizadas para ese juego |
| **Flujos alternativos** | 1a. El juego no ha sido instalado<br>1. El sistema detiene la ejecución del caso de uso mostrando un error.<br><br>1b. El juego no ha sido jugado<br>1. El sistema detiene la ejecución del caso de uso mostrando un error. |

### Escribir comentario

| Campo | Contenido |
|---|---|
| **Nombre** | Escribir comentario |
| **Descripción** | El Usuario añade opcionalmente un texto a modo de comentario a la valoración que está realizando |
| **Actores primarios** | Usuario |
| **Actores secundarios** | |
| **Evento de activación** | El caso de uso se ejecuta durante Realizar valoración, en el punto de extensión comentario, cuando el Usuario decide introducir un texto como comentario (condición: comentario) |
| **Precondiciones** | Se está ejecutando Realizar valoración y el Usuario ha introducido su valoración (positiva o negativa) |
| **Flujo principal** | 1. El sistema solicita el texto del comentario, que es opcional<br>2. El Usuario introduce el comentario<br>3. El sistema guarda el texto en el atributo comentario de la valoración<br>4. La valoración se guarda junto con el comentario |
| **Postcondiciones** | La valoración del usuario queda guardada incluyendo el comentario introducido |
| **Flujos alternativos** | 2a. El Usuario no introduce texto o cancela<br>1. La valoración se guarda sin comentario (comentario vacío). |

### Buscar juego avanzada

| Campo | Contenido |
|---|---|
| **Nombre** | Buscar juego avanzada |
| **Descripción** | El Administrador busca juegos en la biblioteca global aplicando criterios de búsqueda múltiples |
| **Actores primarios** | Administrador |
| **Actores secundarios** | |
| **Evento de activación** | El caso de uso comienza cuando el Administrador selecciona la opción de buscar juego avanzada |
| **Precondiciones** | El Administrador ha iniciado sesión en la plataforma |
| **Flujo principal** | 1. El sistema presenta los criterios de búsqueda avanzada disponibles<br>2. El Administrador introduce la cadena con los criterios de búsqueda (título, género, plataforma, rango de precios, descuento, etc.)<br>3. El sistema busca en la biblioteca global los juegos que cumplen los criterios (buscarJuegoAvanzada(cadena: String): Juego[*])<br>4. El sistema muestra la lista de juegos encontrados |
| **Postcondiciones** | Se muestran los juegos de la biblioteca global que satisfacen los criterios de búsqueda |
| **Flujos alternativos** | 4a. No existe ningún juego que cumpla los criterios<br>1. El sistema muestra una lista vacía o un mensaje indicando que no hay resultados. |

### Crear juego

| Campo | Contenido |
|---|---|
| **Nombre** | Crear juego |
| **Descripción** | El Administrador da de alta un nuevo juego en la biblioteca global |
| **Actores primarios** | Administrador |
| **Actores secundarios** | |
| **Evento de activación** | El caso de uso comienza cuando el Administrador selecciona la opción de crear un nuevo juego |
| **Precondiciones** | El Administrador ha iniciado sesión en la plataforma |
| **Flujo principal** | 1. El sistema solicita los datos del nuevo juego: nombre, descripción, precioBaseVenta, precioBaseAlquiler, géneros (TipoGenero), plataformas (TipoPlataforma) y material multimedia (capturas y vídeos)<br>2. El Administrador introduce los datos del juego<br>3. El sistema valida los datos introducidos<br>4. El sistema crea el juego en la biblioteca global con descuento 0 (crearJuego(j: Juego): Juego), asignándole un identificador<br>5. El sistema informa de que el juego se ha creado correctamente |
| **Postcondiciones** | El nuevo juego queda almacenado en la biblioteca global y disponible para búsquedas, consulta de detalle, compra y alquiler |
| **Flujos alternativos** | 3a. Los datos son incompletos o inválidos (precios negativos, género o plataforma inexistente, etc.)<br>1. El sistema muestra un error y vuelve al paso 2. |

### Modificar juego

| Campo | Contenido |
|---|---|
| **Nombre** | Modificar juego |
| **Descripción** | El Administrador modifica los datos de un juego existente de la biblioteca global |
| **Actores primarios** | Administrador |
| **Actores secundarios** | |
| **Evento de activación** | El caso de uso comienza cuando el Administrador selecciona la opción de modificar un juego existente |
| **Precondiciones** | El Administrador ha iniciado sesión y el juego existe en la biblioteca global |
| **Flujo principal** | 1. El sistema localiza el juego y muestra sus datos actuales<br>2. El Administrador modifica los campos que desea (nombre, descripción, precios, géneros, plataformas, capturas, vídeos, etc.)<br>3. El sistema valida los nuevos datos<br>4. El sistema actualiza el juego en persistencia (modificarJuego(j: Juego): boolean)<br>5. El sistema informa de que la modificación se ha realizado correctamente |
| **Postcondiciones** | Los datos del juego quedan actualizados en la biblioteca global |
| **Flujos alternativos** | 1a. El juego no existe<br>1. El sistema muestra un error y termina.<br>3a. Los nuevos datos no son válidos<br>1. El sistema muestra un error y vuelve al paso 2. |

### Borrar juego

| Campo | Contenido |
|---|---|
| **Nombre** | Borrar juego |
| **Descripción** | El Administrador elimina un juego de la biblioteca global |
| **Actores primarios** | Administrador |
| **Actores secundarios** | |
| **Evento de activación** | El caso de uso comienza cuando el Administrador selecciona la opción de borrar un juego existente |
| **Precondiciones** | El Administrador ha iniciado sesión y el juego existe en la biblioteca global |
| **Flujo principal** | 1. El sistema localiza el juego, muestra sus datos y solicita confirmación para eliminarlo<br>2. El Administrador confirma la eliminación (doble confirmación, RNF 05)<br>3. El sistema elimina el juego de la biblioteca global en persistencia (eliminarJuego(id: String): boolean)<br>4. El sistema informa de que el juego se ha eliminado correctamente |
| **Postcondiciones** | El juego deja de estar disponible en la biblioteca global y no aparece en las búsquedas ni puede comprarse o alquilarse |
| **Flujos alternativos** | 1a. El juego no existe<br>1. El sistema muestra un error y termina.<br>2a. El Administrador cancela la confirmación<br>1. El caso de uso termina sin borrar el juego. |

### Ver estadísticas

| Campo | Contenido |
|---|---|
| **Nombre** | Ver estadísticas |
| **Descripción** | El Administrador consulta las estadísticas del sistema, bien globales o de un juego concreto. Es el caso general de Ver estadísticas globales y Ver estadísticas de juego |
| **Actores primarios** | Administrador |
| **Actores secundarios** | |
| **Evento de activación** | El caso de uso comienza cuando el Administrador selecciona la opción de ver estadísticas |
| **Precondiciones** | El Administrador ha iniciado sesión en la plataforma |
| **Flujo principal** | 1. El sistema solicita el tipo de estadística que se desea consultar: global o de un juego concreto<br>2. El Administrador elige una de las dos opciones (ver Ver estadísticas globales y Ver estadísticas de juego, especializaciones de este caso de uso)<br>3. El sistema obtiene y muestra las estadísticas correspondientes: número de ventas, número de alquileres, dinero recaudado y horas jugadas |
| **Postcondiciones** | Se muestran las estadísticas solicitadas sin modificar el sistema |
| **Flujos alternativos** | — |

### Ver estadísticas globales

| Campo | Contenido |
|---|---|
| **Nombre** | Ver estadísticas globales |
| **Descripción** | El Administrador consulta las estadísticas totales del sistema. Es una especialización (generalización) de Ver estadísticas |
| **Actores primarios** | Administrador |
| **Actores secundarios** | |
| **Evento de activación** | El caso de uso comienza cuando el Administrador selecciona la opción de ver estadísticas globales |
| **Precondiciones** | El Administrador ha iniciado sesión en la plataforma |
| **Flujo principal** | 1. El sistema obtiene las estadísticas totales del sistema (verEstadisticasGlobales(): Estadistica): número de ventas, número de alquileres, dinero recaudado y horas jugadas<br>2. El sistema muestra los resultados al Administrador |
| **Postcondiciones** | Se muestran las estadísticas globales del sistema sin modificar el sistema |
| **Flujos alternativos** | — |

### Ver estadísticas de juego

| Campo | Contenido |
|---|---|
| **Nombre** | Ver estadísticas de juego |
| **Descripción** | El Administrador consulta las estadísticas de un juego concreto. Es una especialización (generalización) de Ver estadísticas |
| **Actores primarios** | Administrador |
| **Actores secundarios** | |
| **Evento de activación** | El caso de uso comienza cuando el Administrador selecciona la opción de ver las estadísticas de un juego |
| **Precondiciones** | El Administrador ha iniciado sesión y el juego existe en la biblioteca global |
| **Flujo principal** | 1. El sistema solicita el juego del que se desean consultar las estadísticas<br>2. El Administrador selecciona el juego<br>3. El sistema obtiene las estadísticas del juego (verEstadisticasDeJuego(id: String): Estadistica): número de ventas, número de alquileres, dinero recaudado y horas jugadas<br>4. El sistema muestra los resultados al Administrador |
| **Postcondiciones** | Se muestran las estadísticas del juego seleccionado sin modificar el sistema |
| **Flujos alternativos** | 2a. El juego seleccionado no existe<br>1. El sistema muestra un error y termina. |

### Configurar descuentos

| Campo | Contenido |
|---|---|
| **Nombre** | Configurar descuentos |
| **Descripción** | El Administrador aplica un descuento a un conjunto de juegos de la biblioteca global |
| **Actores primarios** | Administrador |
| **Actores secundarios** | |
| **Evento de activación** | El caso de uso comienza cuando el Administrador selecciona la opción de configurar descuentos |
| **Precondiciones** | El Administrador ha iniciado sesión; la lista de juegos no está vacía y el descuento a aplicar es válido |
| **Flujo principal** | 1. El sistema muestra la biblioteca global y solicita los juegos a los que aplicar el descuento y el valor del descuento<br>2. El Administrador selecciona la lista de juegos y el descuento<br>3. El sistema valida el descuento y, para cada juego x de la lista, asigna x.descuento = descuento<br>4. Para cada juego x de la lista, el sistema actualiza el juego en persistencia (modificarJuego(j = x))<br>5. El sistema informa de que los descuentos se han configurado correctamente |
| **Postcondiciones** | Los juegos seleccionados tienen actualizado su descuento actual, que se aplicará en las operaciones de compra y alquiler |
| **Flujos alternativos** | 3a. El descuento no es válido (fuera del rango permitido) o la lista de juegos está vacía<br>1. El sistema muestra un error y no modifica ningún juego.<br>4a. Se produce un error al actualizar algún juego<br>1. El sistema informa del error y detiene la configuración. |
