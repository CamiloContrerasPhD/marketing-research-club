/**
 * Idiomas del sitio: español (el molde) e inglés de Estados Unidos.
 *
 * - La dirección decide el idioma: /profesores es español; /en/faculty es inglés.
 *   Los enlaces internos se escriben siempre con la ruta en español
 *   ("/profesores/x"); <Enlace> la convierte al idioma de la página abierta.
 * - Los textos de la interfaz viven en src/textos/es.json y en.json; los de los
 *   datos (cargo y frase de cada profesor, categorías, cargos editoriales…) en
 *   src/textos/en-datos.json. Lo que es dato (fechas, nombres, enlaces, cifras,
 *   publicaciones) se escribe una sola vez y lo leen los dos idiomas.
 * - scripts/traducciones.mjs revisa en cada compilación que el inglés esté
 *   completo y al día con el español.
 */
import { useMemo } from 'react';
import { SITIO } from '@/config/sitio';
import { cambiarRuta, rutaActual, useRuta } from '@/lib/rutas';
import ES from '@/textos/es.json';
import EN from '@/textos/en.json';
import DATOS_EN from '@/textos/en-datos.json';

export type Idioma = 'es' | 'en';
export type Textos = typeof ES;

/** TypeScript exige que en.json tenga todas las claves de es.json. */
const TEXTOS: Record<Idioma, Textos> = { es: ES, en: EN };

export const INGLES_ACTIVO = SITIO.secciones.ingles !== 'oculto';

/** Segmentos de ruta que cambian de nombre en inglés (SITIO.rutasIngles). */
const SEGMENTOS_EN: Record<string, string> = SITIO.rutasIngles;
const SEGMENTOS_ES = Object.fromEntries(Object.entries(SEGMENTOS_EN).map(([es, en]) => [en, es]));

/** "/en/faculty/x" → { idioma: 'en', canonica: '/profesores/x' }. */
export function analizarRuta(ruta: string): { idioma: Idioma; canonica: string } {
  if (INGLES_ACTIVO && (ruta === '/en' || ruta.startsWith('/en/'))) {
    const resto = ruta.slice(3).split('/').map((s) => SEGMENTOS_ES[s] ?? s).join('/');
    return { idioma: 'en', canonica: resto || '/' };
  }
  return { idioma: 'es', canonica: ruta };
}

/** Ruta en español ("/profesores/x", "/#agenda") → la misma en el idioma pedido. */
export function localizar(destino: string, idioma: Idioma) {
  if (idioma === 'es' || /^(https?:|mailto:|tel:)/.test(destino)) return destino;
  const [ruta, ancla] = destino.split('#');
  const partes = (ruta || '/').split('/').map((s) => SEGMENTOS_EN[s] ?? s).join('/');
  const base = partes === '/' ? '/en' : `/en${partes}`;
  return ancla !== undefined ? `${base}#${ancla}` : base;
}

export function useIdioma(): Idioma {
  return analizarRuta(useRuta()).idioma;
}

/* --------------------------------------------------------- preferencia */

const CLAVE_PREFERENCIA = 'mrc-idioma';

export function leerPreferencia(): Idioma | null {
  try {
    const v = window.localStorage.getItem(CLAVE_PREFERENCIA);
    return v === 'es' || v === 'en' ? v : null;
  } catch {
    return null;
  }
}

export function guardarPreferencia(idioma: Idioma) {
  try {
    window.localStorage.setItem(CLAVE_PREFERENCIA, idioma);
  } catch {
    /* navegación privada: no se recuerda, pero el cambio funciona */
  }
}

/**
 * Pasa a la misma página en el otro idioma. No recarga ni mueve la página:
 * se conservan la posición, la pestaña abierta y los filtros elegidos.
 */
export function cambiarIdioma(idioma: Idioma) {
  const { canonica } = analizarRuta(rutaActual());
  guardarPreferencia(idioma);
  cambiarRuta(`${localizar(canonica, idioma)}${window.location.hash}`);
}

/* ------------------------------------------------------------- textos */

/** en-datos.json guarda listas (editables en el panel /admin); aquí se indexan. */
type DatosEnArchivo = {
  profesores: { slug: string; cargo?: string; frase?: string }[];
  categorias: { id: string; etiqueta?: string; singular?: string; descripcion?: string }[];
  frases: { es: string; en: string }[];
};
const ARCHIVO = DATOS_EN as unknown as DatosEnArchivo;
const DATOS = {
  profesores: Object.fromEntries(ARCHIVO.profesores.map(({ slug, ...r }) => [slug, r])),
  categorias: Object.fromEntries(ARCHIVO.categorias.map(({ id, ...r }) => [id, r])),
  frases: Object.fromEntries(ARCHIVO.frases.map((f) => [f.es.trim(), f.en])),
} as {
  profesores: Record<string, { cargo?: string; frase?: string }>;
  categorias: Record<string, { etiqueta?: string; singular?: string; descripcion?: string }>;
  frases: Record<string, string>;
};

/** Llena los espacios {n}, {nombre}… de un texto. */
export function llenar(texto: string, valores: Record<string, string | number>) {
  return texto.replace(/\{(\w+)\}/g, (m, k: string) => (k in valores ? String(valores[k]) : m));
}

function crear(idioma: Idioma) {
  const en = idioma === 'en';
  return {
    idioma,
    t: TEXTOS[idioma],
    /** Textos del otro idioma (para ofrecer el cambio en el idioma del visitante). */
    otro: TEXTOS[en ? 'es' : 'en'],
    locale: en ? 'en-US' : 'es-CO',
    llenar,
    /** Ruta en español → ruta del idioma de la página. */
    ruta: (destino: string) => localizar(destino, idioma),
    cargo: (p: { slug: string; cargo: string }) => (en && DATOS.profesores[p.slug]?.cargo) || p.cargo,
    frase: (p: { slug: string; frase: string }) => (en && DATOS.profesores[p.slug]?.frase) || p.frase,
    /** Categoría de Al mercado con sus textos en el idioma de la página. */
    categoria: <C extends { id: string; etiqueta: string; singular: string; descripcion: string }>(c: C): C =>
      en ? { ...c, ...DATOS.categorias[c.id] } : c,
    /** Frase corta de los datos (cargo editorial, fecha en texto…), traducida si hay versión. */
    texto: (texto: string) => (en && DATOS.frases[texto.trim()]) || texto,
  };
}

export type Traductor = ReturnType<typeof crear>;
const TRADUCTORES: Record<Idioma, Traductor> = { es: crear('es'), en: crear('en') };

/** Textos y ayudas del idioma de la página abierta. */
export function useT(): Traductor {
  const idioma = useIdioma();
  return useMemo(() => TRADUCTORES[idioma], [idioma]);
}

export const traductor = (idioma: Idioma) => TRADUCTORES[idioma];
