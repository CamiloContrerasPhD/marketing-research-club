import { useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ArrowRight, FlaskConical, Megaphone } from 'lucide-react';
import { SITIO } from '@/config/sitio';
import { HeroInterno } from '@/components/HeroInterno';
import { LineaDeTiempo } from '@/components/al-mercado/LineaDeTiempo';
import { Cifra, Cintillo, Huella, Retrato } from '@/components/al-mercado/piezas';
import { ICONOS_ENLACE } from '@/components/al-mercado/estilos';
import { PROFESORES, aparicionesDe, medios, profesor as buscar, tema as buscarTema } from '@/data/al-mercado';
import { Enlace } from '@/components/Enlace';
import { useMetaPagina } from '@/lib/rutas';
import { useT } from '@/lib/idioma';
import NoEncontrada from '@/pages/NoEncontrada';
import { PanelCiencia } from '@/components/ciencia/PanelCiencia';
import { tieneCiencia } from '@/data/ciencia';
import { Pestanas } from '@/components/Pestanas';

type Pestana = 'mercado' | 'ciencia';

/** /profesores/<slug> — perfil con sus dos lados: Al mercado y Ciencia. */
export default function PerfilProfesor({ slug }: { slug: string }) {
  const p = buscar(slug);
  const tr = useT();
  const { t } = tr;
  useMetaPagina(p?.nombre, p ? `${tr.cargo(p)}. ${tr.frase(p)}` : undefined);
  const [pestana, setPestana] = useState<Pestana>('mercado');
  const [tema, setTema] = useState('');
  const panelRef = useRef<HTMLDivElement>(null);

  if (!p) return <NoEncontrada />;

  const S = SITIO.secciones;
  const P = t.profesores;
  // Sin publicaciones ni perfiles científicos, la pestaña Ciencia no aparece.
  const estadoCiencia = S.ciencia === 'activo' && !tieneCiencia(p) ? 'oculto' : S.ciencia;
  const lista = aparicionesDe(p.slug);
  const indice = PROFESORES.findIndex((x) => x.slug === p.slug);
  const anterior = PROFESORES[(indice - 1 + PROFESORES.length) % PROFESORES.length];
  const siguiente = PROFESORES[(indice + 1) % PROFESORES.length];
  const enlaces = Object.entries({ ...p.enlaces, ...(p.perfilFacultad ? { facultad: p.perfilFacultad } : {}) });

  // El puente: un tema elegido arriba filtra la línea de tiempo y lleva a ella.
  const elegirTema = (id: string) => {
    setTema((t) => (t === id ? '' : id));
    setPestana('mercado');
    requestAnimationFrame(() => panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  return (
    <>
      <HeroInterno compacto pie={S.alMercado === 'activo' && lista.length ? <Cintillo apariciones={lista} /> : undefined}>
        <Enlace
          to="/profesores"
          className="animate-fade-in inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-white/60 transition-colors hover:text-mrc-yellow"
        >
          <ArrowLeft className="h-4 w-4" /> {P.titulo}
        </Enlace>

        <div className="mt-8 flex flex-col gap-8 sm:flex-row sm:items-end sm:gap-10">
          <div className="animate-fade-in-up">
            <Retrato profesor={p} className="h-40 w-40 sm:h-52 sm:w-52" prioridad />
          </div>
          <div className="min-w-0 flex-1">
            <p className="animate-fade-in text-[0.7rem] font-bold uppercase tracking-[0.24em] text-mrc-yellow sm:text-xs">
              {tr.cargo(p)}
            </p>
            <h1 className="mt-3 text-[2.4rem] font-black leading-[0.98] tracking-tight text-white sm:text-6xl">
              {p.nombre.split(' ').map((w, i) => (
                <span key={i}>
                  <span className="mrc-palabra pb-[0.06em]">
                    <span style={{ '--i': i } as CSSProperties}>{w}</span>
                  </span>{' '}
                </span>
              ))}
            </h1>
            <p className="animate-fade-in-up mt-4 max-w-2xl text-base font-medium text-white/75 [animation-delay:0.35s] sm:text-lg">
              {tr.frase(p)}
            </p>
          </div>
        </div>

        {/* Temas: el puente entre Al mercado y Ciencia */}
        <div className="animate-fade-in-up mt-8 flex flex-wrap gap-2 [animation-delay:0.5s]" role="group" aria-label={t.perfil.temas}>
          {p.temas.map((t) => {
            const activo = tema === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => elegirTema(t)}
                aria-pressed={activo}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide transition-all duration-300 ${
                  activo
                    ? 'border-mrc-yellow bg-mrc-yellow text-mrc-blue-deep'
                    : 'border-white/25 text-white/85 hover:border-mrc-yellow hover:text-mrc-yellow'
                }`}
              >
                {buscarTema(t)?.etiqueta}
              </button>
            );
          })}
        </div>

        {enlaces.length > 0 && (
          <ul className="animate-fade-in mt-6 flex flex-wrap gap-2 [animation-delay:0.6s]">
            {enlaces.map(([clave, url]) => {
              const info = ICONOS_ENLACE[clave];
              if (!info) return null;
              const Icono = info.icono;
              const nombre = clave === 'web' ? t.perfil.web : clave === 'facultad' ? t.perfil.perfilFacultad : info.nombre;
              return (
                <li key={clave}>
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={nombre}
                    className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/15 px-3 text-xs font-semibold text-white/75 transition-colors hover:border-white hover:bg-white hover:text-mrc-blue-deep"
                  >
                    <Icono className="h-4 w-4" />
                    <span className="hidden sm:inline">{nombre}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        )}
      </HeroInterno>

      {/* Pestañas */}
      <div ref={panelRef} data-seccion="perfil-pestanas" className="scroll-mt-20 border-b border-mrc-blue/10 bg-white">
        <Pestanas
          etiqueta={t.perfil.lados}
          actual={pestana}
          alCambiar={setPestana}
          pestanas={[
            { id: 'mercado', nombre: P.nombrePractica, desc: P.descripcionPractica, estado: S.alMercado, Icono: Megaphone },
            { id: 'ciencia', nombre: P.nombreCiencia, desc: P.descripcionCiencia, estado: estadoCiencia, Icono: FlaskConical },
          ]}
        />
      </div>

      <section data-seccion="perfil-contenido" className="bg-white py-14 sm:py-20">
        <div className="mx-auto max-w-5xl px-5 sm:px-6">
          {pestana === 'mercado' && S.alMercado === 'activo' && (
            <div role="tabpanel" id="panel-mercado" aria-labelledby="pestana-mercado">
              {lista.length ? (
                <>
                  <div className="grid gap-10 lg:grid-cols-[auto_1fr] lg:items-end lg:gap-16">
                    <Cifra valor={medios(lista).length} etiqueta={t.perfil.cifraMedios} oscuro={false} />
                    <Huella apariciones={lista} />
                  </div>
                  <div className="mt-14">
                    <LineaDeTiempo apariciones={lista} tema={tema} alCambiarTema={setTema} />
                  </div>
                </>
              ) : (
                <p className="text-mrc-gray">{t.perfil.sinMedios}</p>
              )}
            </div>
          )}

          {pestana === 'ciencia' && estadoCiencia === 'activo' && (
            <div role="tabpanel" id="panel-ciencia" aria-labelledby="pestana-ciencia">
              <PanelCiencia profesor={p} />
            </div>
          )}
        </div>
      </section>

      {/* Siguiente / anterior */}
      {PROFESORES.length > 1 && (
        <nav aria-label={t.perfil.otros} className="border-t border-mrc-blue/10 bg-mrc-paper-alt">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-5 py-8 sm:px-6">
            {[
              { p: anterior, id: 'anterior', etiqueta: t.perfil.anterior, Icono: ArrowLeft, lado: 'justify-start' },
              { p: siguiente, id: 'siguiente', etiqueta: t.perfil.siguiente, Icono: ArrowRight, lado: 'justify-end text-right' },
            ].map(({ p: otro, id, etiqueta, Icono, lado }) => (
              <Enlace
                key={id}
                to={`/profesores/${otro.slug}`}
                className={`group flex items-center gap-4 ${lado}`}
              >
                {id === 'anterior' && <Icono className="h-5 w-5 shrink-0 text-mrc-blue transition-transform group-hover:-translate-x-1" />}
                <Retrato profesor={otro} className="hidden h-12 w-12 sm:block" redondeo="rounded-xl" marco={false} />
                <span>
                  <span className="block text-[0.65rem] font-bold uppercase tracking-[0.18em] text-mrc-gray">{etiqueta}</span>
                  <span className="block font-black leading-tight text-mrc-blue-deep group-hover:text-mrc-blue">{otro.nombre}</span>
                </span>
                {id === 'siguiente' && <Icono className="h-5 w-5 shrink-0 text-mrc-blue transition-transform group-hover:translate-x-1" />}
              </Enlace>
            ))}
          </div>
        </nav>
      )}
    </>
  );
}
