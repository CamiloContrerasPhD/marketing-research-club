/**
 * Cargos editoriales de los profesores, listos para la interfaz.
 *
 * Fuente editable: src/data/comites-editoriales.json (instrucciones dentro).
 * Solo se publican cargos con enlace y de profesores visibles; una revista
 * sin cargos publicables desaparece.
 */
import datos from './comites-editoriales.json';
import { profesor, type Profesor } from './al-mercado';

export interface Cargo {
  profesor: Profesor;
  rol: string;
  url: string;
}

export interface RevistaEditorial {
  revista: string;
  editorial: string;
  tipo: 'comite' | 'especial';
  /** Título del número especial o tema de investigación. */
  numero?: string;
  anio?: number;
  sjr?: { cuartil: string; categoria: string; anio: number; url: string };
  cargos: Cargo[];
}

type Crudo = Omit<RevistaEditorial, 'cargos'> & {
  cargos: { profesor: string; rol: string; url?: string }[];
};

const ORDEN_CUARTIL = (r: RevistaEditorial) => (r.sjr ? Number(r.sjr.cuartil.slice(1)) : 9);

export const REVISTAS_EDITORIALES: RevistaEditorial[] = (datos.revistas as unknown as Crudo[])
  .map((r) => ({
    ...r,
    cargos: r.cargos
      .filter((c) => c.url && profesor(c.profesor))
      .map((c) => ({ profesor: profesor(c.profesor)!, rol: c.rol, url: c.url! })),
  }))
  .filter((r) => r.cargos.length > 0)
  .sort((a, b) => ORDEN_CUARTIL(a) - ORDEN_CUARTIL(b));

/** Profesores distintos con al menos un cargo editorial. */
export const EDITORES = [
  ...new Map(
    REVISTAS_EDITORIALES.flatMap((r) => r.cargos.map((c) => [c.profesor.slug, c.profesor] as const)),
  ).values(),
];
