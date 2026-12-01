import { useEffect, useRef, useState } from "react";
import {
  ChevronRight,
  FlaskConical,
  Megaphone,
  MousePointerClick,
  Users,
  type LucideIcon,
} from "lucide-react";
import { SITIO } from "@/config/sitio";
import { HeroInterno, TitularCinetico } from "@/components/HeroInterno";
import { LineaDeTiempo } from "@/components/al-mercado/LineaDeTiempo";
import { TarjetaProfesor } from "@/components/al-mercado/TarjetaProfesor";
import {
  CienciaArea,
  TOTAL_PUBLICACIONES_AREA,
} from "@/components/ciencia/CienciaArea";
import { Cifra, Cintillo, Huella } from "@/components/al-mercado/piezas";
import { ComitesEditoriales } from "@/components/ComitesEditoriales";
import { APARICIONES, PROFESORES, medios } from "@/data/al-mercado";
import { prefiereMenosMovimiento, useEnVista } from "@/lib/movimiento";
import { useMetaPagina } from "@/lib/rutas";
import { llenar, useT } from "@/lib/idioma";

type Vista = "directorio" | "mercado" | "ciencia";

/**
 * /profesores — directorio y, en pestañas como las del perfil, los lados
 * Al mercado y Ciencia de todo el Área. Una barra fija bajo el encabezado
 * muestra dónde se está y salta entre las tres partes.
 */
export default function Profesores() {
  const { t } = useT();
  const P = t.profesores;
  const desde = SITIO.profesores.desde;
  useMetaPagina(P.titulo, `${P.lema}. ${P.descripcion}`);
  const [refGrilla, grillaVisible] = useEnVista<HTMLUListElement>();
  const alMercado = SITIO.secciones.alMercado === "activo";
  const ciencia = SITIO.secciones.ciencia === "activo";
  const [pestana, setPestana] = useState<"mercado" | "ciencia">(
    alMercado ? "mercado" : "ciencia",
  );
  const [enPanel, setEnPanel] = useState(false);
  const refDirectorio = useRef<HTMLElement>(null);
  const refPanel = useRef<HTMLElement>(null);
  const refBarra = useRef<HTMLElement>(null);

  // La barra marca "Profesores" hasta que el panel de pestañas llega arriba.
  useEffect(() => {
    const revisar = () => {
      const top = refPanel.current?.getBoundingClientRect().top ?? Infinity;
      setEnPanel(top < window.innerHeight * 0.45);
    };
    revisar();
    window.addEventListener("scroll", revisar, { passive: true });
    return () => window.removeEventListener("scroll", revisar);
  }, []);

  const ir = (id: Vista) => {
    if (id !== "directorio") setPestana(id);
    // Se calcula el destino bajo el encabezado y la barra, que son fijos.
    requestAnimationFrame(() => {
      const destino =
        id === "directorio" ? refDirectorio.current : refPanel.current;
      const b = refBarra.current;
      // Altura que ocupan encabezado y barra ya pegados arriba.
      const barra = b
        ? parseFloat(getComputedStyle(b).top) + b.offsetHeight
        : 0;
      if (!destino) return;
      const y = destino.getBoundingClientRect().top + window.scrollY - barra;
      window.scrollTo({
        top: y,
        behavior: prefiereMenosMovimiento() ? "auto" : "smooth",
      });
    });
  };
  const hayPestanas = alMercado || ciencia;

  return (
    <>
      <HeroInterno
        pie={alMercado ? <Cintillo apariciones={APARICIONES} /> : undefined}
      >
        <p className="animate-fade-in text-[0.7rem] font-bold uppercase tracking-[0.28em] text-mrc-yellow sm:text-xs">
          {P.titulo} · {t.sitio.area}
        </p>
        <TitularCinetico
          palabras={P.lema.split(" ")}
          resaltar={P.lema.split(" ").length - 1}
          className="mt-5 max-w-4xl text-[2.6rem] font-black leading-[0.98] tracking-tight text-white sm:text-6xl lg:text-7xl"
        />
        <p className="animate-fade-in-up mt-6 max-w-2xl text-base font-medium text-white/75 [animation-delay:0.5s] sm:text-xl">
          {P.descripcion}
        </p>

        {(ciencia || alMercado) && (
          <div className="mt-12 flex flex-wrap gap-x-14 gap-y-8">
            {ciencia && (
              <Cifra
                valor={TOTAL_PUBLICACIONES_AREA}
                etiqueta={P.cifraPublicaciones}
              />
            )}
            {alMercado && (
              <Cifra
                valor={medios(APARICIONES).length}
                etiqueta={llenar(P.cifraMedios, { anio: desde.slice(0, 4) })}
                i={1}
              />
            )}
          </div>
        )}
      </HeroInterno>

      {/* Barra de la página: dónde estoy y a dónde salto */}
      {hayPestanas && (
        <nav
          ref={refBarra}
          aria-label={P.barraAria}
          className="pointer-events-none sticky top-[63px] z-[90] -mb-[118px] px-3 pt-4 sm:top-[68px] sm:-mb-[126px] sm:px-6"
        >
          <BarraSecciones
            actual={enPanel ? pestana : "directorio"}
            alCambiar={ir}
            secciones={[
              {
                id: "directorio",
                nombre: P.titulo,
                cifra: PROFESORES.length,
                nota: P.notaPerfiles,
                Icono: Users,
              },
              ...(alMercado
                ? [
                    {
                      id: "mercado" as const,
                      nombre: P.nombrePractica,
                      cifra: APARICIONES.length,
                      nota: P.notaApariciones,
                      Icono: Megaphone,
                    },
                  ]
                : []),
              ...(ciencia
                ? [
                    {
                      id: "ciencia" as const,
                      nombre: P.nombreCiencia,
                      cifra: TOTAL_PUBLICACIONES_AREA,
                      nota: P.notaPublicaciones,
                      Icono: FlaskConical,
                    },
                  ]
                : []),
            ]}
          />
        </nav>
      )}

      {/* Directorio */}
      <section
        ref={refDirectorio}
        data-seccion="directorio"
        className="bg-mrc-paper-alt pb-16 pt-40 sm:pb-24 sm:pt-48"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-mrc-blue">
            {P.quienesSon}
          </p>
          <h2 className="mt-3 text-[2rem] font-black leading-tight tracking-tight text-mrc-blue-deep sm:text-4xl">
            {P.tituloDirectorio}
          </h2>
          <div className="mrc-rule mt-5" />
          <ul
            ref={refGrilla}
            className={`mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-3 ${grillaVisible ? "is-visible" : ""}`}
          >
            {PROFESORES.map((p, i) => (
              <TarjetaProfesor key={p.slug} profesor={p} i={i} />
            ))}
          </ul>
        </div>
      </section>

      {/* Cargos editoriales en revistas */}
      {ciencia && <ComitesEditoriales />}

      {/* Al mercado y Ciencia de todo el Área, en pestañas */}
      {hayPestanas && (
        <section
          ref={refPanel}
          data-seccion="explora-area"
          className="bg-white pb-14 pt-10 sm:pb-20 sm:pt-12"
        >
          <div className="mx-auto max-w-5xl px-5 sm:px-6">
            {pestana === "mercado" && alMercado && (
              <div
                role="tabpanel"
                id="panel-mercado"
                aria-labelledby="pestana-mercado"
              >
                <EncabezadoPanel
                  antetitulo={P.nombrePractica}
                  titulo={P.tituloMercado}
                />
                <p className="mt-6 max-w-2xl text-base leading-relaxed text-mrc-gray sm:text-lg">
                  {P.descripcionPractica} {P.filtraMercado}
                </p>
                <div className="mt-8 max-w-2xl">
                  <Huella apariciones={APARICIONES} />
                </div>
                <div className="mt-12">
                  <LineaDeTiempo apariciones={APARICIONES} conProfesor />
                </div>
              </div>
            )}
            {pestana === "ciencia" && ciencia && (
              <div
                role="tabpanel"
                id="panel-ciencia"
                aria-labelledby="pestana-ciencia"
              >
                <EncabezadoPanel
                  antetitulo={P.nombreCiencia}
                  titulo={P.tituloCiencia}
                />
                <div className="mt-6">
                  <CienciaArea />
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </>
  );
}

/** Antetítulo, título y línea de marca al inicio de cada pestaña del panel. */
function EncabezadoPanel({
  antetitulo,
  titulo,
}: {
  antetitulo: string;
  titulo: string;
}) {
  return (
    <>
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-mrc-blue">
        {antetitulo}
      </p>
      <h2 className="mt-3 text-[2rem] font-black leading-tight tracking-tight text-mrc-blue-deep sm:text-4xl">
        {titulo}
      </h2>
      <div className="mrc-rule mt-5" />
    </>
  );
}

/**
 * Selector fijo de /profesores. Es una pieza flotante (tarjeta blanca con
 * sombra, separada del encabezado) para que se lea como control de la
 * página y no como parte del menú del sitio. La parte activa va en azul de
 * marca con la línea tricolor; cada parte dice cuánto contenido tiene.
 */
function BarraSecciones({
  secciones,
  actual,
  alCambiar,
}: {
  secciones: {
    id: Vista;
    nombre: string;
    cifra: number;
    nota: string;
    Icono: LucideIcon;
  }[];
  actual: Vista;
  alCambiar: (id: Vista) => void;
}) {
  const { t } = useT();
  const indice = Math.max(
    0,
    secciones.findIndex((s) => s.id === actual),
  );
  return (
    <div data-seccion="barra-explora" className="pointer-events-auto mx-auto max-w-3xl rounded-2xl bg-white p-1.5 shadow-[0_18px_40px_-14px_rgba(9,22,61,0.45)] ring-1 ring-mrc-blue/15">
      <p className="flex items-center justify-center gap-2 px-2 pb-2 pt-1 text-xs font-black uppercase tracking-[0.1em] text-mrc-blue-deep sm:text-sm">
        <MousePointerClick
          className="h-4 w-4 shrink-0 text-mrc-orange sm:h-5 sm:w-5"
          aria-hidden="true"
        />
        <span>
          {t.profesores.barraExplora}{" "}
          <span className="text-mrc-orange">{t.profesores.barraToca}</span>
        </span>
      </p>
      <div
        role="tablist"
        aria-label={t.profesores.barraGrupo}
        className="relative grid rounded-xl bg-mrc-paper-alt p-1"
        style={{
          gridTemplateColumns: `repeat(${secciones.length}, minmax(0, 1fr))`,
        }}
      >
        <span
          aria-hidden="true"
          className="absolute bottom-1 left-1 top-1 overflow-hidden rounded-lg bg-mrc-blue-deep shadow-md transition-transform duration-500 ease-out motion-reduce:transition-none"
          style={{
            width: `calc((100% - 0.5rem) / ${secciones.length})`,
            transform: `translateX(${indice * 100}%)`,
          }}
        >
          <span className="absolute inset-x-0 bottom-0 flex h-[3px]">
            <span className="flex-1 bg-mrc-blue-light" />
            <span className="flex-1 bg-mrc-orange" />
            <span className="flex-1 bg-mrc-yellow" />
          </span>
        </span>
        {secciones.map(({ id, nombre, cifra, nota, Icono }) => {
          const sel = id === actual;
          return (
            <button
              key={id}
              id={`pestana-${id}`}
              data-seguimiento={`pestana-${id}`}
              role="tab"
              type="button"
              aria-selected={sel}
              aria-controls={id === "directorio" ? undefined : `panel-${id}`}
              onClick={() => alCambiar(id)}
              className={`group relative z-10 flex min-w-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-2 transition-colors sm:flex-row sm:gap-2.5 sm:py-3 ${
                sel ? "text-white" : "text-mrc-blue-deep hover:bg-white"
              }`}
            >
              <span className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                <Icono
                  className={`h-4 w-4 shrink-0 sm:h-5 sm:w-5 ${sel ? "text-mrc-yellow" : "text-mrc-blue"}`}
                />
                <span className="truncate text-[0.72rem] font-black uppercase tracking-wide underline-offset-4 group-hover:underline sm:text-base">
                  {nombre}
                </span>
                {!sel && (
                  <ChevronRight
                    className="hidden h-4 w-4 shrink-0 text-mrc-blue/40 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-mrc-orange sm:block"
                    aria-hidden="true"
                  />
                )}
              </span>
              <span
                className={`text-[0.62rem] font-bold tabular-nums sm:rounded-full sm:px-2 sm:py-0.5 sm:text-xs ${
                  sel
                    ? "text-white/75 sm:bg-mrc-yellow sm:text-mrc-blue-deep"
                    : "text-mrc-gray sm:bg-white sm:text-mrc-blue"
                }`}
              >
                {cifra}
                <span className="sm:hidden"> {nota}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
