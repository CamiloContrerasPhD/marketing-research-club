import { useMemo, useState, type CSSProperties } from 'react';
import { ArrowUpRight, LockOpen } from 'lucide-react';
import type { Profesor } from '@/data/al-mercado';
import {
  CIENCIA_ACTUALIZADO,
  CIENCIA_FUENTE,
  TIPOS_PUBLICACION,
  cienciaDe,
  enlacePublicacion,
  firmaDe,
  nombreCita,
  tipoPublicacion,
  type Publicacion,
  type TipoPublicacion,
} from '@/data/ciencia';
import { llenar, useT } from '@/lib/idioma';
import { useEnVista, useProgresoScroll } from '@/lib/movimiento';
import { ChipFiltro, Cifra } from '@/components/al-mercado/piezas';
import { acento } from '@/components/al-mercado/estilos';

const POR_PAGINA = 15;

/** Nombre visible de cada perfil científico (campo ciencia.perfiles). */
const PERFILES: Record<string, string> = {
  googleScholar: 'Google Scholar',
  orcid: 'ORCID',
  researchgate: 'ResearchGate',
  scopus: 'Scopus',
  webOfScience: 'Web of Science',
  ssrn: 'SSRN',
  cvlac: 'CvLAC',
  pubmed: 'PubMed',
  openalex: 'OpenAlex',
};

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
/** "2026-11-30" → "30 de noviembre de 2026" o, en inglés, "November 30, 2026". */
const fechaLarga = (iso: string, locale: string) => {
  const [a, m, d] = iso.split('-').map(Number);
  if (locale.startsWith('en')) {
    return new Date(Date.UTC(a, m - 1, d)).toLocaleDateString('en-US', { timeZone: 'UTC', dateStyle: 'long' });
  }
  return `${d} de ${MESES[m - 1]} de ${a}`;
};

/**
 * "Reinoso-Carvalho, Spence y 3 más": autores abreviados, con el profesor
 * resaltado (o los profesores, en la vista del Área) y escrito como él
 * firma, aunque la fuente lo traiga de otra forma ("Camilo R. Contreras").
 */
export function Autores({ autores, profesores }: { autores: string[]; profesores: Profesor[] }) {
  const { t } = useT();
  const quien = (a: string) => profesores.find((p) => firmaDe(a, p));
  const visibles = autores.slice(0, 4);
  const resto = autores.length - visibles.length;
  return (
    <span>
      {visibles.map((a, i) => (
        <span key={`${a}-${i}`}>
          {i > 0 && (i === visibles.length - 1 && !resto ? ` ${t.ciencia.y} ` : ', ')}
          {quien(a) ? (
            <span className="font-bold text-mrc-blue-deep">{nombreCita(quien(a)!)}</span>
          ) : (
            a
          )}
        </span>
      ))}
      {resto > 0 && ` ${llenar(t.ciencia.yMas, { n: resto })}`}
    </span>
  );
}

export function ChipTipo({ tipo }: { tipo: TipoPublicacion }) {
  const t = tipoPublicacion(tipo);
  const c = acento(t.acento);
  const { t: tx } = useT();
  return (
    <span
      className="inline-flex items-center rounded-full px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-[0.14em]"
      style={{ color: c.tinta, backgroundColor: c.suave }}
    >
      {tx.ciencia.tipos[tipo].singular}
    </span>
  );
}

/** Lado Ciencia del perfil: perfiles, destacadas y publicaciones por año. */
export function PanelCiencia({ profesor }: { profesor: Profesor }) {
  const { publicaciones, destacadas, perfiles } = useMemo(() => cienciaDe(profesor), [profesor]);
  const { t: tx, locale } = useT();
  const [tipo, setTipo] = useState<TipoPublicacion | ''>('');
  const [limite, setLimite] = useState(POR_PAGINA);
  const [refDestacadas, destacadasVisibles] = useEnVista<HTMLUListElement>();
  const [lineaRef, progreso] = useProgresoScroll<HTMLDivElement>();

  const tiposPresentes = TIPOS_PUBLICACION.filter((t) => publicaciones.some((p) => p.tipo === t.id));
  const filtradas = tipo ? publicaciones.filter((p) => p.tipo === tipo) : publicaciones;
  const porAnio = useMemo(() => {
    const grupos = new Map<number, Publicacion[]>();
    filtradas.slice(0, limite).forEach((p) => grupos.set(p.anio, [...(grupos.get(p.anio) ?? []), p]));
    return [...grupos.entries()];
  }, [filtradas, limite]);
  const listaPerfiles = Object.entries(perfiles).filter(([clave]) => PERFILES[clave]);

  return (
    <div>
      {/* Cifra general y perfiles científicos */}
      <div className="grid gap-10 lg:grid-cols-[auto_1fr] lg:items-end lg:gap-16">
        {publicaciones.length > 0 && (
          <Cifra valor={publicaciones.length} etiqueta={tx.ciencia.publicaciones} oscuro={false} />
        )}
        {listaPerfiles.length > 0 && (
          <div>
            <p className="text-[0.7rem] font-bold uppercase tracking-[0.18em] text-mrc-gray">
              {tx.ciencia.perfiles}
            </p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {listaPerfiles.map(([clave, url]) => (
                <li key={clave}>
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-1.5 rounded-lg border border-mrc-blue/15 px-3.5 py-2 text-xs font-bold text-mrc-blue-deep transition-colors hover:border-mrc-blue hover:bg-mrc-blue hover:text-white"
                  >
                    {PERFILES[clave]}
                    <ArrowUpRight className="h-3.5 w-3.5 text-mrc-blue/40 transition-colors group-hover:text-mrc-yellow" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Destacadas */}
      {destacadas.length > 0 && (
        <section data-seccion="ciencia-destacadas" className="mt-14" aria-label={tx.ciencia.destacadasAria}>
          <h3 className="text-xs font-bold uppercase tracking-[0.22em] text-mrc-blue">{tx.ciencia.destacadas}</h3>
          <ul
            ref={refDestacadas}
            className={`mt-5 grid gap-5 md:grid-cols-3 ${destacadasVisibles ? 'is-visible' : ''}`}
          >
            {destacadas.map((p, i) => (
              <li key={p.id} className="mrc-revelar" style={{ '--i': i } as CSSProperties}>
                <a
                  href={enlacePublicacion(p)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative flex h-full flex-col overflow-hidden rounded-2xl bg-mrc-blue-deep p-6 text-white transition-transform duration-300 hover:-translate-y-1 hover:shadow-brand"
                >
                  <span className="mrc-iso-grid absolute inset-0 opacity-60" />
                  <span className="relative flex items-center justify-between gap-3">
                    <span className="text-xs font-bold uppercase tracking-[0.16em] text-mrc-yellow">{p.anio}</span>
                    <ArrowUpRight className="h-5 w-5 text-white/40 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-mrc-yellow" />
                  </span>
                  <span className="relative mt-4 text-lg font-black leading-snug tracking-tight">{p.titulo}</span>
                  <span className="relative mt-auto pt-5 text-sm italic text-white/70">{p.revista}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Todas, por año */}
      {publicaciones.length > 0 && (
        <section data-seccion="ciencia-publicaciones" className="mt-16" aria-label={tx.ciencia.publicaciones}>
          <h3 className="text-xs font-bold uppercase tracking-[0.22em] text-mrc-blue">{tx.ciencia.publicaciones}</h3>
          {tiposPresentes.length > 1 && (
            <div
              className="-mx-5 mt-5 flex gap-2 overflow-x-auto px-5 pb-1 no-scrollbar sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
              role="group"
              aria-label={tx.ciencia.filtroTipo}
            >
              <ChipFiltro activo={!tipo} onClick={() => { setTipo(''); setLimite(POR_PAGINA); }}>
                {tx.ciencia.todo}
              </ChipFiltro>
              {tiposPresentes.map((t) => (
                <ChipFiltro
                  key={t.id}
                  activo={tipo === t.id}
                  onClick={() => { setTipo(tipo === t.id ? '' : t.id); setLimite(POR_PAGINA); }}
                >
                  {tx.ciencia.tipos[t.id].etiqueta}
                </ChipFiltro>
              ))}
            </div>
          )}

          <div ref={lineaRef} className="relative mt-10">
            <span className="absolute bottom-0 left-[0.4rem] top-1 w-[3px] rounded-full bg-mrc-blue/10 sm:left-[7.4rem]" />
            <span
              className="mrc-linea-progreso absolute bottom-0 left-[0.4rem] top-1 w-[3px] rounded-full bg-gradient-to-b from-mrc-blue to-mrc-blue-light sm:left-[7.4rem]"
              style={{ transform: `scaleY(${progreso})` }}
            />
            <div key={tipo} className="space-y-12">
              {porAnio.map(([anio, lista]) => (
                <GrupoAnio key={anio} anio={anio} lista={lista} profesor={profesor} />
              ))}
            </div>
          </div>

          {filtradas.length > limite && (
            <div className="mt-10 pl-8 sm:pl-36">
              <button
                type="button"
                onClick={() => setLimite((l) => l + POR_PAGINA)}
                className="btn-reveal inline-flex items-center gap-2 rounded-xl border-2 border-mrc-blue px-6 py-3 text-sm font-bold uppercase tracking-wide text-mrc-blue transition-colors hover:bg-mrc-blue hover:text-white"
              >
                {llenar(tx.ciencia.verMas, { n: filtradas.length - limite })}
              </button>
            </div>
          )}

          <p className="mt-12 max-w-2xl text-xs leading-relaxed text-mrc-gray">
            {llenar(tx.ciencia.fuente, {
              fuente: CIENCIA_FUENTE,
              fecha: fechaLarga(CIENCIA_ACTUALIZADO, locale),
              nombre: profesor.nombre.split(' ')[0],
            })}
          </p>
        </section>
      )}

      {publicaciones.length === 0 && (
        <p className="mt-10 text-mrc-gray">
          {tx.ciencia.soloPerfiles}
        </p>
      )}
    </div>
  );
}

function GrupoAnio({ anio, lista, profesor }: { anio: number; lista: Publicacion[]; profesor: Profesor }) {
  const [ref, visible] = useEnVista<HTMLElement>();
  const { t: tx } = useT();
  return (
    <section ref={ref} className={`relative ${visible ? 'is-visible' : ''}`} aria-label={llenar(tx.ciencia.anio, { anio })}>
      <h4 className="mrc-revelar mb-4 pl-8 text-3xl font-black tabular-nums tracking-tight text-mrc-blue/15 sm:absolute sm:left-0 sm:top-0 sm:mb-0 sm:w-24 sm:pl-0 sm:text-right sm:text-5xl sm:text-mrc-blue/20">
        {anio}
      </h4>
      <ol className="space-y-3">
        {lista.map((p, i) => {
          const color = acento(tipoPublicacion(p.tipo).acento);
          const enlace = enlacePublicacion(p);
          const Cont = enlace ? 'a' : 'div';
          return (
            <li key={p.id} className="mrc-revelar relative pl-8 sm:pl-36" style={{ '--i': i } as CSSProperties}>
              <span
                className="mrc-latido absolute left-0 top-5 h-[0.95rem] w-[0.95rem] rounded-full border-[3px] border-white sm:left-[7rem]"
                style={{ backgroundColor: color.pleno, '--i': i } as CSSProperties}
              />
              <Cont
                {...(enlace ? { href: enlace, target: '_blank', rel: 'noopener noreferrer' } : {})}
                className="group relative block overflow-hidden rounded-2xl border border-mrc-blue/10 bg-white px-5 py-4 transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:border-mrc-blue/25 hover:shadow-brand sm:px-6"
              >
                <span
                  className="absolute inset-y-0 left-0 w-1 origin-top scale-y-50 transition-transform duration-500 group-hover:scale-y-100"
                  style={{ backgroundColor: color.pleno }}
                />
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <ChipTipo tipo={p.tipo} />
                  {p.abierto && (
                    <span className="inline-flex items-center gap-1 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-mrc-orange-deep">
                      <LockOpen className="h-3 w-3" /> {tx.ciencia.accesoAbierto}
                    </span>
                  )}
                </span>
                <span className="mt-2 flex items-start justify-between gap-4 text-base font-black leading-snug tracking-tight text-mrc-blue-deep sm:text-lg">
                  <span>{p.titulo}</span>
                  {enlace && (
                    <ArrowUpRight className="mt-1 h-5 w-5 shrink-0 text-mrc-blue/40 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-mrc-orange" />
                  )}
                </span>
                {p.revista && <span className="mt-1 block text-sm italic text-mrc-blue">{p.revista}</span>}
                {p.autores.length > 0 && (
                  <span className="mt-2 block text-xs leading-relaxed text-mrc-gray">
                    <Autores autores={p.autores} profesores={[profesor]} />
                  </span>
                )}
              </Cont>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
