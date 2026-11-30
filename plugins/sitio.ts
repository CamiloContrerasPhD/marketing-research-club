/**
 * Plugin de compilación del sitio. Hace cuatro cosas para que nada general
 * dependa de ediciones manuales en varios archivos:
 *
 * 1. <head>: arma título, descripción, Open Graph, color del navegador,
 *    favicon y tipografía desde src/config/sitio.ts y src/config/marca.json.
 * 2. CSV: permite `import apariciones from '@/data/al-mercado.csv'`. Lee el
 *    archivo (UTF-8 o el formato que guarda Excel en español), lo valida y
 *    entrega solo las filas publicables. Si hay un error de edición, detiene
 *    la compilación con un mensaje que dice fila y columna.
 * 3. Páginas por ruta: al compilar escribe /profesores/index.html y una página
 *    por profesor, cada una con su título y descripción, para que un enlace
 *    compartido abra directo y se vea bien en LinkedIn o WhatsApp.
 * 4. sitemap.xml, robots.txt y 404.html.
 * 5. Inglés: con SITIO.secciones.ingles activo, escribe también /en, /en/faculty
 *    y un perfil por profesor en inglés, enlaza cada página con su versión en
 *    el otro idioma (hreflang) y detiene la compilación si el inglés quedó
 *    incompleto o desactualizado (scripts/traducciones.mjs).
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { Plugin, ResolvedConfig } from 'vite';
import { SITIO, tituloPagina } from '../src/config/sitio';
import marca from '../src/config/marca.json';
import EN from '../src/textos/en.json';
import DATOS_EN from '../src/textos/en-datos.json';
import { revisar as revisarTraducciones } from '../scripts/traducciones.mjs';

const RAIZ = resolve(__dirname, '..');
const RUTA_PROFESORES = resolve(RAIZ, 'src/data/profesores.json');
const RUTA_CATEGORIAS = resolve(RAIZ, 'src/data/categorias-al-mercado.json');
const INGLES = SITIO.secciones.ingles !== 'oculto';

/** "/profesores/x" → "/en/faculty/x" (mismas equivalencias que src/lib/idioma.ts). */
function rutaEn(ruta: string) {
  const partes = ruta.split('/').map((s) => SITIO.rutasIngles[s] ?? s).join('/');
  return partes === '/' ? '/en' : `/en${partes}`;
}
const urlDe = (ruta: string) => `${SITIO.url}${ruta === '/' ? '/' : `${ruta}/`}`;
const PROFESORES_EN = (DATOS_EN as { profesores: Record<string, { cargo?: string; frase?: string }> }).profesores;

interface Profesor {
  slug: string;
  nombre: string;
  cargo?: string;
  frase?: string;
  foto?: string;
  temas?: string[];
  visible?: boolean;
}

function leerJson<T>(ruta: string): T {
  try {
    return JSON.parse(readFileSync(ruta, 'utf8')) as T;
  } catch (e) {
    throw new Error(
      `\n✖ ${ruta.replace(RAIZ, '.')} no es JSON válido: ${(e as Error).message}\n` +
        '  Suele ser una coma de más al final de una lista o comillas sin cerrar.\n',
    );
  }
}

/* ------------------------------------------------------------------ CSV */

/** Decodifica UTF-8 y, si no lo es, el Windows-1252 que guarda Excel. */
function decodificar(bytes: Buffer) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes).replace(/^\uFEFF/, '');
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

/** CSV con comillas, saltos de línea dentro de celdas y separador , o ; */
function parsearCsv(texto: string): string[][] {
  const primera = texto.split(/\r?\n/, 1)[0];
  const sep = (primera.match(/;/g)?.length ?? 0) > (primera.match(/,/g)?.length ?? 0) ? ';' : ',';
  const filas: string[][] = [];
  let fila: string[] = [];
  let celda = '';
  let comillas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (comillas) {
      if (c === '"' && texto[i + 1] === '"') {
        celda += '"';
        i++;
      } else if (c === '"') comillas = false;
      else celda += c;
    } else if (c === '"') comillas = true;
    else if (c === sep) {
      fila.push(celda);
      celda = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i++;
      fila.push(celda);
      filas.push(fila);
      fila = [];
      celda = '';
    } else celda += c;
  }
  if (celda !== '' || fila.length) {
    fila.push(celda);
    filas.push(fila);
  }
  return filas.filter((f) => f.some((v) => v.trim() !== ''));
}

const COLUMNAS = [
  'profesor',
  'fecha',
  'fecha_texto',
  'categoria',
  'medio',
  'seccion',
  'formato',
  'titulo',
  'tema',
  'temas',
  'url',
  'publicar',
  'verificacion',
] as const;

function cargarAlMercado(ruta: string) {
  const datosProf = leerJson<{ temas: { id: string }[]; profesores: Profesor[] }>(RUTA_PROFESORES);
  const datosCat = leerJson<{ categorias: { id: string }[] }>(RUTA_CATEGORIAS);
  const slugs = new Set(datosProf.profesores.map((p) => p.slug));
  const temas = new Set(datosProf.temas.map((t) => t.id));
  const categorias = new Set(datosCat.categorias.map((c) => c.id));

  const filas = parsearCsv(decodificar(readFileSync(ruta)));
  const encabezado = filas[0].map((h) => h.trim().toLowerCase());
  const faltan = COLUMNAS.filter((c) => !encabezado.includes(c));
  if (faltan.length) {
    throw new Error(`\n✖ al-mercado.csv: faltan las columnas ${faltan.join(', ')}.\n`);
  }

  const errores: string[] = [];
  const apariciones = [];
  for (let n = 1; n < filas.length; n++) {
    const v = Object.fromEntries(
      encabezado.map((h, j) => [h, (filas[n][j] ?? '').trim()]),
    ) as Record<(typeof COLUMNAS)[number], string>;
    const fila = n + 1; // número de fila tal como se ve en Excel
    const publicar = v.publicar.toLowerCase().replace('í', 'i');
    if (!['si', 'no'].includes(publicar)) {
      errores.push(`fila ${fila}: "publicar" dice "${v.publicar}"; usa si o no`);
      continue;
    }
    if (publicar === 'no') continue;

    if (!slugs.has(v.profesor)) {
      errores.push(`fila ${fila}: el profesor "${v.profesor}" no está en profesores.json`);
    }
    if (!categorias.has(v.categoria)) {
      errores.push(
        `fila ${fila}: la categoría "${v.categoria}" no existe; usa ${[...categorias].join(', ')}`,
      );
    }
    if (!/^\d{4}(-\d{2}(-\d{2})?)?$/.test(v.fecha)) {
      errores.push(`fila ${fila}: "fecha" debe ser AAAA, AAAA-MM o AAAA-MM-DD (dice "${v.fecha}")`);
    }
    if (!v.titulo) errores.push(`fila ${fila}: falta "titulo"`);
    if (!v.medio) errores.push(`fila ${fila}: falta "medio"`);
    if (v.url && !/^https?:\/\//.test(v.url)) {
      errores.push(`fila ${fila}: "url" debe empezar por https:// (dice "${v.url}")`);
    }
    const listaTemas = v.temas.split(/[;,|]/).map((t) => t.trim()).filter(Boolean);
    for (const t of listaTemas) {
      if (!temas.has(t)) errores.push(`fila ${fila}: el tema "${t}" no está en el catálogo de profesores.json`);
    }

    apariciones.push({
      id: `${v.profesor}-${fila}`,
      profesor: v.profesor,
      fecha: v.fecha,
      fechaTexto: v.fecha_texto,
      categoria: v.categoria,
      medio: v.medio,
      seccion: v.seccion,
      formato: v.formato,
      titulo: v.titulo,
      tema: v.tema,
      temas: listaTemas,
      url: v.url,
    });
  }

  if (errores.length) {
    throw new Error(
      `\n✖ ${errores.length} problema(s) en src/data/al-mercado.csv:\n` +
        errores.map((e) => `  · ${e}`).join('\n') +
        '\n',
    );
  }
  // Más reciente primero; a igual fecha, el orden del archivo.
  return apariciones.sort((a, b) => b.fecha.localeCompare(a.fecha));
}

/* --------------------------------------------------------------- <head> */

function escapar(t: string) {
  return t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

/**
 * Bloque <head> de una página. Se usa en index.html y en cada ruta generada.
 * `ruta` es siempre la ruta en español; con idioma 'en' se publica en /en/….
 */
function cabecera(base: string, ruta: string, titulo: string, descripcion: string, idioma: 'es' | 'en' = 'es') {
  const url = urlDe(idioma === 'en' ? rutaEn(ruta) : ruta);
  const alternas =
    INGLES && ruta !== '/404'
      ? [
          `<link rel="alternate" hreflang="es" href="${urlDe(ruta)}" />`,
          `<link rel="alternate" hreflang="en" href="${urlDe(rutaEn(ruta))}" />`,
          `<link rel="alternate" hreflang="x-default" href="${urlDe(ruta)}" />`,
          `<meta property="og:locale:alternate" content="${idioma === 'en' ? 'es_CO' : 'en_US'}" />`,
        ]
      : [];
  return [
    `<title>${escapar(titulo)}</title>`,
    `<meta name="description" content="${escapar(descripcion)}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<link rel="icon" type="image/svg+xml" href="${base}brand/favicon.svg" />`,
    `<meta name="theme-color" content="${marca.colorNavegador}" />`,
    `<meta property="og:site_name" content="${escapar(SITIO.nombre)}" />`,
    `<meta property="og:title" content="${escapar(titulo)}" />`,
    `<meta property="og:description" content="${escapar(descripcion)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:locale" content="${idioma === 'en' ? 'en_US' : 'es_CO'}" />`,
    ...alternas,
    `<link rel="preconnect" href="https://fonts.googleapis.com" />`,
    `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />`,
    `<link href="${marca.tipografia.hojaDeEstilos}" rel="stylesheet" />`,
  ].join('\n    ');
}

const MARCA_INICIO = '<!-- sitio:cabecera -->';
const MARCA_FIN = '<!-- /sitio:cabecera -->';

/* ---------------------------------------------------------------- plugin */

export function sitio(): Plugin {
  let config: ResolvedConfig;

  return {
    name: 'mrc-sitio',
    configResolved(c) {
      config = c;
    },

    // Revisa profesores.json al arrancar, para fallar temprano y claro.
    buildStart() {
      const { profesores, temas } = leerJson<{ temas: { id: string }[]; profesores: Profesor[] }>(
        RUTA_PROFESORES,
      );
      const ids = new Set(temas.map((t) => t.id));
      const vistos = new Set<string>();
      const errores: string[] = [];
      profesores.forEach((p, i) => {
        const quien = p.nombre || `profesor ${i + 1}`;
        if (!/^[a-z0-9-]+$/.test(p.slug ?? '')) errores.push(`${quien}: "slug" solo admite minúsculas, números y guiones`);
        if (vistos.has(p.slug)) errores.push(`${quien}: el slug "${p.slug}" está repetido`);
        vistos.add(p.slug);
        if (!p.nombre) errores.push(`profesor ${i + 1}: falta "nombre"`);
        (p.temas ?? []).forEach((t) => {
          if (!ids.has(t)) errores.push(`${quien}: el tema "${t}" no está en el catálogo "temas"`);
        });
      });
      if (errores.length) {
        this.error(`\n✖ Problemas en src/data/profesores.json:\n${errores.map((e) => `  · ${e}`).join('\n')}\n`);
      }
      this.addWatchFile(RUTA_PROFESORES);
      this.addWatchFile(RUTA_CATEGORIAS);

      // Inglés completo y al día con el español. En desarrollo solo avisa.
      if (INGLES) {
        const { problemas, avisos } = revisarTraducciones(RAIZ);
        avisos.forEach((a) => this.warn(a));
        if (problemas.length) {
          const mensaje =
            `\n✖ Traducciones pendientes (${problemas.length}):\n${problemas.map((p) => `  · ${p}`).join('\n')}\n` +
            '  Corrija src/textos/en.json o en-datos.json y marque cada texto revisado con:\n' +
            '  npm run traducciones -- --vigente <clave>\n';
          if (config.command === 'build') this.error(mensaje);
          else this.warn(mensaje);
        }
      }
    },

    load(id) {
      if (!id.endsWith('.csv')) return null;
      this.addWatchFile(RUTA_PROFESORES);
      this.addWatchFile(RUTA_CATEGORIAS);
      try {
        return `export default ${JSON.stringify(cargarAlMercado(id))};`;
      } catch (e) {
        this.error((e as Error).message);
      }
    },

    transformIndexHtml(html) {
      return html.replace(
        /<!-- sitio:cabecera -->[\s\S]*?<!-- \/sitio:cabecera -->/,
        `${MARCA_INICIO}\n    ${cabecera(config.base, '/', tituloPagina(), SITIO.descripcion)}\n    ${MARCA_FIN}`,
      );
    },

    // Al terminar la compilación: una página HTML por ruta, sitemap, robots y 404.
    closeBundle() {
      if (config.command !== 'build') return;
      const salida = resolve(config.root, config.build.outDir);
      const plantilla = readFileSync(resolve(salida, 'index.html'), 'utf8');
      const { profesores } = leerJson<{ profesores: Profesor[] }>(RUTA_PROFESORES);
      const visibles = profesores.filter((p) => p.visible !== false);

      const conCabecera = (ruta: string, titulo: string, descripcion: string) =>
        plantilla.replace(
          /<!-- sitio:cabecera -->[\s\S]*?<!-- \/sitio:cabecera -->/,
          `${MARCA_INICIO}\n    ${cabecera(config.base, ruta, titulo, descripcion)}\n    ${MARCA_FIN}`,
        );

      const escribir = (archivo: string, contenido: string) => {
        const destino = resolve(salida, archivo);
        mkdirSync(dirname(destino), { recursive: true });
        writeFileSync(destino, contenido);
      };

      const rutas = ['/'];
      if (SITIO.secciones.profesores !== 'oculto') {
        const P = SITIO.profesores;
        escribir(
          'profesores/index.html',
          conCabecera('/profesores', tituloPagina(P.titulo), `${P.lema}. ${P.descripcion}`),
        );
        rutas.push('/profesores');
        for (const p of visibles) {
          const desc = [p.cargo, p.frase].filter(Boolean).join('. ');
          escribir(
            `profesores/${p.slug}/index.html`,
            conCabecera(`/profesores/${p.slug}`, tituloPagina(p.nombre), desc || SITIO.descripcion),
          );
          rutas.push(`/profesores/${p.slug}`);
        }
      }

      // Versión en inglés: las mismas páginas bajo /en, con sus textos.
      if (INGLES) {
        const conCabeceraEn = (ruta: string, titulo: string, descripcion: string) =>
          plantilla
            .replace('<html lang="es">', '<html lang="en-US">')
            .replace(
              /<!-- sitio:cabecera -->[\s\S]*?<!-- \/sitio:cabecera -->/,
              `${MARCA_INICIO}\n    ${cabecera(config.base, ruta, titulo, descripcion, 'en')}\n    ${MARCA_FIN}`,
            );
        const enArchivo = (ruta: string) => `${rutaEn(ruta).slice(1)}/index.html`;
        escribir(enArchivo('/'), conCabeceraEn('/', SITIO.tituloInicio, EN.sitio.descripcion));
        rutas.push(rutaEn('/'));
        if (SITIO.secciones.profesores !== 'oculto') {
          const P = EN.profesores;
          escribir(
            enArchivo('/profesores'),
            conCabeceraEn('/profesores', tituloPagina(P.titulo), `${P.lema}. ${P.descripcion}`),
          );
          rutas.push(rutaEn('/profesores'));
          for (const p of visibles) {
            const en = PROFESORES_EN[p.slug] ?? {};
            const desc = [en.cargo ?? p.cargo, en.frase ?? p.frase].filter(Boolean).join('. ');
            escribir(
              enArchivo(`/profesores/${p.slug}`),
              conCabeceraEn(`/profesores/${p.slug}`, tituloPagina(p.nombre), desc || EN.sitio.descripcion),
            );
            rutas.push(rutaEn(`/profesores/${p.slug}`));
          }
        }
      }

      // GitHub Pages sirve 404.html para cualquier dirección que no exista;
      // la aplicación lee la ruta y muestra su propia página de "no encontrado".
      escribir(
        '404.html',
        conCabecera('/404', tituloPagina('Página no encontrada'), SITIO.descripcion).replace(
          '<head>',
          '<head>\n    <meta name="robots" content="noindex" />',
        ),
      );

      const hoy = new Date().toISOString().slice(0, 10);
      escribir(
        'sitemap.xml',
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rutas
          .map(
            (r) =>
              `  <url><loc>${SITIO.url}${r === '/' ? '/' : `${r}/`}</loc><lastmod>${hoy}</lastmod></url>`,
          )
          .join('\n')}\n</urlset>\n`,
      );
      escribir('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITIO.url}/sitemap.xml\n`);
    },
  };
}
