/**
 * Lado "Ciencia" de cada profesor: publicaciones y perfiles científicos.
 *
 *   - src/data/ciencia.json         lo genera scripts/actualizar-ciencia.mjs
 *                                   desde OpenAlex; no se edita a mano.
 *   - src/data/ciencia-manual.json  criterio editorial: ocultar obras mal
 *                                   atribuidas, elegir destacadas, sumar
 *                                   conferencias que OpenAlex no tiene.
 *   - src/data/profesores.json      enlaces a perfiles (Scholar, ORCID…).
 */
import datos from './ciencia.json';
import manual from './ciencia-manual.json';
import type { Acento, Profesor } from './al-mercado';

export type TipoPublicacion = 'articulo' | 'libro' | 'conferencia' | 'editorial';

export interface Publicacion {
  /** Id de OpenAlex (W…) o, en las manuales, uno armado con el título. */
  id: string;
  titulo: string;
  anio: number;
  tipo: TipoPublicacion;
  revista: string;
  doi: string;
  url?: string;
  autores: string[];
  citas: number;
  abierto: boolean;
}

/** Grupos de publicación que se muestran, en el orden de los filtros. */
export const TIPOS_PUBLICACION: { id: TipoPublicacion; etiqueta: string; singular: string; acento: Acento }[] = [
  // Acentos legibles sobre blanco (perfil) y sobre azul oscuro (vista del Área).
  { id: 'articulo', etiqueta: 'Artículos', singular: 'Artículo', acento: 'blue-light' },
  { id: 'libro', etiqueta: 'Libros y capítulos', singular: 'Libro o capítulo', acento: 'yellow' },
  { id: 'conferencia', etiqueta: 'Conferencias', singular: 'Conferencia', acento: 'orange' },
  { id: 'editorial', etiqueta: 'Editoriales y reseñas', singular: 'Editorial', acento: 'blue-mist' },
];
export const tipoPublicacion = (id: TipoPublicacion) => TIPOS_PUBLICACION.find((t) => t.id === id)!;

export const CIENCIA_FUENTE = datos.fuente;
export const CIENCIA_ACTUALIZADO = datos.actualizado;

/**
 * Las obras se señalan por su id de OpenAlex (W…), su DOI o su título. El
 * título sigue sirviendo si OpenAlex le cambia el id a la obra.
 */
interface Manual {
  ocultar?: string[];
  /** Arreglos a una obra de OpenAlex: { "<id, DOI o título>": { "revista": "…" } }. */
  corregir?: Record<string, Partial<Publicacion>>;
  /** Obras que el script retuvo por sospechosas y que sí son del profesor. */
  aceptar?: string[];
  destacadas?: string[];
  extras?: Partial<Publicacion>[];
}

const generadas = datos.profesores as unknown as Record<string, { openalex: string[]; publicaciones: Publicacion[] }>;
/**
 * ciencia-manual.json guarda una lista (editable en el panel /admin): una
 * entrada por profesor y "corregir" como lista de { obra, …campos }. Aquí se
 * indexa por slug y por obra.
 */
type ManualArchivo = Omit<Manual, 'corregir'> & {
  slug: string;
  corregir?: ({ obra: string } & Partial<Publicacion>)[];
};
const correcciones: Record<string, Manual> = Object.fromEntries(
  ((manual.profesores ?? []) as unknown as ManualArchivo[]).map(({ slug, corregir, ...resto }) => [
    slug,
    { ...resto, corregir: Object.fromEntries((corregir ?? []).map(({ obra, ...c }) => [obra, c])) },
  ]),
);

const normalizar = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z ]/g, ' ')
    .split(' ')
    .filter(Boolean);

/** Nombre con el que el profesor firma: el que se muestra en las listas de autores. */
export const nombreCita = (p: Profesor) => p.ciencia.nombreCita || p.nombre;

/**
 * ¿Esta firma de autor es el profesor? Las fuentes escriben el nombre de
 * muchas formas ("Camilo R. Contreras", "C. A. Rojas", "A. Barrios").
 * Cuenta como suya si trae uno de sus apellidos y empieza por su nombre o
 * su inicial, o si trae todos sus apellidos. Así no se confunde con otra
 * persona que solo comparte un apellido ("Fabiana M. Carvalho").
 */
export function firmaDe(autor: string, p: Profesor) {
  const [nombre, ...resto] = normalizar(p.nombre);
  const apellidos = resto.filter((x) => x.length > 3);
  const partes = normalizar(autor);
  const coinciden = apellidos.filter((a) => partes.includes(a)).length;
  const empiezaBien = partes[0] === nombre || partes[0] === nombre[0];
  return (coinciden > 0 && empiezaBien) || (apellidos.length > 0 && coinciden === apellidos.length);
}

/** Enlace de la obra: el DOI si lo tiene; si no, su ficha en OpenAlex. */
export function enlacePublicacion(p: Publicacion) {
  if (p.url) return p.url;
  if (p.doi) return p.doi;
  return p.id.startsWith('W') ? `https://openalex.org/works/${p.id}` : '';
}

/**
 * Publicaciones de un profesor ya corregidas: sin las ocultas, con las
 * extras, de la más reciente a la más antigua; y las destacadas (las
 * elegidas a mano o, si no hay, las tres más citadas).
 */
export function cienciaDe(profesor: Profesor) {
  const m = correcciones[profesor.slug] ?? {};
  const es = (k: string, p: Publicacion) =>
    k === p.id || (Boolean(p.doi) && k === p.doi) || normalizar(k).join('') === normalizar(p.titulo).join('');
  const arreglo = (p: Publicacion) =>
    Object.entries(m.corregir ?? {}).find(([k]) => es(k, p))?.[1] ?? {};
  const base = (generadas[profesor.slug]?.publicaciones ?? [])
    .filter((p) => !(m.ocultar ?? []).some((k) => es(k, p)))
    .map((p) => ({ ...p, ...arreglo(p) }));
  // Lo cargado a mano solo se publica si trae un enlace donde comprobarlo
  // (programa, actas, página del resumen o DOI).
  const extras: Publicacion[] = (m.extras ?? [])
    .filter((e) => e.titulo && e.anio && (e.url || e.doi))
    .map((e) => ({
      id: `manual-${e.anio}-${e.titulo!.slice(0, 24)}`,
      titulo: e.titulo!,
      anio: Number(e.anio),
      tipo: e.tipo ?? 'conferencia',
      revista: e.revista ?? '',
      doi: e.doi ?? '',
      url: e.url,
      autores: e.autores ?? [],
      citas: 0,
      abierto: false,
    }));

  // Una presentación cargada a mano puede estar también en OpenAlex como
  // ponencia o como capítulo de actas. Se muestra una sola vez y gana la
  // manual, que trae el nombre del evento y el año en que se presentó; de
  // OpenAlex se toman el enlace y las citas. Un artículo o un capítulo de
  // libro con el mismo título es otra obra y se conservan los dos.
  const esActas = (p: Publicacion) =>
    p.tipo === 'conferencia' ||
    (p.tipo === 'libro' && /proceedings|developments in marketing science|lecture notes/i.test(p.revista));
  const clave = (s: string) => normalizar(s).join('');
  const duplicadas = new Set<string>();
  extras.forEach((e) => {
    const gemela = base.find((p) => esActas(p) && clave(p.titulo) === clave(e.titulo));
    if (!gemela) return;
    duplicadas.add(gemela.id);
    e.citas = gemela.citas;
    e.doi ||= gemela.doi;
  });

  const publicaciones = [...base.filter((p) => !duplicadas.has(p.id)), ...extras].sort(
    (a, b) => b.anio - a.anio || b.citas - a.citas,
  );

  const elegidas = (m.destacadas ?? [])
    .map((k) => publicaciones.find((p) => es(k, p)))
    .filter((p): p is Publicacion => Boolean(p));
  const destacadas = elegidas.length
    ? elegidas.slice(0, 3)
    : [...publicaciones].filter((p) => p.tipo === 'articulo').sort((a, b) => b.citas - a.citas).slice(0, 3);

  const openalex = profesor.ciencia.openalex ?? [];
  const perfiles = { ...profesor.ciencia.perfiles };
  if (openalex[0]) perfiles.openalex = `https://openalex.org/authors/${openalex[0]}`;

  return { publicaciones, destacadas, perfiles };
}

/** El profesor tiene algo que mostrar del lado Ciencia. */
export const tieneCiencia = (profesor: Profesor) => {
  const c = cienciaDe(profesor);
  return c.publicaciones.length > 0 || Object.keys(profesor.ciencia.perfiles).length > 0;
};

/** Publicación del Área: la misma obra una sola vez, con todos sus profesores. */
export interface PublicacionArea extends Publicacion {
  profesores: string[];
}

const claveObra = (p: Publicacion) =>
  `${p.tipo}|${p.titulo.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')}`;

/**
 * Publicaciones de todo el Área, sin repetir las que firman juntos dos o más
 * profesores (se reconocen por tipo y título), de la más reciente a la más
 * antigua. Dentro de un mismo año se turnan los profesores (lo primero de
 * cada uno, luego lo segundo...), para que la vista inicial muestre a todo
 * el Área y no solo a quien más publica o más citas tiene.
 */
export function cienciaDelArea(profesores: Profesor[]): PublicacionArea[] {
  const obras = new Map<string, PublicacionArea>();
  profesores.forEach((prof) =>
    cienciaDe(prof).publicaciones.forEach((p) => {
      const k = claveObra(p);
      const ya = obras.get(k);
      if (!ya) {
        obras.set(k, { ...p, profesores: [prof.slug] });
        return;
      }
      if (!ya.profesores.includes(prof.slug)) ya.profesores.push(prof.slug);
      ya.citas = Math.max(ya.citas, p.citas);
      ya.doi ||= p.doi;
      ya.url ||= p.url;
      ya.revista ||= p.revista;
      if (p.autores.length > ya.autores.length) ya.autores = p.autores;
    }),
  );
  return turnarPorProfesor([...obras.values()], profesores.map((p) => p.slug));
}

/** Orden de una obra dentro de su año y su profesor: primero artículos, luego por citas. */
const pesoTipo: Record<TipoPublicacion, number> = { articulo: 0, libro: 1, conferencia: 2, editorial: 3 };

function turnarPorProfesor(obras: PublicacionArea[], orden: string[]): PublicacionArea[] {
  const anios = [...new Set(obras.map((o) => o.anio))].sort((a, b) => b - a);
  return anios.flatMap((anio) => {
    const delAnio = obras
      .filter((o) => o.anio === anio)
      .sort((a, b) => pesoTipo[a.tipo] - pesoTipo[b.tipo] || b.citas - a.citas);
    // Cada obra entra en la fila del primer profesor del Área que la firma.
    const filas = orden.map((slug) => delAnio.filter((o) => o.profesores[0] === slug));
    const turnadas: PublicacionArea[] = [];
    for (let i = 0; turnadas.length < delAnio.length; i++) filas.forEach((f) => f[i] && turnadas.push(f[i]));
    return turnadas;
  });
}
