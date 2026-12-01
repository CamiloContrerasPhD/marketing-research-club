# Panel de edición del sitio

## Para qué es

El sitio se publica desde los archivos de datos del repositorio (agenda,
profesores, apariciones en medios, publicaciones, comités, aliados, textos en
español e inglés). Antes, cambiar cualquiera de ellos exigía editar el archivo
y hacer *push*. El panel permite hacerlo desde el navegador, con formularios,
y deja que otras personas propongan cambios sin poder publicarlos solas.

El panel no tiene base de datos ni servidor propio. Cada cambio es un
*commit* en el repositorio de GitHub, así que queda en el historial y se puede
deshacer como cualquier otro. Al aprobarse, GitHub Actions recompila y publica
el sitio igual que con un *push*.

## Cómo está armado

| Pieza | Qué hace | Dónde |
| --- | --- | --- |
| Panel `/admin` | Formularios para todas las secciones. | `admin/index.html`, `src/admin/panel.ts` |
| Panel `/editor` | Los mismos formularios, sin profesores, categorías ni textos de la interfaz. | `editor/index.html`, `src/admin/panel.ts` |
| Segunda verificación | Antes de guardar o publicar, resume qué cambia y pide escribir una palabra. | `src/admin/confirmar.ts` |
| Decap CMS | El programa del panel (código abierto, versión fijada en `package.json`). Se publica junto con el sitio, sin depender de un CDN. | `node_modules/decap-cms` → `dist/admin/decap/` |
| Configuración | Qué secciones y campos tiene el panel. Se **genera** desde los datos: un texto nuevo en `es.json` o un profesor nuevo aparecen solos. No se edita a mano. | `scripts/admin-config.mjs` → `dist/admin/config.json` |
| Herramientas | Importar JSON y revisar traducciones. | `admin/herramientas.html`, `src/admin/` |
| Inicio de sesión | Un *Worker* de Cloudflare (servicio gratuito) que hace el intercambio con GitHub, porque GitHub Pages no tiene servidor. | Cuenta de Cloudflare del semillero |

## Segunda verificación

Ningún cambio se guarda con un solo clic. Al pulsar Guardar, Publicar o
"Crear propuesta" (en el panel y en las herramientas), se abre una ventana que
compara el archivo con la versión publicada del sitio y muestra:

- lo que **se elimina** (elementos de una lista que ya no están),
- lo **nuevo**,
- lo que **cambia**, con el nombre de los campos.

Para seguir hay que escribir una palabra: **GUARDAR** (o **PUBLICAR**, al
aprobar una propuesta) si solo hay cambios y adiciones, y **ELIMINAR** si algo
desaparece; en ese caso la ventana se pinta de naranja. Cancelar, la tecla
Escape o un clic fuera de la ventana anulan la acción y no se guarda nada; el
formulario queda como estaba, con los cambios sin guardar.

Cada elemento de "Se eliminan" trae una casilla marcada. Al desmarcarla, ese
elemento se conserva: vuelve a su posición en la lista con todo su contenido y
se guarda el resto de los cambios. Por ejemplo, si se borraron 20 elementos y
solo había que borrar 10, se desmarcan los otros 10 y se escribe ELIMINAR. Si
se desmarcan todos, la palabra vuelve a ser GUARDAR. En el panel, después de
guardar con elementos conservados, la página se recarga para mostrar el
archivo tal como quedó. En Importar JSON funciona igual: lo desmarcado queda
en el archivo aunque el JSON subido no lo traiga.

Al aprobar (publicar) una propuesta ya guardada no hay casillas: se publica o
se cancela. Para conservar algo, se cancela y se edita la propuesta.

Cómo reconoce un elemento para saber si sigue en la lista: por su `slug`, `id`
o enlace; si no tiene, por su título o nombre (con la fecha y el profesor
cuando existen). Si se corrige el título de un elemento sin moverlo de lugar y
conserva la mayoría de sus otros campos, cuenta como un cambio y no como una
eliminación. Si la comparación falla (por
ejemplo, sin conexión con GitHub), la ventana lo avisa y la palabra se pide
igual.

Lo que la segunda verificación no cubre: borrar una imagen desde la biblioteca
de medios de Decap, que usa la confirmación propia del navegador.

## Roles

- **Administrador** (`/admin`). Edita todo y publica.
- **Editor** (`/editor`). Edita agenda, apariciones, publicaciones manuales,
  comités, aliados y traducciones de datos. Sus cambios quedan como
  **propuesta** (*pull request*) y los publica un administrador.

El límite lo pone GitHub, no el panel: la rama principal (`main`) está
protegida y solo un administrador puede aprobar una propuesta. Un editor que
pulse "Publicar" recibe un error; lo que le corresponde es dejar el cambio en
"Listo para revisión".

### Flujo de un cambio

1. Se edita en el panel y se pulsa **Guardar**: queda un borrador (una rama
   y un *pull request* en GitHub).
2. En **Flujo de trabajo** (*Workflow*) el borrador pasa de "Borrador" a
   "En revisión" y a "Listo".
3. El administrador lo abre y pulsa **Publicar**. GitHub fusiona la propuesta
   y el sitio se publica en unos minutos.

Antes de fusionar, GitHub corre la revisión del sitio (datos válidos e inglés
al día; ver "Revisión automática de propuestas"). Si falla, la propuesta
muestra la cruz roja con el motivo.

## Configuración (una sola vez)

### 1. Servicio de inicio de sesión

Estado: configurado el 1 de diciembre de 2026. Falta solo la clave secreta
(paso 3, último punto).

El panel entra a GitHub a través de un servicio pequeño en Cloudflare
(gratuito), el autenticador [sveltia-cms-auth](https://github.com/sveltia/sveltia-cms-auth).
Ese servicio pide permiso a GitHub en nombre de quien edita y le devuelve al
panel un acceso válido solo para este repositorio. Funciona con Decap porque
usa el mismo intercambio de mensajes.

1. **Worker en Cloudflare** (cuenta de Camilo): `sveltia-cms-auth`, en
   `https://sveltia-cms-auth.knroconu.workers.dev`. Se creó con "Start with
   Hello World" y se reemplazó el código por `src/index.js` del repositorio
   del autenticador (el botón "Deploy to Cloudflare" exige que Cloudflare
   tenga conectada la cuenta de GitHub). Para actualizarlo: Workers & Pages →
   sveltia-cms-auth → Edit code, pegar la versión nueva de `src/index.js` y
   Deploy.
2. **GitHub App** `Panel MRC Uniandes` (Settings → Developer settings →
   GitHub Apps), con:
   - *Callback URL*: `https://sveltia-cms-auth.knroconu.workers.dev/callback`,
     sin coincidencia comodín.
   - *Expire user authorization tokens*: activado. El acceso de quien edita
     vence a las 8 horas y Decap no lo renueva solo: si el panel queda abierto
     más tiempo, hay que volver a iniciar sesión.
   - Permisos: *Contents* lectura y escritura, *Pull requests* lectura y
     escritura, *Metadata* lectura. Sin webhook.
   - Instalada solo en `CamiloContrerasPhD/marketing-research-club`.
   - *Client ID*: `Iv23liDMZeDGsNfYchyJ` (no es secreto).
3. **Variables del Worker** (Workers & Pages → sveltia-cms-auth → Settings →
   Variables and secrets):
   - `GITHUB_CLIENT_ID`: el *Client ID*.
   - `ALLOWED_DOMAINS`: `marketingresearchclub.uniandes.edu.co`. Solo el sitio
     publicado puede recibir accesos.
   - `GITHUB_CLIENT_SECRET`: se genera en la GitHub App (General → *Client
     secrets* → **Generate a new client secret**), se copia en ese momento
     (GitHub no lo vuelve a mostrar) y se agrega como variable con la casilla
     **Secret** marcada.
4. En `src/config/sitio.ts`, `admin.autenticacion` tiene la dirección del
   Worker. Mientras esté vacía, `/admin` muestra un aviso y no deja entrar.

### 2. Protección de la rama principal

Estado: ruleset "Proteger main (panel)" activo desde el 1 de diciembre de 2026,
con todo lo de abajo salvo la revisión automática obligatoria, que se agrega
cuando exista la primera propuesta. También bloquea borrar la rama y los
*force push*.

En GitHub → el repositorio → Settings → Rules → Rulesets → **New branch ruleset**:

- *Target branches*: `main`.
- Activar **Require a pull request before merging**, con 1 aprobación.
- Activar **Require status checks to pass** y elegir `revisar` (aparece
  después de la primera propuesta; ver el punto 3).
- *Bypass list*: **Repository admin**, con *Always allow*. Así el
  administrador publica desde el panel y hace *push* directo cuando lo
  necesita. Quien entra como editor no puede aprobar su propia propuesta, así
  que sus cambios esperan a un administrador.

### 3. Revisión automática de propuestas

Estado: el archivo ya está en el repositorio local; se activa con el *push*.

Crear el archivo `.github/workflows/revisar-cambios.yml` con este contenido.
Corre la misma revisión que la publicación en cada propuesta:

```yaml
name: Revisar cambios
on:
  pull_request:
    branches: [main]
permissions:
  contents: read
jobs:
  revisar:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm install
      - run: node scripts/validar-sesiones.mjs
      - run: npm run build
```

### 4. Editores

En GitHub → Settings → Collaborators → **Add people**, con el rol **Write**.
Cada editor necesita una cuenta de GitHub y entra por
`https://marketingresearchclub.uniandes.edu.co/editor/`.

## Herramientas

Botón amarillo **Importar JSON · Traducciones** del panel, o
`/admin/herramientas.html`. Usan la misma sesión del panel: hay que iniciar
sesión primero. Todo lo que guardan queda como propuesta.

### Importar JSON

Para cargar muchos elementos a la vez. Se elige el destino, se sube el archivo
(o se pega el JSON) y el modo:

- **Agregar sin pisar**: suma los elementos nuevos. Los que ya existen no se
  tocan. En la agenda y en las publicaciones manuales también suma las
  sesiones o publicaciones nuevas dentro de una fase o un profesor que ya
  existe.
- **Reemplazar**: la lista queda como el archivo subido. Antes de guardar se
  muestran los nuevos, los que cambian (y en qué campos) y los que se
  eliminan.

Al guardar, la importación pasa por la segunda verificación (ver «Segunda verificación», más arriba).

Cómo reconoce un elemento existente (su clave):

| Destino | Clave |
| --- | --- |
| Al mercado: apariciones | profesor + fecha + título |
| Ciencia: publicaciones manuales | slug del profesor (y título de cada publicación) |
| Agenda | nombre de la fase (y número de semana de cada sesión) |
| Comités editoriales | revista (+ número especial) |
| Aliados | nombre |
| Profesores | slug |
| Catálogo de temas, categorías | id |
| Traducciones de datos: frases | texto en español |

El archivo puede ser la lista sola (`[ {…}, {…} ]`) o el archivo completo
(`{ "apariciones": [ … ] }`). Antes de guardar se revisan los campos
obligatorios, los profesores, categorías y temas que no existen, las fechas y
los enlaces; con problemas no deja guardar.

### Traducciones

El sitio no se publica si un texto en español no tiene su inglés al día
(`scripts/traducciones-nucleo.mjs`). Esta pantalla lista esos textos en la
versión publicada o en una propuesta abierta: se corrige el inglés y se marca
como revisado. Al guardar, el inglés va a `en.json` o `en-datos.json` y la
marca de revisado a `huellas.json`: en la misma propuesta si se eligió una, o
en una propuesta nueva si se revisó la versión publicada.

Es el paso que sigue a cambiar un texto en español: por ejemplo, un editor
cambia el título de una sesión; la propuesta falla la revisión con "falta el
inglés"; en Traducciones se elige esa propuesta, se escribe el inglés y se
guarda.

## Sumar una sección al panel

En `scripts/admin-config.mjs`, una entrada más en `colecciones()` con el
archivo y sus campos. Si es solo para administradores, su nombre en
`SOLO_ADMIN`. Para que también se pueda importar, un destino más en
`DESTINOS` de `src/admin/importar.ts`.

## Probar en el computador

```
npx decap-server        # en una terminal: deja al panel editar los archivos del disco
npm run dev             # en otra
```

Luego `http://localhost:5173/admin/` → **Iniciar sesión**. En local no hay
borradores ni propuestas: se guarda directo en los archivos, y las
herramientas también.
