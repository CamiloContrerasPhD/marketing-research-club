import { useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import { PROFESORES, TEMAS, profesor as buscarProfesor, tema as buscarTema } from '@/data/al-mercado';
import {
  TIPOS_PUBLICACION,
  cienciaDe,
  cienciaDelArea,
  enlacePublicacion,
  tipoPublicacion,
  type PublicacionArea,
  type TipoPublicacion,
} from '@/data/ciencia';
import { useEnVista, useProgresoScroll } from '@/lib/movimiento';
import { ChipFiltro, Retrato } from '@/components/al-mercado/piezas';
import { acento } from '@/components/al-mercado/estilos';
import { Autores, ChipTipo } from './PanelCiencia';
import { llenar, useT } from '@/lib/idioma';

const POR_PAGINA = 6;
/** Temas visibles antes de "más temas": primero van los compartidos. */
const TEMAS_INICIALES = 5;
/** Años que muestra el pulso: los últimos quince con producción. */
const ANIOS_PULSO = 15;

/** Profesores con publicaciones y la producción del Área sin repetidos. */
const CON_CIENCIA = PROFESORES.filter((p) => cienciaDe(p).publicaciones.length > 0);
const OBRAS = cienciaDelArea(CON_CIENCIA);

/** Temas de quienes publican, primero los que comparten varios profesores. */
const MAPA_TEMAS = TEMAS.map((t) => ({
  tema: t,
  profesores: CON_CIENCIA.filter((p) => p.temas.includes(t.id)),
}))
  .filter((x) => x.profesores.length > 0)
  .sort((a, b) => b.profesores.length - a.profesores.length);

const profesoresDe = (o: PublicacionArea) => o.profesores.map((s) => buscarProfesor(s)!).filter(Boolean);

/** Cifra del héroe de /profesores. */
export const TOTAL_PUBLICACIONES_AREA = OBRAS.length;

/** Fila de filtros: se desliza de lado en el celular y se acomoda en escritorio. */
function Fila({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div
      className="-mx-5 flex items-center gap-2 overflow-x-auto px-5 pb-1 no-scrollbar sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
      role="group"
      aria-label={etiqueta}
    >
      {children}
    </div>
  );
}

/**
 * Pestaña Ciencia de la página general de profesores. Sigue la forma de la
 * línea de tiempo de Al mercado: filtros arriba (tipo, profesor, tema y año)
 * y, pegada a ellos, la lista por año, sin repetir las obras en conjunto.
 */
export function CienciaArea() {
  const { t: tx } = useT();
  const [tipo, setTipo] = useState<TipoPublicacion | ''>('');
  const [anio, setAnio] = useState(0);
  const [temaSel, setTemaSel] = useState('');
  const [profs, setProfs] = useState<string[]>([]);
  const [limite, setLimite] = useState(POR_PAGINA);
  const [todosTemas, setTodosTemas] = useState(false);

  const cambiar = (fn: () => void) => {
    fn();
    setLimite(POR_PAGINA);
  };
  const elegirTema = (id: string) =>
    cambiar(() => {
      const nuevo = temaSel === id ? '' : id;
      setTemaSel(nuevo);
      setProfs(nuevo ? MAPA_TEMAS.find((x) => x.tema.id === nuevo)!.profesores.map((p) => p.slug) : []);
    });
  const elegirProfesor = (slug: string) =>
    cambiar(() => {
      setTemaSel('');
      setProfs(profs.length === 1 && profs[0] === slug ? [] : [slug]);
    });
  const limpiar = () =>
    cambiar(() => {
      setTipo('');
      setAnio(0);
      setTemaSel('');
      setProfs([]);
    });

  /** El pulso responde al profesor o tema elegido; tipo y año solo lo resaltan. */
  const deProfesores = useMemo(
    () => (profs.length ? OBRAS.filter((o) => o.profesores.some((s) => profs.includes(s))) : OBRAS),
    [profs],
  );
  const filtradas = useMemo(
    () => deProfesores.filter((o) => (!tipo || o.tipo === tipo) && (!anio || o.anio === anio)),
    [deProfesores, tipo, anio],
  );

  const tiposPresentes = TIPOS_PUBLICACION.filter((t) => OBRAS.some((o) => o.tipo === t.id));
  const hayFiltros = Boolean(tipo || anio || profs.length);
  const temaActivo = temaSel ? buscarTema(temaSel) : undefined;

  if (!OBRAS.length) return null;

  return (
    <div>
      <p className="max-w-2xl text-base leading-relaxed text-mrc-gray sm:text-lg">
        {tx.ciencia.descripcionArea}
      </p>

      {/* Filtros */}
      <div className="mt-8 flex flex-col gap-3">
        <Fila etiqueta={tx.ciencia.filtroTipo}>
          <ChipFiltro activo={!tipo} onClick={() => cambiar(() => setTipo(''))}>
            {tx.ciencia.todo}
          </ChipFiltro>
          {tiposPresentes.map((t) => (
            <ChipFiltro key={t.id} activo={tipo === t.id} onClick={() => cambiar(() => setTipo(tipo === t.id ? '' : t.id))}>
              <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: acento(t.acento).pleno }} />
              {tx.ciencia.tipos[t.id].etiqueta}
            </ChipFiltro>
          ))}
        </Fila>

        <Fila etiqueta={tx.ciencia.filtroProfesor}>
          {CON_CIENCIA.map((p) => {
            const activo = profs.includes(p.slug);
            return (
              <button
                key={p.slug}
                type="button"
                onClick={() => elegirProfesor(p.slug)}
                aria-pressed={activo}
                className={`flex shrink-0 items-center gap-2 rounded-full border py-1 pl-1 pr-3.5 text-xs font-bold transition-all duration-300 ${
                  activo
                    ? 'border-mrc-blue bg-mrc-blue text-white shadow-brand'
                    : 'border-mrc-blue/15 bg-white text-mrc-blue-deep hover:border-mrc-blue/50'
                } ${profs.length && !activo ? 'opacity-50' : ''}`}
              >
                <Retrato profesor={p} className="h-7 w-7" redondeo="rounded-full" marco={false} />
                {p.nombre.split(' ')[0]}
              </button>
            );
          })}
        </Fila>

        <Fila etiqueta={tx.ciencia.filtroTema}>
          {(todosTemas ? MAPA_TEMAS : MAPA_TEMAS.slice(0, TEMAS_INICIALES).concat(MAPA_TEMAS.filter((x, i) => i >= TEMAS_INICIALES && x.tema.id === temaSel))).map(({ tema, profesores }) => {
            const sel = temaSel === tema.id;
            return (
              <button
                key={tema.id}
                type="button"
                onClick={() => elegirTema(tema.id)}
                aria-pressed={sel}
                title={profesores.map((p) => p.nombre).join(', ')}
                className={`flex shrink-0 items-center gap-2 rounded-full py-1 pl-3 pr-1 text-xs font-semibold transition-all duration-300 ${
                  sel
                    ? 'bg-mrc-yellow text-mrc-blue-deep'
                    : 'bg-mrc-paper-alt text-mrc-blue hover:bg-mrc-blue-mist/60'
                } ${temaSel && !sel ? 'opacity-50' : ''}`}
              >
                {tema.etiqueta}
                <span className="flex -space-x-1.5">
                  {profesores.map((p) => (
                    <span key={p.slug} className={`rounded-full ring-2 ${sel ? 'ring-mrc-yellow' : 'ring-mrc-paper-alt'}`}>
                      <Retrato profesor={p} className="h-5 w-5" redondeo="rounded-full" marco={false} />
                    </span>
                  ))}
                </span>
              </button>
            );
          })}
          {MAPA_TEMAS.length > TEMAS_INICIALES && (
            <button
              type="button"
              onClick={() => setTodosTemas((v) => !v)}
              aria-expanded={todosTemas}
              className="shrink-0 rounded-full px-3 py-1.5 text-xs font-bold text-mrc-blue underline-offset-4 transition-colors hover:text-mrc-orange hover:underline"
            >
              {todosTemas ? tx.ciencia.menosTemas : llenar(tx.ciencia.masTemas, { n: MAPA_TEMAS.length - TEMAS_INICIALES })}
            </button>
          )}
        </Fila>
      </div>

      <Pulso obras={deProfesores} tipo={tipo} anio={anio} alElegir={(a) => cambiar(() => setAnio(a))} />

      {/* Resultado */}
      <div className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-mrc-blue">
          {filtradas.length} {filtradas.length === 1 ? tx.ciencia.unaPublicacion : tx.ciencia.variasPublicaciones}
        </p>
        {temaActivo && <Quitar onClick={() => elegirTema(temaActivo.id)}>{temaActivo.etiqueta}</Quitar>}
        {!temaActivo && profs.length === 1 && (
          <Quitar onClick={() => elegirProfesor(profs[0])}>{buscarProfesor(profs[0])?.nombre}</Quitar>
        )}
        {tipo && <Quitar onClick={() => cambiar(() => setTipo(''))}>{tx.ciencia.tipos[tipo].etiqueta}</Quitar>}
        {anio > 0 && <Quitar onClick={() => cambiar(() => setAnio(0))}>{anio}</Quitar>}
        {hayFiltros && (
          <button
            type="button"
            onClick={limpiar}
            className="text-xs font-bold uppercase tracking-wide text-mrc-gray underline-offset-4 transition-colors hover:text-mrc-orange hover:underline"
          >
            {tx.ciencia.limpiar}
          </button>
        )}
      </div>

      <Lista obras={filtradas} limite={limite} clave={`${tipo}|${anio}|${profs.join(',')}`} />

      {filtradas.length > limite && (
        <div className="mt-10 pl-8 sm:pl-36">
          <button
            type="button"
            onClick={() => setLimite((l) => l + POR_PAGINA * 2)}
            className="btn-reveal inline-flex items-center gap-2 rounded-xl border-2 border-mrc-blue px-6 py-3 text-sm font-bold uppercase tracking-wide text-mrc-blue transition-colors hover:bg-mrc-blue hover:text-white"
          >
            {llenar(tx.ciencia.verMas, { n: filtradas.length - limite })}
          </button>
        </div>
      )}
    </div>
  );
}

/** Píldora de filtro activo que se quita con un toque. */
function Quitar({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  const { t: tx } = useT();
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-full bg-mrc-yellow px-3 py-1 text-xs font-bold uppercase tracking-wide text-mrc-blue-deep transition-colors hover:bg-mrc-yellow-deep"
    >
      {children}
      <X className="h-3.5 w-3.5" aria-label={tx.ciencia.quitarFiltro} />
    </button>
  );
}

/**
 * Pulso: columnas por año apiladas por tipo de publicación, justo encima de
 * la lista. Crecen al entrar en pantalla; tocar una columna filtra ese año.
 */
function Pulso({
  obras,
  tipo,
  anio,
  alElegir,
}: {
  obras: PublicacionArea[];
  tipo: TipoPublicacion | '';
  anio: number;
  alElegir: (anio: number) => void;
}) {
  const [ref, visible] = useEnVista<HTMLDivElement>();
  const { t: tx } = useT();
  const fin = Math.max(...OBRAS.map((o) => o.anio));
  const inicio = Math.max(Math.min(...OBRAS.map((o) => o.anio)), fin - ANIOS_PULSO + 1);
  const anios = Array.from({ length: fin - inicio + 1 }, (_, i) => inicio + i);
  const columnas = anios.map((a) => {
    const delAnio = obras.filter((o) => o.anio === a);
    return {
      anio: a,
      total: delAnio.length,
      partes: TIPOS_PUBLICACION.map((t) => ({ t, n: delAnio.filter((o) => o.tipo === t.id).length })).filter((x) => x.n),
    };
  });
  const max = Math.max(1, ...columnas.map((c) => c.total));
  const ALTO = 90;

  return (
    <div ref={ref} className="mt-8" role="group" aria-label={tx.ciencia.pulso}>
      <div className="flex items-end gap-1 sm:gap-2">
        {columnas.map((c, i) => {
          const sel = anio === c.anio;
          const alto = (c.total / max) * ALTO;
          return (
            <button
              key={c.anio}
              type="button"
              disabled={!c.total}
              onClick={() => alElegir(sel ? 0 : c.anio)}
              aria-pressed={sel}
              aria-label={llenar(tx.ciencia.pulsoAnio, { anio: c.anio, n: c.total })}
              className="group flex min-w-0 flex-1 flex-col items-center disabled:cursor-default"
            >
              <span className="relative flex w-full items-end" style={{ height: ALTO + 18 }}>
                <span
                  className={`absolute inset-x-0 text-center text-[0.65rem] font-black tabular-nums transition-opacity duration-300 ${
                    sel ? 'text-mrc-orange-deep opacity-100' : 'text-mrc-blue-deep opacity-0 group-hover:opacity-100'
                  }`}
                  style={{ bottom: alto + 3 }}
                >
                  {c.total || ''}
                </span>
                <span
                  className={`flex w-full origin-bottom flex-col-reverse gap-px overflow-hidden rounded-t-[5px] transition-[transform,opacity] duration-700 ease-out motion-reduce:transition-none ${
                    sel ? 'ring-2 ring-mrc-orange ring-offset-2 ring-offset-white' : ''
                  }`}
                  style={{
                    height: alto,
                    transform: visible ? 'scaleY(1)' : 'scaleY(0)',
                    transitionDelay: `${i * 40}ms`,
                    opacity: anio && !sel ? 0.3 : 1,
                  }}
                >
                  {c.partes.map(({ t, n }) => (
                    <span
                      key={t.id}
                      className="transition-opacity duration-300"
                      style={{
                        flex: `${n} 1 0`,
                        backgroundColor: acento(t.acento).pleno,
                        opacity: tipo && tipo !== t.id ? 0.15 : 1,
                      }}
                    />
                  ))}
                </span>
              </span>
              <span
                className={`mt-1.5 text-[0.6rem] font-bold tabular-nums sm:text-[0.68rem] ${
                  sel ? 'text-mrc-orange-deep' : 'text-mrc-gray group-hover:text-mrc-blue'
                }`}
              >
                <span className="sm:hidden">’{String(c.anio).slice(2)}</span>
                <span className="hidden sm:inline">{c.anio}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Lista por año, con los profesores de cada obra. */
function Lista({ obras, limite, clave }: { obras: PublicacionArea[]; limite: number; clave: string }) {
  const [lineaRef, progreso] = useProgresoScroll<HTMLDivElement>();
  const { t: tx } = useT();
  const porAnio = useMemo(() => {
    const grupos = new Map<number, PublicacionArea[]>();
    obras.slice(0, limite).forEach((o) => grupos.set(o.anio, [...(grupos.get(o.anio) ?? []), o]));
    return [...grupos.entries()];
  }, [obras, limite]);

  return (
    <div ref={lineaRef} className="relative mt-6">
      <span className="absolute bottom-0 left-[0.4rem] top-1 w-[3px] rounded-full bg-mrc-blue/10 sm:left-[7.4rem]" />
      <span
        className="mrc-linea-progreso absolute bottom-0 left-[0.4rem] top-1 w-[3px] rounded-full bg-gradient-to-b from-mrc-blue to-mrc-blue-light sm:left-[7.4rem]"
        style={{ transform: `scaleY(${progreso})` }}
      />
      {obras.length === 0 && <p className="pl-8 text-mrc-gray sm:pl-36">{tx.ciencia.sinResultados}</p>}
      <div key={clave} className="space-y-12">
        {porAnio.map(([anio, lista]) => (
          <GrupoAnio key={anio} anio={anio} lista={lista} />
        ))}
      </div>
    </div>
  );
}

function GrupoAnio({ anio, lista }: { anio: number; lista: PublicacionArea[] }) {
  const [ref, visible] = useEnVista<HTMLElement>();
  const { t: tx } = useT();
  return (
    <section ref={ref} className={`relative ${visible ? 'is-visible' : ''}`} aria-label={llenar(tx.ciencia.anio, { anio })}>
      <h4 className="mrc-revelar mb-4 pl-8 text-3xl font-black tabular-nums tracking-tight text-mrc-blue/15 sm:absolute sm:left-0 sm:top-0 sm:mb-0 sm:w-24 sm:pl-0 sm:text-right sm:text-5xl sm:text-mrc-blue/20">
        {anio}
      </h4>
      <ol className="space-y-3">
        {lista.map((o, i) => {
          const color = acento(tipoPublicacion(o.tipo).acento);
          const enlace = enlacePublicacion(o);
          const Cont = enlace ? 'a' : 'div';
          const profesores = profesoresDe(o);
          return (
            <li key={o.id} className="mrc-revelar relative pl-8 sm:pl-36" style={{ '--i': i } as CSSProperties}>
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
                <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                  <ChipTipo tipo={o.tipo} />
                  <span className="flex items-center gap-2">
                    <span className="flex -space-x-1.5">
                      {profesores.map((p) => (
                        <span key={p.slug} title={p.nombre} className="rounded-full ring-2 ring-white">
                          <Retrato profesor={p} className="h-6 w-6" redondeo="rounded-full" marco={false} />
                        </span>
                      ))}
                    </span>
                    <span className="text-xs font-bold text-mrc-blue-deep">
                      {profesores.map((p) => p.nombre.split(' ')[0]).join(` ${tx.ciencia.y} `)}
                    </span>
                  </span>
                </span>
                <span className="mt-2 flex items-start justify-between gap-4 text-base font-black leading-snug tracking-tight text-mrc-blue-deep sm:text-lg">
                  <span>{o.titulo}</span>
                  {enlace && (
                    <ArrowUpRight className="mt-1 h-5 w-5 shrink-0 text-mrc-blue/40 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-mrc-orange" />
                  )}
                </span>
                {o.revista && <span className="mt-1 block text-sm italic text-mrc-blue">{o.revista}</span>}
                {o.autores.length > 0 && (
                  <span className="mt-2 block text-xs leading-relaxed text-mrc-gray">
                    <Autores autores={o.autores} profesores={profesores} />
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
