# Marketing Research Club

Sitio web del **Marketing Research Club**, semillero de investigación del Área de
Mercadeo de la Facultad de Administración de la Universidad de los Andes.

Publica el calendario del programa (sesiones organizadas en 4 fases), la información del
semillero y los formularios de inscripción.

## Identidad de marca

El diseño sigue el manual de identidad del club.

| Rol | Color | Uso |
| --- | --- | --- |
| Azul principal | `#254291` | Color dominante: fondos, bloques principales, logo |
| Azul profundo | `#192e64` | Secciones oscuras, footer |
| Azul claro | `#3b5fc4` | Degradados y cara clara del isotipo |
| Amarillo | `#fdb600` | Acento: CTA, destacados, subrayados |
| Naranja | `#ff5d00` | Acento secundario |
| Neutros | `#2e2e2e` `#6b6b6b` `#ffffff` `#f4f6fb` | Texto, fondos, descanso visual |

Regla del manual respetada en todo el sitio: **el azul predomina**; amarillo y
naranja aparecen solo como énfasis, nunca en la misma proporción que el azul.

Tipografía: **DM Sans** (Black/ExtraBold para títulos, SemiBold/Medium para
subtítulos, Regular/Light para párrafos).

Los logos viven en `public/brand/` y son SVG vectoriales:

- `isotipo-principal.svg` — isotipo azul, contextos institucionales
- `isotipo-secundario.svg` — isotipo tricolor, mayor visibilidad
- `isotipo-blanco.svg` — monocromo para fondos saturados
- `logo-*.svg` — bloque completo con la firma tipográfica
- `favicon.svg`

Los colores de marca viven en `src/config/marca.json`; Tailwind (`bg-mrc-blue`…),
las variables CSS (`--mrc-blue`…) y el isotipo los leen de ahí.

En la interfaz el isotipo se renderiza con el componente
`src/components/brand/Isotipo.tsx`, de modo que la firma tipográfica use la
DM Sans cargada por la página.

## Desarrollo

```bash
npm install
npm run dev      # servidor local en http://localhost:5173
npm run build    # compila a dist/
npm run preview  # sirve el build compilado
```

## Publicación

Cada `push` a `main` dispara `.github/workflows/deploy.yml`, que compila el
proyecto y lo publica en GitHub Pages. Para activarlo la primera vez:
**Settings → Pages → Source: GitHub Actions**.

La carpeta de publicación se define en `src/config/sitio.ts` (`base: '/'`, el
dominio propio). Si el sitio pasara a un subdirectorio
(`https://usuario.github.io/repositorio/`), basta con cambiar `base` a
`'/repositorio/'`.

Al compilar, `plugins/sitio.ts` genera además una página HTML por ruta
(`/profesores/`, `/profesores/<slug>/`) con su propio título y descripción,
`404.html`, `sitemap.xml` y `robots.txt`. Así un enlace a un perfil abre
directo y se ve bien al compartirlo.

## Qué se edita y dónde

Nada general se edita en los componentes. Cada cosa tiene un solo lugar, y
casi todo se puede editar desde el **panel `/admin`** sin tocar archivos
(ver [docs/panel-admin.md](docs/panel-admin.md)):

| Quiero cambiar… | Archivo |
| --- | --- |
| Colores, tipografía, colores del isotipo | `src/config/marca.json` |
| Nombre, descripción, menú, pie de página, correo, enlaces institucionales, analítica, secciones encendidas o apagadas | `src/config/sitio.ts` |
| Sesiones, horario, ranking | `src/data/sessions.json` |
| Profesores (datos, foto, temas, enlaces, perfiles científicos) | `src/data/profesores.json` |
| Apariciones "Al mercado" | `src/data/al-mercado.json` |
| Aliados (logos del inicio) | `src/data/aliados.json` |
| Comités editoriales | `src/data/comites-editoriales.json` |
| Textos de la interfaz (español / inglés) | `src/textos/es.json` / `src/textos/en.json` |
| Inglés de los datos (cargos, frases, sesiones…) | `src/textos/en-datos.json` |
| Tipos de aparición y sus etiquetas | `src/data/categorias-al-mercado.json` |
| Publicaciones (Ciencia): ocultar, destacar, sumar conferencias | `src/data/ciencia-manual.json` |

Si un archivo de datos tiene un error (un profesor que no existe, una fecha
mal escrita, una categoría inventada), la compilación se detiene con un
mensaje que dice dónde está y qué falla, y el sitio publicado no se rompe.

### Sumar una aparición "Al mercado"

Desde el panel (`/admin` → Al mercado: apariciones → agregar), o en
`src/data/al-mercado.json`, un elemento más en `apariciones`:

- `profesor`: el `slug` del profesor (`camilo-rojas-contreras`).
- `fecha`: `AAAA-MM-DD`, `AAAA-MM` o `AAAA`. `fechaTexto` reemplaza la fecha
  visible cuando hace falta ("Sitio vigente"); necesita su inglés.
- `categoria`: el `id` de una categoría de `categorias-al-mercado.json`.
- `medio`: nombre corto y siempre igual ("Portafolio", "Revista P&M"); agrupa el cintillo.
  `seccion` lleva el detalle ("El Monedero").
- `temas`: lista de ids del catálogo de `profesores.json`.
- `publicar`: `true` o `false`. Las que están en `false` se guardan pero no se muestran.

Para cargar muchas a la vez: panel → Importar JSON (modo "agregar").

### Sumar un profesor

Copiar un bloque en `src/data/profesores.json` y cambiar el `slug` (será su
dirección), nombre, cargo, foto, frase y temas. Su página se crea sola.

### Ciencia: publicaciones de los profesores

`src/data/ciencia.json` lo genera `scripts/actualizar-ciencia.mjs` desde
OpenAlex y **no se edita a mano**. Cada profesor se identifica por sus ids de
autor en OpenAlex (`ciencia.openalex` en `profesores.json`).

- Actualización automática: si el repositorio tiene el secreto
  `OPENALEX_API_KEY`, cada publicación del sitio trae las publicaciones nuevas.
  Sin el secreto, se publica lo que ya está guardado.
- Actualización manual: `OPENALEX_API_KEY=… npm run ciencia`, o con
  exportaciones CSV de OpenAlex: `node scripts/actualizar-ciencia.mjs --csv carpeta/`
  (un archivo `<slug>.csv` por profesor).
- Correcciones: en `ciencia-manual.json` se ocultan obras mal atribuidas
  (`ocultar`, con el id W… de OpenAlex), se eligen las tres destacadas y se
  suman conferencias que OpenAlex no tiene (`extras`).

Un profesor sin publicaciones ni perfiles científicos no muestra la pestaña Ciencia.

### Secciones

En `src/config/sitio.ts`, `secciones` admite `'activo'`, `'pronto'` (aparece
como "Próximamente") u `'oculto'`.

## Estructura

```
index.html                    esqueleto; el <head> lo arma plugins/sitio.ts
plugins/sitio.ts              <head>, validación de los datos, páginas por ruta, sitemap, panel /admin
src/
  App.tsx                     tabla de rutas
  config/marca.json           identidad visual (fuente única)
  config/sitio.ts             identidad textual, menú, pie, enlaces, secciones
  pages/                      Inicio, Profesores, PerfilProfesor, NoEncontrada
  components/Layout.tsx       header + contenido + footer + cookies
  components/SiteHeader.tsx   header fijo + menú móvil
  components/SiteFooter.tsx   pie de página
  components/HeroInterno.tsx  cabecera de páginas internas
  components/Enlace.tsx       enlace interno sin recarga
  components/al-mercado/      piezas de la sección de profesores
  components/brand/           isotipo, logo y logo de la Facultad
  data/                       contenidos editables
  lib/rutas.ts                navegación y metadatos por página
  lib/movimiento.ts           animaciones (respetan "reducir movimiento")
  lib/idioma.ts               español / inglés
  lib/analytics.ts            Google Analytics, solo con consentimiento
  lib/seguimiento.ts          secciones vistas, tiempo y clics (docs/seguimiento.md)
  textos/                     textos de la interfaz y traducciones
  admin/                      panel: arranque, segunda verificación, importar JSON, traducciones
admin/index.html, editor/index.html   panel de edición (Decap CMS)
admin/herramientas.html       página de las herramientas del panel
scripts/admin-config.mjs      configuración del panel, generada desde los datos
scripts/traducciones*.mjs     revisión del inglés (terminal, compilación y panel)
public/brand/                 logos SVG
```

## Formularios

- La inscripción al club abre un Microsoft Form (`enlaces.formularioClub` en `src/config/sitio.ts`).
- La inscripción a sesiones sueltas compone un correo al buzón del semillero mientras
  no exista su formulario propio (`enlaces.formularioSesion`).

Ambos endpoints son públicos por diseño; no hay claves ni secretos en el
repositorio.
