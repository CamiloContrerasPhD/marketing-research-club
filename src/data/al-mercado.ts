/**
 * Datos de la sección de profesores, ya tipados y listos para la interfaz.
 *
 * Fuentes editables (no se toca este archivo para cambiar contenido):
 *   - src/data/profesores.json           quiénes son, temas, enlaces
 *   - src/data/al-mercado.json           cada aparición (también desde el panel /admin)
 *   - src/data/categorias-al-mercado.json tipos de aparición y sus etiquetas
 *
 * plugins/sitio.ts valida las apariciones al compilar y entrega solo las que
 * tienen publicar: true, ordenadas de la más reciente a la más antigua.
 */
import { SITIO } from '@/config/sitio';
import datosProfesores from './profesores.json';
import datosCategorias from './categorias-al-mercado.json';
import filas from 'virtual:al-mercado';

export interface Aparicion {
  id: string;
  profesor: string;
  /** AAAA, AAAA-MM o AAAA-MM-DD */
  fecha: string;
  /** Texto libre que reemplaza la fecha visible ("Sitio vigente"). */
  fechaTexto: string;
  categoria: string;
  /** Nombre del medio o escenario, corto y consistente: agrupa el cintillo. */
  medio: string;
  /** Sección, programa o canal dentro del medio (opcional). */
  seccion: string;
  formato: string;
  titulo: string;
  tema: string;
  temas: string[];
  url: string;
}

export type Acento =
  | 'blue'
  | 'blue-deep'
  | 'blue-light'
  | 'blue-ink'
  | 'blue-mist'
  | 'yellow'
  | 'yellow-deep'
  | 'orange'
  | 'orange-deep';

export interface Categoria {
  id: string;
  etiqueta: string;
  singular: string;
  descripcion: string;
  acento: Acento;
  icono: string;
  visible: boolean;
}

export interface Tema {
  id: string;
  etiqueta: string;
}

export interface Profesor {
  slug: string;
  nombre: string;
  cargo: string;
  foto?: string;
  frase: string;
  temas: string[];
  perfilFacultad?: string;
  enlaces: Record<string, string>;
  /** nombreCita: cómo firma sus publicaciones; si falta, se usa "nombre". */
  ciencia: { openalex?: string[]; perfiles: Record<string, string>; nombreCita?: string };
  /** Apellidos para ordenar; si falta, todo lo que sigue a la primera palabra de "nombre". */
  apellidos?: string;
  /** Ya no ordena el directorio (va por apellido); se conserva por compatibilidad. */
  orden?: number;
  visible: boolean;
}

export const CATEGORIAS = (datosCategorias.categorias as unknown as Categoria[]).filter((c) => c.visible);
const CATEGORIA_POR_ID = new Map(CATEGORIAS.map((c) => [c.id, c]));
export const categoria = (id: string) => CATEGORIA_POR_ID.get(id);

export const TEMAS = datosProfesores.temas as Tema[];
const TEMA_POR_ID = new Map(TEMAS.map((t) => [t.id, t]));
export const tema = (id: string) => TEMA_POR_ID.get(id);

/** Apellidos y nombre de un profesor, para ordenarlos alfabéticamente. */
const apellidos = (p: Profesor) => p.apellidos ?? p.nombre.split(/\s+/).slice(1).join(' ');
const nombrePila = (p: Profesor) =>
  p.apellidos ? p.nombre.replace(p.apellidos, '').trim() : p.nombre.split(/\s+/)[0];
const comparar = new Intl.Collator('es', { sensitivity: 'base' }).compare;

/**
 * Campos vacíos fuera: el panel /admin puede dejar "" en un enlace que se
 * borró, y un enlace vacío no debe mostrarse.
 */
const sinVacios = (o: Record<string, string> = {}) =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v === 'string' && v.trim() !== ''));
const limpiar = (p: Profesor): Profesor => ({
  ...p,
  foto: p.foto || undefined,
  apellidos: p.apellidos || undefined,
  perfilFacultad: p.perfilFacultad || undefined,
  enlaces: sinVacios(p.enlaces),
  ciencia: { ...p.ciencia, perfiles: sinVacios(p.ciencia?.perfiles), nombreCita: p.ciencia?.nombreCita || undefined },
});

/** Todos los profesores visibles, en orden alfabético por apellido y luego por nombre. */
export const PROFESORES = (datosProfesores.profesores as unknown as Profesor[])
  .filter((p) => p.visible !== false)
  .map(limpiar)
  .sort((a, b) => comparar(apellidos(a), apellidos(b)) || comparar(nombrePila(a), nombrePila(b)));
const PROFESOR_POR_SLUG = new Map(PROFESORES.map((p) => [p.slug, p]));
export const profesor = (slug: string) => PROFESOR_POR_SLUG.get(slug);

/**
 * Apariciones publicables de profesores visibles, desde la fecha configurada.
 * Cada aparición conserva solo los temas que están en el perfil de su
 * profesor: el perfil manda, y así un tema que se le quita a un profesor
 * desaparece también de sus fichas sin editar las apariciones.
 */
export const APARICIONES: Aparicion[] = (filas as Aparicion[])
  .filter(
    (a) =>
      PROFESOR_POR_SLUG.has(a.profesor) &&
      CATEGORIA_POR_ID.has(a.categoria) &&
      a.fecha >= SITIO.profesores.desde.slice(0, a.fecha.length),
  )
  .map((a) => ({
    ...a,
    temas: a.temas.filter((t) => PROFESOR_POR_SLUG.get(a.profesor)!.temas.includes(t)),
  }));

export const aparicionesDe = (slug: string) => APARICIONES.filter((a) => a.profesor === slug);

/** Cuántas apariciones hay por categoría, en el orden de las categorías. */
export function conteoPorCategoria(lista: Aparicion[]) {
  return CATEGORIAS.map((c) => ({
    categoria: c,
    total: lista.filter((a) => a.categoria === c.id).length,
  })).filter((x) => x.total > 0);
}

/** Temas presentes en una lista, del más al menos frecuente. */
export function temasDe(lista: Aparicion[]) {
  const cuenta = new Map<string, number>();
  lista.forEach((a) => a.temas.forEach((t) => cuenta.set(t, (cuenta.get(t) ?? 0) + 1)));
  return [...cuenta.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([id, total]) => ({ tema: tema(id)!, total }))
    .filter((x) => x.tema);
}

/** Categorías que son canales de la propia Universidad (no son "afuera"). */
const INSTITUCIONALES = new Set(['uniandes']);

/**
 * Medios únicos con su número de apariciones: primero los externos, luego
 * los institucionales; dentro de cada grupo, del más al menos frecuente.
 */
export function medios(lista: Aparicion[]) {
  const cuenta = new Map<string, { total: number; internas: number }>();
  lista.forEach((a) => {
    const previo = cuenta.get(a.medio) ?? { total: 0, internas: 0 };
    cuenta.set(a.medio, {
      total: previo.total + 1,
      internas: previo.internas + (INSTITUCIONALES.has(a.categoria) ? 1 : 0),
    });
  });
  // Un medio cuenta como institucional si la mayoría de sus apariciones lo son.
  const institucional = (x: { total: number; internas: number }) => x.internas * 2 > x.total;
  return [...cuenta.entries()]
    .sort(
      (a, b) =>
        Number(institucional(a[1])) - Number(institucional(b[1])) || b[1].total - a[1].total,
    )
    .map(([nombre, x]) => ({ nombre, total: x.total }));
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/**
 * "2026-10-24" → "24 oct 2026"; "2026-10" → "oct 2026"; "2026" → "2026".
 * En inglés (locale "en-US"): "Oct 24, 2026" y "Oct 2026". fechaTexto se
 * traduce afuera (ver useT().texto), porque es texto libre de las apariciones.
 */
export function fechaLegible(a: Pick<Aparicion, 'fecha' | 'fechaTexto'>, locale = 'es-CO') {
  if (a.fechaTexto) return a.fechaTexto;
  const [anio, mes, dia] = a.fecha.split('-');
  if (!mes) return anio;
  if (locale.startsWith('en')) {
    const fecha = new Date(Date.UTC(Number(anio), Number(mes) - 1, Number(dia || 1)));
    return fecha.toLocaleDateString('en-US', {
      timeZone: 'UTC',
      month: 'short',
      year: 'numeric',
      ...(dia ? { day: 'numeric' } : {}),
    });
  }
  const m = MESES[Number(mes) - 1];
  return dia ? `${Number(dia)} ${m} ${anio}` : `${m} ${anio}`;
}

/** Iniciales para el monograma: "Felipe Reinoso-Carvalho" → "FR". */
export function iniciales(nombre: string) {
  const partes = nombre.split(/\s+/).filter(Boolean);
  return ((partes[0]?.[0] ?? '') + (partes[1]?.[0] ?? '')).toUpperCase();
}
