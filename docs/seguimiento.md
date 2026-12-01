# Seguimiento detallado del sitio

## Para qué sirve

El sitio ya contaba visitas por página con Google Analytics 4 (GA4). Eso dice
cuánta gente entra, pero no qué parte de cada página mira ni qué toca. El
seguimiento detallado agrega esa información: qué secciones se ven, cuánto
tiempo se quedan en cada una, qué enlaces, botones, pestañas y filtros se usan,
hasta dónde se baja en la página y cuántos clics llegan al formulario de
inscripción.

Todo pasa por la misma analítica y respeta el mismo consentimiento: si el
visitante no acepta las cookies de analítica, no se envía nada. No se registra
lo que la persona escribe en formularios; solo el nombre del elemento que tocó.

## Cómo funciona

El código está en `src/lib/seguimiento.ts` y arranca en `src/main.tsx`. No hay
que marcar cada botón: un solo escucha de clics cubre todo el sitio, y un
observador mide qué secciones están en pantalla.

- **Sección a la vista.** Una sección cuenta como vista cuando lo que se ve de
  ella ocupa al menos el 40 % de la pantalla, o cuando se ve al menos el 60 % de
  ella (para las secciones cortas). Si suma un segundo así, aunque sea en varios
  ratos, se envía `ver_seccion`. El tiempo se acumula mientras la pestaña del
  navegador está activa y se envía al cambiar de página o al salir.
- **Nombre de la sección.** Sale del atributo `data-seccion` del elemento
  (`<section data-seccion="agenda">`). Es igual en español y en inglés, así que
  los datos de las dos versiones se suman. Lo que no está dentro de una sección
  marcada se reporta como `encabezado`, `pie`, `ventana` (diálogos) o `pagina`.
- **Nombre del elemento tocado.** En este orden: el atributo `data-seguimiento`,
  la etiqueta accesible (`aria-label` o `title`), el primer título que tenga
  dentro, su texto o el texto alternativo de su imagen. Los elementos con
  `data-seguimiento` tienen el mismo nombre en los dos idiomas; los demás
  aparecen con el texto del idioma en que se vieron.

### Secciones marcadas

| Página | `data-seccion` |
|---|---|
| Inicio | `portada`, `cifras`, `como-funciona`, `dominios`, `metodos`, `agenda`, `fases`, `nosotros`, `area-mercadeo`, `tambien-en-la-facultad`, `que-te-llevas`, `aliados`, `unete`, `profesores-teaser` |
| Profesores | `portada`, `barra-explora`, `directorio`, `explora-area`, `comites-editoriales`, `ciencia-destacadas`, `ciencia-publicaciones` |
| Perfil de un profesor | `portada`, `perfil-pestanas`, `perfil-contenido` |

### Elementos con nombre fijo

| Elemento | `data-seguimiento` |
|---|---|
| Tarjetas de la agenda | `sesion: <título de la sesión en español>` |
| Pestañas de Profesores (Directorio, Al mercado, Ciencia) | `pestana-<id>` |
| Pestañas de los perfiles | `pestana-<id>` |
| Grupos de comités editoriales en el celular | `comites-grupo-<id>` |

Para seguir una sección o un elemento nuevo basta con ponerle el atributo; no
hay que tocar `seguimiento.ts`.

## Eventos que se envían

| Evento | Cuándo | Parámetros |
|---|---|---|
| `ver_seccion` | Una sección suma 1 s a la vista (una vez por visita a la página) | `seccion` |
| `tiempo_seccion` | Al cambiar de página, de pestaña del navegador o al salir, por cada sección vista | `seccion`, `segundos`, `rango` (`01-04 s`, `05-14 s`, `15-29 s`, `30-59 s`, `60 s o más`) |
| `clic_elemento` | Cualquier enlace, botón, pestaña o filtro | `elemento`, `seccion`, `tipo` (`interno`, `externo`, `correo`, `boton`, `pestana`, `filtro`), `destino` (ruta o dominio y ruta) |
| `clic_inscripcion` | Clic en un enlace al formulario de inscripción al club | `seccion` |
| `inscripcion_sesion` | Envío del formulario para asistir a una sesión suelta | `sesion` |
| `profundidad_lectura` | Al pasar por el 25, 50, 75 y 100 % de la página | `porcentaje` |

GA4 sigue registrando por su cuenta las vistas de página (`page_view`) y, si la
medición mejorada está activa en la propiedad, sus propios eventos (`scroll` al
90 %, clics de salida). No chocan con estos.

## Configuración en GA4 (una sola vez)

Estado: hecha el 1 de diciembre de 2026 en la propiedad Marketing Research
Club (las 7 dimensiones, la métrica y los 2 eventos clave de abajo). Esta
sección queda para rehacerla en otra propiedad o revisar qué se creó.

GA4 recibe los parámetros desde el primer día, pero no los muestra en los
informes hasta que se registran como definiciones personalizadas. Hace falta el
rol Editor o Administrador en la propiedad. Los datos aparecen en los informes
entre 24 y 48 horas después de crear cada definición; lo que llegó antes de
crearla no se muestra.

### Dimensiones personalizadas

En **Administrar → Visualización de datos → Definiciones personalizadas →
Dimensiones personalizadas → Crear dimensiones personalizadas**, una por fila,
con ámbito **Evento**:

| Nombre de la dimensión | Parámetro de evento |
|---|---|
| Elemento | `elemento` |
| Sección | `seccion` |
| Tipo de clic | `tipo` |
| Destino | `destino` |
| Sesión | `sesion` |
| Porcentaje recorrido | `porcentaje` |
| Rango de tiempo | `rango` |

El nombre no admite guiones; sí espacios y guiones bajos. Una propiedad gratuita
admite 50 dimensiones de ámbito evento; estas ocupan 7.

### Métrica personalizada

En la misma página, pestaña **Métricas personalizadas → Crear métrica
personalizada**:

| Nombre de la métrica | Parámetro de evento | Unidad de medida |
|---|---|---|
| Segundos en sección | `segundos` | Tiempo, segundos |

### Eventos clave

En **Administrar → Visualización de datos → Eventos**, marcar con la estrella
`clic_inscripcion` e `inscripcion_sesion` (si todavía no aparecen, se crean con
**+ Crear evento**: nombre del evento, interruptor **Marcar como evento clave**,
**No asignar ningún valor predeterminado**, recuento **Una vez por evento** y,
abajo, **Crear con código**; la opción "sin código" crea otra regla distinta).
Así GA4 los cuenta como resultados del sitio.

## Cómo leer los datos

En **Explorar → Exploración de formato libre**, importar las dimensiones y la
métrica (botón **+** junto a Dimensiones o Métricas, pestaña Personalizada).

- **Qué secciones se miran más.** Filas: Sección. Valores: Número de eventos.
  Filtro: Nombre del evento es `ver_seccion`. Se compara mejor dividiendo entre
  las vistas de la página (agregar Ruta de la página como fila).
- **Cuánto tiempo se quedan.** Filas: Sección. Valores: Segundos en sección y
  Número de eventos. Filtro: Nombre del evento es `tiempo_seccion`. Segundos
  entre eventos da el tiempo promedio por visita. Como unas pocas visitas largas
  suben mucho el promedio, se lee junto con la distribución: Filas Sección,
  Columnas Rango de tiempo, Valores Número de eventos. Así se ve, por ejemplo,
  si la agenda se mira de pasada (la mayoría en 01-04 s) o con calma.
- **Qué se toca.** Filas: Elemento y Sección. Valores: Número de eventos.
  Filtro: Nombre del evento es `clic_elemento`. Con Tipo de clic se separan
  pestañas, filtros y enlaces externos.
- **Hasta dónde bajan.** Filas: Ruta de la página y Porcentaje recorrido.
  Filtro: Nombre del evento es `profundidad_lectura`.
- **De dónde sale la inscripción.** Filas: Sección. Filtro: Nombre del evento
  es `clic_inscripcion`.

## Comprobar que funciona

1. Abrir el sitio con `?seguimiento=debug` al final de la dirección (por
   ejemplo `https://marketingresearchclub.uniandes.edu.co/?seguimiento=debug`)
   y aceptar las cookies de analítica.
2. En la consola del navegador (F12) aparece cada evento con sus parámetros,
   con el prefijo `[seguimiento]`. Sin consentimiento aparecen marcados como
   "sin enviar".
3. Con el consentimiento dado, esos eventos llevan la marca de depuración de GA4
   y se ven en **Administrar → Visualización de datos → DebugView** al momento.
   Las visitas normales no la llevan.

## Referencias

- Ayuda de Analytics, Acerca de las dimensiones y métricas personalizadas (límites y cardinalidad): https://support.google.com/analytics/answer/14240153?hl=es
- Crear dimensiones personalizadas relativas al evento: https://support.google.com/analytics/answer/14239696?hl=es
- Crear métricas personalizadas: https://support.google.com/analytics/answer/14239619?hl=es
- Marcar eventos como eventos clave: https://support.google.com/analytics/answer/13128484?hl=es
- Monitorizar eventos en DebugView: https://support.google.com/analytics/answer/7201382?hl=es
