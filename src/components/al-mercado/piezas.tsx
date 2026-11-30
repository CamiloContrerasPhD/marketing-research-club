/**
 * Piezas visuales reutilizables de la sección Profesores / Al mercado.
 *
 * Los colores de acento se leen como variables CSS (--mrc-*), que salen de
 * src/config/marca.json: si cambia la paleta, estas piezas cambian solas.
 */
import { useState, type CSSProperties, type ReactNode } from 'react';
import {
  Award,
  GraduationCap,
  Mic,
  Newspaper,
  PenLine,
  Presentation,
  Radio,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { Isotipo } from '@/components/brand/Isotipo';
import { llenar, useT } from '@/lib/idioma';
import {
  conteoPorCategoria,
  iniciales,
  medios,
  type Aparicion,
  type Categoria,
  type Profesor,
} from '@/data/al-mercado';
import { useConteo, useEnVista } from '@/lib/movimiento';
import { recurso } from '@/lib/rutas';
import { AMARILLOS, acento } from './estilos';

/* ------------------------------------------------------------- iconos */

/**
 * Iconos disponibles para las categorías (campo "icono" en
 * categorias-al-mercado.json). Para usar uno nuevo de lucide.dev,
 * se importa arriba y se agrega a esta lista.
 */
const ICONOS: Record<string, LucideIcon> = {
  PenLine,
  Newspaper,
  Mic,
  Presentation,
  Users,
  GraduationCap,
  Radio,
  Award,
};

export function IconoCategoria({ categoria, className }: { categoria: Categoria; className?: string }) {
  const Icono = ICONOS[categoria.icono] ?? Newspaper;
  return <Icono className={className} aria-hidden="true" />;
}

/* ------------------------------------------------------------- chips de categoría */

/** Etiqueta de categoría con icono. */
export function ChipCategoria({ categoria, oscuro = false }: { categoria: Categoria; oscuro?: boolean }) {
  const c = acento(categoria.acento);
  const tr = useT();
  const estilo: CSSProperties = oscuro
    ? { color: AMARILLOS.includes(categoria.acento) ? c.pleno : 'white', backgroundColor: 'rgb(255 255 255 / 0.08)' }
    : { color: c.tinta, backgroundColor: c.suave };
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-[0.14em]"
      style={estilo}
    >
      <IconoCategoria categoria={categoria} className="h-3.5 w-3.5" />
      {tr.categoria(categoria).singular}
    </span>
  );
}

/* ------------------------------------------------------------- retrato */

/**
 * Foto del profesor con las caras isométricas del isotipo detrás, que se
 * abren al pasar el cursor. Si no hay foto o no carga, monograma de marca.
 */
export function Retrato({
  profesor,
  className = 'h-28 w-28',
  redondeo = 'rounded-2xl',
  prioridad = false,
  marco = true,
}: {
  profesor: Profesor;
  className?: string;
  redondeo?: string;
  prioridad?: boolean;
  /** Caras isométricas detrás de la foto. Se apaga en avatares pequeños. */
  marco?: boolean;
}) {
  const [fallo, setFallo] = useState(false);
  const { t } = useT();
  const src = profesor.foto
    ? /^https?:/.test(profesor.foto)
      ? profesor.foto
      : recurso(profesor.foto)
    : '';

  return (
    <span className={`${marco ? 'mrc-retrato' : ''} block shrink-0 ${redondeo} ${className}`}>
      <span className={`relative block h-full w-full overflow-hidden bg-mrc-blue-deep ${redondeo}`}>
        {src && !fallo ? (
          <img
            src={src}
            alt={llenar(t.perfil.retrato, { nombre: profesor.nombre })}
            loading={prioridad ? 'eager' : 'lazy'}
            decoding="async"
            onError={() => setFallo(true)}
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <span className="relative flex h-full w-full items-center justify-center [container-type:size]" aria-label={profesor.nombre}>
            <span className="mrc-iso-grid absolute inset-0 opacity-80" />
            <Isotipo variant="blanco" className="absolute -bottom-2 -right-2 h-2/3 w-auto opacity-10" />
            <span className="relative text-[34cqmin] font-black leading-none tracking-tight text-white">
              {iniciales(profesor.nombre)}
            </span>
          </span>
        )}
      </span>
    </span>
  );
}

/* ------------------------------------------------------------- cifras */

/** Número que cuenta hasta su valor al entrar en pantalla. */
export function Cifra({
  valor,
  etiqueta,
  oscuro = true,
  i = 0,
}: {
  valor: number;
  etiqueta: string;
  oscuro?: boolean;
  i?: number;
}) {
  const [ref, visible] = useEnVista<HTMLDivElement>();
  const n = useConteo(valor, visible);
  return (
    <div ref={ref} className={visible ? 'is-visible' : ''}>
      <div className="mrc-revelar" style={{ '--i': i } as CSSProperties}>
        <p
          className={`text-4xl font-black tabular-nums leading-none tracking-tight sm:text-5xl ${
            oscuro ? 'text-mrc-yellow' : 'text-mrc-blue'
          }`}
        >
          {n}
        </p>
        <p
          className={`mt-2 text-[0.7rem] font-bold uppercase tracking-[0.18em] ${
            oscuro ? 'text-white/60' : 'text-mrc-gray'
          }`}
        >
          {etiqueta}
        </p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- cintillo */

/**
 * Cintillo tipo tablero de bolsa: los medios donde aparecen los profesores,
 * con su número de apariciones, desfilando como cotizaciones. Se detiene al
 * pasar el cursor; con "reducir movimiento" se muestra como lista quieta.
 */
export function Cintillo({
  apariciones,
  etiqueta,
  tono = 'azul',
}: {
  apariciones: Aparicion[];
  etiqueta?: string;
  tono?: 'azul' | 'claro';
}) {
  const { t } = useT();
  const lista = medios(apariciones);
  if (!lista.length) return null;
  const azul = tono === 'azul';
  const items = (duplicado: boolean) =>
    lista.map((m) => (
      <li
        key={`${duplicado ? 'b' : 'a'}-${m.nombre}`}
        aria-hidden={duplicado || undefined}
        className="flex shrink-0 items-center gap-2 px-5"
      >
        <span
          className={`text-sm font-bold uppercase tracking-[0.12em] ${azul ? 'text-white' : 'text-mrc-blue-deep'}`}
        >
          {m.nombre}
        </span>
        <span className="flex items-center gap-0.5 text-sm font-black tabular-nums text-mrc-yellow">
          <span className="text-[0.6rem]">▲</span>
          {m.total}
        </span>
        <span className={`ml-3 h-1 w-1 rounded-full ${azul ? 'bg-white/25' : 'bg-mrc-blue/20'}`} />
      </li>
    ));

  return (
    <div
      className={`flex items-stretch overflow-hidden ${
        azul ? 'bg-mrc-blue-ink' : 'border-y border-mrc-blue/10 bg-white'
      }`}
    >
      <p className="relative z-10 flex shrink-0 items-center gap-2 bg-mrc-yellow px-4 text-[0.68rem] font-black uppercase tracking-[0.2em] text-mrc-blue-deep sm:px-5">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-mrc-orange opacity-60 motion-reduce:hidden" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-mrc-orange" />
        </span>
        {etiqueta ?? t.mercado.cintillo}
      </p>
      <div
        className="mrc-cintillo min-w-0 flex-1 py-3"
        tabIndex={0}
        aria-label={llenar(t.mercado.medios, { lista: lista.map((m) => `${m.nombre}, ${m.total}`).join('; ') })}
      >
        <ul
          className="mrc-cintillo-pista"
          style={{ '--duracion': `${Math.max(24, lista.length * 4)}s` } as CSSProperties}
        >
          {items(false)}
          {items(true)}
        </ul>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- huella */

/**
 * Huella: proporción de cada tipo de aparición, en una barra segmentada que
 * crece al entrar en pantalla. Con leyenda opcional, que también filtra.
 */
export function Huella({
  apariciones,
  leyenda = true,
  oscuro = false,
  activa,
  alElegir,
  alto = 'h-3',
}: {
  apariciones: Aparicion[];
  leyenda?: boolean;
  oscuro?: boolean;
  activa?: string;
  alElegir?: (id: string) => void;
  alto?: string;
}) {
  const [ref, visible] = useEnVista<HTMLDivElement>();
  const tr = useT();
  const conteo = conteoPorCategoria(apariciones).map((x) => ({ ...x, categoria: tr.categoria(x.categoria) }));
  const total = apariciones.length || 1;

  return (
    <div ref={ref} className={visible ? 'is-visible' : ''}>
      <div
        className={`flex w-full gap-[3px] overflow-hidden rounded-full ${alto} ${oscuro ? 'bg-white/10' : 'bg-mrc-paper-alt'}`}
        role="img"
        aria-label={llenar(tr.t.mercado.proporcion, { lista: conteo.map((x) => x.categoria.etiqueta).join(', ') })}
      >
        {conteo.map((x, i) => (
          <span
            key={x.categoria.id}
            className="mrc-huella-segmento h-full first:rounded-l-full last:rounded-r-full"
            style={
              {
                width: `${(x.total / total) * 100}%`,
                backgroundColor: acento(x.categoria.acento).pleno,
                opacity: activa && activa !== x.categoria.id ? 0.25 : 1,
                '--i': i,
              } as CSSProperties
            }
          />
        ))}
      </div>

      {leyenda && (
        <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2">
          {conteo.map((x) => {
            const sel = activa === x.categoria.id;
            const contenido = (
              <>
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-sm"
                  style={{ backgroundColor: acento(x.categoria.acento).pleno }}
                />
                <span>{x.categoria.etiqueta}</span>
              </>
            );
            const clase = `flex items-center gap-2 text-xs font-semibold ${
              oscuro ? 'text-white/70' : 'text-mrc-gray'
            }`;
            return (
              <li key={x.categoria.id}>
                {alElegir ? (
                  <button
                    type="button"
                    onClick={() => alElegir(sel ? '' : x.categoria.id)}
                    aria-pressed={sel}
                    className={`${clase} rounded-md px-1 py-0.5 transition-colors hover:text-mrc-blue ${
                      sel ? 'underline decoration-mrc-yellow decoration-[3px] underline-offset-4' : ''
                    }`}
                  >
                    {contenido}
                  </button>
                ) : (
                  <span className={clase}>{contenido}</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/* ------------------------------------------------------------- chips */

/** Botón de filtro con estado presionado. */
export function ChipFiltro({
  activo,
  onClick,
  children,
  oscuro = false,
}: {
  activo: boolean;
  onClick: () => void;
  children: ReactNode;
  oscuro?: boolean;
}) {
  const base =
    'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide transition-all duration-300';
  const estilo = oscuro
    ? activo
      ? 'border-mrc-yellow bg-mrc-yellow text-mrc-blue-deep'
      : 'border-white/20 text-white/75 hover:border-white/60 hover:text-white'
    : activo
      ? 'border-mrc-blue bg-mrc-blue text-white shadow-brand'
      : 'border-mrc-blue/15 bg-white text-mrc-blue hover:border-mrc-blue/50';
  return (
    <button type="button" onClick={onClick} aria-pressed={activo} className={`${base} ${estilo}`}>
      {children}
    </button>
  );
}
