import { useMemo, useState, type CSSProperties } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import {
  CATEGORIAS,
  PROFESORES,
  categoria as buscarCategoria,
  fechaLegible,
  profesor as buscarProfesor,
  tema as buscarTema,
  type Aparicion,
} from '@/data/al-mercado';
import { useEnVista, useProgresoScroll } from '@/lib/movimiento';
import { ChipCategoria, ChipFiltro, IconoCategoria, Retrato } from './piezas';
import { acento } from './estilos';
import { llenar, useT } from '@/lib/idioma';

const POR_PAGINA = 12;

/**
 * Línea de tiempo "Al mercado": apariciones agrupadas por año, con filtros
 * por tipo, por profesor (en la vista de todo el Área) y por tema.
 *
 * El tema puede venir de afuera (`tema` + `alCambiarTema`): así los chips de
 * tema del perfil filtran esta lista, que es el "puente" entre los dos lados.
 */
export function LineaDeTiempo({
  apariciones,
  conProfesor = false,
  tema = '',
  alCambiarTema,
}: {
  apariciones: Aparicion[];
  conProfesor?: boolean;
  tema?: string;
  alCambiarTema?: (id: string) => void;
}) {
  const [cat, setCat] = useState('');
  const [prof, setProf] = useState('');
  const [limite, setLimite] = useState(POR_PAGINA);
  const [lineaRef, progreso] = useProgresoScroll<HTMLDivElement>();
  const tr = useT();
  const { t } = tr;

  const filtradas = useMemo(
    () =>
      apariciones.filter(
        (a) =>
          (!cat || a.categoria === cat) &&
          (!prof || a.profesor === prof) &&
          (!tema || a.temas.includes(tema)),
      ),
    [apariciones, cat, prof, tema],
  );

  const visibles = filtradas.slice(0, limite);
  const porAnio = useMemo(() => {
    const grupos = new Map<string, Aparicion[]>();
    visibles.forEach((a) => {
      const anio = a.fecha.slice(0, 4);
      grupos.set(anio, [...(grupos.get(anio) ?? []), a]);
    });
    return [...grupos.entries()];
  }, [visibles]);

  const categoriasPresentes = CATEGORIAS.filter((c) => apariciones.some((a) => a.categoria === c.id)).map(tr.categoria);
  const clave = `${cat}|${prof}|${tema}`;
  const temaActivo = tema ? buscarTema(tema) : undefined;

  const cambiar = (fn: () => void) => {
    fn();
    setLimite(POR_PAGINA);
  };

  return (
    <div>
      {/* Filtros */}
      <div className="flex flex-col gap-4">
        <div
          className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 no-scrollbar sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
          role="group"
          aria-label={t.mercado.filtroTipo}
        >
          <ChipFiltro activo={!cat} onClick={() => cambiar(() => setCat(''))}>
            {t.mercado.todo}
          </ChipFiltro>
          {categoriasPresentes.map((c) => (
            <ChipFiltro key={c.id} activo={cat === c.id} onClick={() => cambiar(() => setCat(cat === c.id ? '' : c.id))}>
              <IconoCategoria categoria={c} className="h-3.5 w-3.5" />
              {c.etiqueta}
            </ChipFiltro>
          ))}
        </div>

        {conProfesor && (
          <div
            className="-mx-5 flex items-center gap-2 overflow-x-auto px-5 pb-1 no-scrollbar sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
            role="group"
            aria-label={t.mercado.filtroProfesor}
          >
            {PROFESORES.map((p) => (
              <button
                key={p.slug}
                type="button"
                onClick={() => cambiar(() => setProf(prof === p.slug ? '' : p.slug))}
                aria-pressed={prof === p.slug}
                className={`group flex shrink-0 items-center gap-2 rounded-full border py-1 pl-1 pr-3.5 text-xs font-bold transition-all duration-300 ${
                  prof === p.slug
                    ? 'border-mrc-blue bg-mrc-blue text-white shadow-brand'
                    : 'border-mrc-blue/15 bg-white text-mrc-blue-deep hover:border-mrc-blue/50'
                } ${prof && prof !== p.slug ? 'opacity-50' : ''}`}
              >
                <Retrato profesor={p} className="h-7 w-7" redondeo="rounded-full" marco={false} />
                {p.nombre.split(' ')[0]}
              </button>
            ))}
          </div>
        )}

        {temaActivo && (
          <p className="flex items-center gap-2 text-sm text-mrc-gray">
            {t.mercado.tema}
            <button
              type="button"
              onClick={() => alCambiarTema?.('')}
              className="inline-flex items-center gap-1.5 rounded-full bg-mrc-yellow px-3 py-1 text-xs font-bold uppercase tracking-wide text-mrc-blue-deep transition-colors hover:bg-mrc-yellow-deep"
            >
              {temaActivo.etiqueta}
              <X className="h-3.5 w-3.5" aria-label={t.mercado.quitarTema} />
            </button>
          </p>
        )}
      </div>

      {/* Línea */}
      <div ref={lineaRef} className="relative mt-10">
        <span className="absolute bottom-0 left-[0.4rem] top-1 w-[3px] rounded-full bg-mrc-blue/10 sm:left-[7.4rem]" />
        <span
          className="mrc-linea-progreso absolute bottom-0 left-[0.4rem] top-1 w-[3px] rounded-full bg-gradient-to-b from-mrc-blue to-mrc-blue-light sm:left-[7.4rem]"
          style={{ transform: `scaleY(${progreso})` }}
        />

        {filtradas.length === 0 && (
          <p className="pl-8 text-mrc-gray sm:pl-36">{t.mercado.sinResultados}</p>
        )}

        <div key={clave} className="space-y-12">
          {porAnio.map(([anio, lista], g) => (
            <GrupoAnio key={anio} anio={anio} lista={lista} conProfesor={conProfesor} desfase={g} />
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
            {llenar(t.mercado.verMas, { n: filtradas.length - limite })}
          </button>
        </div>
      )}
    </div>
  );
}

function GrupoAnio({
  anio,
  lista,
  conProfesor,
  desfase,
}: {
  anio: string;
  lista: Aparicion[];
  conProfesor: boolean;
  desfase: number;
}) {
  const [ref, visible] = useEnVista<HTMLElement>();
  const { t } = useT();
  return (
    <section ref={ref} className={`relative ${visible ? 'is-visible' : ''}`} aria-label={llenar(t.mercado.anio, { anio })}>
      <h3
        className="mrc-revelar mb-4 pl-8 text-3xl font-black tabular-nums tracking-tight text-mrc-blue/15 sm:absolute sm:left-0 sm:top-0 sm:mb-0 sm:w-24 sm:pl-0 sm:text-right sm:text-5xl sm:text-mrc-blue/20"
        style={{ '--i': desfase } as CSSProperties}
      >
        {anio}
      </h3>
      <ol className="space-y-4">
        {lista.map((a, i) => (
          <Item key={a.id} a={a} i={i} conProfesor={conProfesor} />
        ))}
      </ol>
    </section>
  );
}

function Item({ a, i, conProfesor }: { a: Aparicion; i: number; conProfesor: boolean }) {
  const tr = useT();
  const cat = tr.categoria(buscarCategoria(a.categoria)!);
  const prof = buscarProfesor(a.profesor)!;
  const color = acento(cat.acento);
  const Contenedor = a.url ? 'a' : 'div';

  return (
    <li className="mrc-revelar relative pl-8 sm:pl-36" style={{ '--i': i } as CSSProperties}>
      {/* Punto sobre la línea */}
      <span
        className="mrc-latido absolute left-0 top-6 h-[0.95rem] w-[0.95rem] rounded-full border-[3px] border-white sm:left-[7rem]"
        style={{ backgroundColor: color.pleno, '--i': i } as CSSProperties}
      />
      <Contenedor
          {...(a.url ? { href: a.url, target: '_blank', rel: 'noopener noreferrer' } : {})}
          className="group relative block overflow-hidden rounded-2xl border border-mrc-blue/10 bg-white p-5 transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:border-mrc-blue/25 hover:shadow-brand sm:p-6"
        >
          {/* Filete de color de la categoría, crece al pasar el cursor */}
          <span
            className="absolute inset-y-0 left-0 w-1 origin-top scale-y-50 transition-transform duration-500 group-hover:scale-y-100"
            style={{ backgroundColor: color.pleno }}
          />
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <ChipCategoria categoria={cat} />
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-mrc-gray">{tr.texto(fechaLegible(a, tr.locale))}</span>
            {/* En inglés, se avisa que la pieza enlazada está en español. */}
            {tr.t.mercado.enEspanol && (
              <span className="rounded-full border border-mrc-blue/15 px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-[0.12em] text-mrc-gray">
                {tr.t.mercado.enEspanol}
              </span>
            )}
          </div>

          <p className="mt-3 text-[0.72rem] font-bold uppercase tracking-[0.14em] text-mrc-blue">
            {a.medio}
            {a.seccion && <span className="font-semibold normal-case tracking-normal text-mrc-gray"> · {a.seccion}</span>}
          </p>
          <h4 className="mt-1.5 flex items-start justify-between gap-4 text-lg font-black leading-snug tracking-tight text-mrc-blue-deep sm:text-xl">
            <span>{a.titulo}</span>
            {a.url && (
              <ArrowUpRight className="mt-1 h-5 w-5 shrink-0 text-mrc-blue/40 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-mrc-orange" />
            )}
          </h4>
          {a.tema && <p className="mt-2 text-sm leading-relaxed text-mrc-gray first-letter:uppercase">{a.tema}</p>}

          {(conProfesor || a.temas.length > 0) && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {conProfesor && (
                <span className="mr-1 flex items-center gap-2 text-xs font-bold text-mrc-blue-deep">
                  <Retrato profesor={prof} className="h-6 w-6" redondeo="rounded-full" marco={false} />
                  {prof.nombre}
                </span>
              )}
              {a.temas.map((t) => (
                <span
                  key={t}
                  className="rounded-full bg-mrc-paper-alt px-2.5 py-0.5 text-[0.68rem] font-semibold text-mrc-blue"
                >
                  {buscarTema(t)?.etiqueta}
                </span>
              ))}
            </div>
          )}
      </Contenedor>
    </li>
  );
}
