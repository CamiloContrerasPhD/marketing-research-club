import { useEffect, useState, type MouseEvent } from 'react';
import { X } from 'lucide-react';
import { href, useRuta } from '@/lib/rutas';
import {
  INGLES_ACTIVO,
  analizarRuta,
  cambiarIdioma,
  guardarPreferencia,
  leerPreferencia,
  localizar,
  traductor,
  useT,
  type Idioma,
} from '@/lib/idioma';

/* ------------------------------------------------------------ banderas */

/** Colombia: amarillo (mitad), azul y rojo. Proporción 3:2. */
function BanderaCO({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 3 2" className={className} aria-hidden="true" preserveAspectRatio="none">
      <rect width="3" height="1" fill="#FCD116" />
      <rect y="1" width="3" height="0.5" fill="#003893" />
      <rect y="1.5" width="3" height="0.5" fill="#CE1126" />
    </svg>
  );
}

/** Estados Unidos: 13 franjas y el cantón con estrellas. Proporción 19:10. */
function BanderaUS({ className = '' }: { className?: string }) {
  const franja = 10 / 13;
  const estrellas: [number, number][] = [];
  for (let fila = 0; fila < 9; fila++) {
    const pares = fila % 2 === 0;
    for (let col = 0; col < (pares ? 6 : 5); col++) {
      estrellas.push([(pares ? 0.633 : 1.267) + col * 1.267, 0.538 + fila * 0.538]);
    }
  }
  return (
    <svg viewBox="0 0 19 10" className={className} aria-hidden="true" preserveAspectRatio="none">
      <rect width="19" height="10" fill="#FFFFFF" />
      {Array.from({ length: 7 }, (_, i) => (
        <rect key={i} y={i * 2 * franja} width="19" height={franja} fill="#B22234" />
      ))}
      <rect width="7.6" height={franja * 7} fill="#3C3B6E" />
      {estrellas.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="0.2" fill="#FFFFFF" />
      ))}
    </svg>
  );
}

export function Bandera({ idioma, className = 'h-3.5 w-5' }: { idioma: Idioma; className?: string }) {
  const B = idioma === 'en' ? BanderaUS : BanderaCO;
  return (
    <span className={`inline-block shrink-0 overflow-hidden rounded-[3px] ring-1 ring-black/15 ${className}`}>
      <B className="block h-full w-full" />
    </span>
  );
}

/* ------------------------------------------------------------ selector */

const CODIGO: Record<Idioma, string> = { es: 'ES', en: 'EN' };

/** Enlace a la misma página en otro idioma: funciona con clic derecho y sin JavaScript. */
function useEnlaceIdioma() {
  const { idioma, canonica } = analizarRuta(useRuta());
  const otro: Idioma = idioma === 'es' ? 'en' : 'es';
  return {
    otro,
    url: href(localizar(canonica, otro)),
    ir: (e: MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      cambiarIdioma(otro);
    },
  };
}

/**
 * Cambio de idioma: un solo botón con la bandera del idioma al que se pasa
 * (en español se ve la de Estados Unidos; en inglés, la de Colombia). Ocupa
 * el espacio de un icono y no obliga a leer cuál de dos opciones está activa.
 * - "encabezado": bandera y código (EN / ES), en la barra superior.
 * - "pie": bandera y nombre del idioma (English / Español).
 */
export function SelectorIdioma({
  variante,
  sobreOscuro = false,
}: {
  variante: 'encabezado' | 'pie';
  sobreOscuro?: boolean;
}) {
  const { otro, url, ir } = useEnlaceIdioma();
  if (!INGLES_ACTIVO) return null;
  // El nombre del enlace va en el idioma de destino, como su atributo lang.
  const T = traductor(otro).t.idioma;
  const lang = otro === 'en' ? 'en-US' : 'es-CO';
  const pie = variante === 'pie';

  return (
    <a
      href={url}
      onClick={ir}
      hrefLang={lang}
      lang={lang}
      title={T.ver}
      aria-label={T.ver}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg font-black tracking-wide transition-colors ${
        pie ? 'px-3 py-2 text-sm font-bold' : 'h-10 min-w-10 justify-center px-2 text-xs'
      } ${
        sobreOscuro
          ? 'text-white/85 ring-1 ring-white/20 hover:bg-white/10 hover:text-white'
          : 'text-mrc-blue-deep ring-1 ring-mrc-blue/15 hover:bg-mrc-paper-alt'
      }`}
    >
      <Bandera idioma={otro} className={pie ? 'h-4 w-6' : 'h-3.5 w-5'} />
      {/* En el celular basta la bandera: el código no cabe junto a los logos y el menú. */}
      {pie ? T[otro] : <span className="hidden sm:inline">{CODIGO[otro]}</span>}
    </a>
  );
}

/* --------------------------------------------------------------- aviso */

/**
 * Primera visita: si el navegador está en el otro idioma, ofrece cambiar una
 * sola vez, en el idioma del visitante. No redirige por su cuenta: un enlace
 * compartido siempre abre en el idioma de su dirección.
 */
export function AvisoIdioma() {
  const { idioma } = useT();
  const [sugerido, setSugerido] = useState<Idioma | null>(null);

  useEffect(() => {
    if (!INGLES_ACTIVO || leerPreferencia()) return;
    const base = (navigator.languages?.[0] ?? navigator.language ?? '').slice(0, 2).toLowerCase();
    if ((base === 'en' || base === 'es') && base !== idioma) setSugerido(base);
  }, [idioma]);

  if (!sugerido || sugerido === idioma) return null;
  const T = traductor(sugerido).t.idioma;
  const decidir = (cambiar: boolean) => {
    setSugerido(null);
    if (cambiar) cambiarIdioma(sugerido);
    else guardarPreferencia(idioma);
  };

  return (
    <div
      role="dialog"
      aria-label={T.grupo}
      lang={sugerido === 'en' ? 'en-US' : 'es-CO'}
      className="fixed inset-x-3 top-[76px] z-[150] mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-white p-3 pl-4 shadow-[0_18px_40px_-14px_rgba(9,22,61,0.45)] ring-1 ring-mrc-blue/15 sm:inset-x-auto sm:right-6"
    >
      <Bandera idioma={sugerido} className="h-5 w-7" />
      <p className="min-w-0 flex-1 text-sm font-bold text-mrc-blue-deep">{T.aviso}</p>
      <button
        type="button"
        onClick={() => decidir(true)}
        className="shrink-0 rounded-lg bg-mrc-blue px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-mrc-blue-deep"
      >
        {T.si}
      </button>
      <button
        type="button"
        onClick={() => decidir(false)}
        aria-label={T.no}
        title={T.no}
        className="shrink-0 rounded-lg p-2 text-mrc-gray transition-colors hover:bg-mrc-paper-alt hover:text-mrc-blue-deep"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
