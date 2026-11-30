import { useState } from 'react';
import { ArrowUpRight, BookOpenCheck, Layers } from 'lucide-react';
import { Enlace } from '@/components/Enlace';
import { Retrato } from '@/components/al-mercado/piezas';
import {
  EDITORES,
  REVISTAS_EDITORIALES,
  type RevistaEditorial,
} from '@/data/comites-editoriales';

const ESTILO_CUARTIL: Record<string, string> = {
  Q1: 'bg-mrc-yellow text-mrc-blue-deep',
  Q2: 'bg-mrc-blue-mist text-mrc-blue-deep',
};

/**
 * Cargos editoriales del Área: revistas donde los profesores son editores
 * asociados, miembros de comité o editores invitados. Cada revista muestra su
 * cuartil en Scimago para que el lector vea su nivel sin adjetivos.
 */
export function ComitesEditoriales() {
  if (REVISTAS_EDITORIALES.length === 0) return null;
  const comites = REVISTAS_EDITORIALES.filter((r) => r.tipo === 'comite');
  const especiales = REVISTAS_EDITORIALES.filter((r) => r.tipo === 'especial');
  const enQ1 = REVISTAS_EDITORIALES.filter((r) => r.sjr?.cuartil === 'Q1').length;
  const [grupoMovil, setGrupoMovil] = useState<'comite' | 'especial'>(
    comites.length > 0 ? 'comite' : 'especial',
  );
  const grupos = [
    { id: 'comite' as const, titulo: 'Comités editoriales', corto: 'Comités', Icono: BookOpenCheck, revistas: comites },
    {
      id: 'especial' as const,
      titulo: 'Números especiales como editores invitados',
      corto: 'Números especiales',
      Icono: Layers,
      revistas: especiales,
    },
  ].filter((g) => g.revistas.length > 0);

  return (
    <section className="relative overflow-hidden bg-mrc-blue-deep py-12 text-white sm:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-6">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-mrc-yellow">
          Trabajo editorial
        </p>
        <h2 className="mt-3 text-[2rem] font-black leading-tight tracking-tight sm:text-4xl">
          Aportes a las revistas del campo
        </h2>
        <p className="mt-4 max-w-3xl text-base leading-relaxed text-white/75 sm:mt-5 sm:text-lg">
          {EDITORES.length} profesores del Área forman parte de comités editoriales y han
          editado números especiales en revistas internacionales.
        </p>

        <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-2 sm:mt-8 sm:gap-x-10">
          <Dato valor={REVISTAS_EDITORIALES.length} etiqueta="revistas" />
          <Dato valor={enQ1} etiqueta="en Q1 (Scimago)" />
        </dl>

        {/* Escritorio: los dos grupos en tarjetas */}
        <div className="hidden md:block">
          {grupos.map((g) => (
            <Grupo key={g.id} titulo={g.titulo} Icono={g.Icono} revistas={g.revistas} />
          ))}
        </div>

        {/* Móvil: un grupo a la vez, en lista compacta */}
        <div className="mt-7 md:hidden">
          {grupos.length > 1 && (
            <div
              role="tablist"
              aria-label="Tipo de cargo editorial"
              className="grid grid-cols-2 gap-1 rounded-xl bg-white/10 p-1"
            >
              {grupos.map((g) => {
                const sel = g.id === grupoMovil;
                return (
                  <button
                    key={g.id}
                    type="button"
                    role="tab"
                    aria-selected={sel}
                    onClick={() => setGrupoMovil(g.id)}
                    className={`flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-2.5 text-[0.8rem] font-black transition-colors ${
                      sel ? 'bg-white text-mrc-blue-deep' : 'text-white/80'
                    }`}
                  >
                    {g.corto}
                    <span
                      className={`rounded-full px-1.5 text-[0.68rem] tabular-nums ${
                        sel ? 'bg-mrc-yellow text-mrc-blue-deep' : 'bg-white/15 text-white'
                      }`}
                    >
                      {g.revistas.length}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          <ListaMovil
            revistas={(grupos.find((g) => g.id === grupoMovil) ?? grupos[0]).revistas}
          />
        </div>

        <p className="mt-6 max-w-3xl text-xs leading-relaxed text-white/55 sm:mt-10">
          Q1 a Q4: cuartil de la revista en Scimago Journal Rank, en la categoría más cercana
          a mercadeo. Q1 reúne al 25 % de revistas con mayor impacto de su categoría. Cada
          cargo enlaza a la página donde consta.
        </p>
      </div>
    </section>
  );
}

function Dato({ valor, etiqueta }: { valor: number; etiqueta: string }) {
  return (
    <div className="flex items-baseline gap-2">
      <dt className="sr-only">{etiqueta}</dt>
      <dd className="text-3xl font-black tabular-nums text-mrc-yellow sm:text-4xl">{valor}</dd>
      <dd className="text-xs font-bold uppercase tracking-wide text-white/80 sm:text-sm">{etiqueta}</dd>
    </div>
  );
}

function Grupo({
  titulo,
  Icono,
  revistas,
}: {
  titulo: string;
  Icono: typeof Layers;
  revistas: RevistaEditorial[];
}) {
  return (
    <div className="mt-12">
      <h3 className="flex items-center gap-2 text-sm font-black uppercase tracking-[0.14em] text-white">
        <Icono className="h-5 w-5 text-mrc-yellow" aria-hidden="true" />
        {titulo}
      </h3>
      <ul className="mt-5 grid grid-cols-2 gap-4 xl:grid-cols-3">
        {revistas.map((r) => (
          <Tarjeta key={r.revista + (r.numero ?? '')} r={r} />
        ))}
      </ul>
    </div>
  );
}

function Tarjeta({ r }: { r: RevistaEditorial }) {
  return (
    <li className="flex flex-col rounded-2xl bg-white p-5 text-mrc-ink shadow-[0_18px_40px_-18px_rgba(0,0,0,0.5)]">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold text-mrc-gray">{r.editorial}</span>
        {r.sjr && (
          <a
            href={r.sjr.url}
            target="_blank"
            rel="noopener noreferrer"
            title={`Scimago ${r.sjr.anio}: ${r.sjr.categoria}`}
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-black tabular-nums transition-opacity hover:opacity-80 ${
              ESTILO_CUARTIL[r.sjr.cuartil] ?? 'bg-mrc-paper-alt text-mrc-gray'
            }`}
          >
            {r.sjr.cuartil}
            <span className="ml-1 font-semibold">· {r.sjr.categoria}</span>
          </a>
        )}
      </div>
      <h4 className="mt-3 text-lg font-black leading-snug text-mrc-blue-deep">{r.revista}</h4>
      {r.numero && (
        <p className="mt-1 text-sm leading-snug text-mrc-gray">
          Número especial: <span className="italic">{r.numero}</span>
          {r.anio ? ` (${r.anio})` : ''}
        </p>
      )}
      <ul className="mt-4 space-y-3 border-t border-mrc-blue-mist/60 pt-4">
        {r.cargos.map((c) => (
          <li key={c.profesor.slug + c.rol} className="flex items-center gap-3">
            <Enlace to={`/profesores/${c.profesor.slug}`} aria-hidden="true" tabIndex={-1}>
              <Retrato
                profesor={c.profesor}
                className="h-10 w-10"
                redondeo="rounded-full"
                marco={false}
              />
            </Enlace>
            <div className="min-w-0">
              <Enlace
                to={`/profesores/${c.profesor.slug}`}
                className="block truncate text-sm font-bold text-mrc-blue-deep hover:underline"
              >
                {c.profesor.nombre}
              </Enlace>
              <a
                href={c.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 text-xs font-semibold text-mrc-orange-deep hover:underline"
              >
                {c.rol}
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </li>
        ))}
      </ul>
    </li>
  );
}

/** Lista compacta para pantallas pequeñas: una fila por revista, sin carrusel. */
function ListaMovil({ revistas }: { revistas: RevistaEditorial[] }) {
  return (
    <ul className="mt-3 divide-y divide-mrc-blue-mist/70 rounded-2xl bg-white px-4 text-mrc-ink">
      {revistas.map((r) => (
        <li key={r.revista + (r.numero ?? '')} className="py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-black leading-snug text-mrc-blue-deep">{r.revista}</p>
              <p className="text-xs text-mrc-gray">{r.editorial}</p>
            </div>
            {r.sjr && (
              <a
                href={r.sjr.url}
                target="_blank"
                rel="noopener noreferrer"
                title={`Scimago ${r.sjr.anio}: ${r.sjr.categoria}`}
                className={`mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-xs font-black ${
                  ESTILO_CUARTIL[r.sjr.cuartil] ?? 'bg-mrc-paper-alt text-mrc-gray'
                }`}
              >
                {r.sjr.cuartil}
              </a>
            )}
          </div>
          {r.numero && (
            <p className="mt-1 text-xs leading-snug text-mrc-gray">
              <span className="italic">{r.numero}</span>
              {r.anio ? ` (${r.anio})` : ''}
            </p>
          )}
          <ul className="mt-2.5 space-y-2">
            {r.cargos.map((c) => (
              <li key={c.profesor.slug + c.rol} className="flex items-center gap-2.5">
                <Enlace to={`/profesores/${c.profesor.slug}`} aria-hidden="true" tabIndex={-1}>
                  <Retrato
                    profesor={c.profesor}
                    className="h-8 w-8"
                    redondeo="rounded-full"
                    marco={false}
                  />
                </Enlace>
                <div className="min-w-0 leading-tight">
                  <Enlace
                    to={`/profesores/${c.profesor.slug}`}
                    className="block truncate text-sm font-bold text-mrc-blue-deep"
                  >
                    {c.profesor.nombre}
                  </Enlace>
                  <a
                    href={c.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 text-xs font-semibold text-mrc-orange-deep"
                  >
                    {c.rol}
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}
