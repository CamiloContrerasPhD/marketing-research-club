import { useLayoutEffect, useRef, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { llenar, useT } from '@/lib/idioma';

export interface Pestana<T extends string> {
  id: T;
  nombre: string;
  /** Texto de ayuda al pasar el cursor. */
  desc?: string;
  /** 'pronto' la muestra deshabilitada con "Próximamente"; 'oculto' la quita. */
  estado?: string;
  Icono: LucideIcon;
}

/**
 * Pestañas con la barra tricolor de la marca deslizándose bajo la activa.
 * Las usan el perfil (Al mercado / Ciencia) y la página general de
 * profesores, para que las dos se recorran igual.
 */
export function Pestanas<T extends string>({
  pestanas,
  actual,
  alCambiar,
  etiqueta,
}: {
  pestanas: Pestana<T>[];
  actual: T;
  alCambiar: (id: T) => void;
  etiqueta: string;
}) {
  const { t } = useT();
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [barra, setBarra] = useState({ x: 0, w: 0 });

  useLayoutEffect(() => {
    const medir = () => {
      const b = refs.current[actual];
      if (b) setBarra({ x: b.offsetLeft, w: b.offsetWidth });
    };
    medir();
    window.addEventListener('resize', medir);
    return () => window.removeEventListener('resize', medir);
  }, [actual]);

  const visibles = pestanas.filter((x) => x.estado !== 'oculto');

  return (
    <div className="mx-auto max-w-5xl px-5 sm:px-6">
      <div role="tablist" aria-label={etiqueta} className="relative flex gap-3 overflow-x-auto no-scrollbar sm:gap-8">
        {visibles.map(({ id, nombre, desc, estado, Icono }) => {
          const pronto = estado === 'pronto';
          const sel = actual === id;
          return (
            <button
              key={id}
              ref={(el) => {
                refs.current[id] = el;
              }}
              id={`pestana-${id}`}
              data-seguimiento={`pestana-${id}`}
              role="tab"
              type="button"
              aria-selected={sel}
              aria-controls={`panel-${id}`}
              aria-disabled={pronto || undefined}
              disabled={pronto}
              title={pronto ? llenar(t.pestanas.proximamenteTitulo, { nombre }) : desc}
              onClick={() => alCambiar(id)}
              className={`group flex items-center gap-2 whitespace-nowrap py-4 pr-1 text-left transition-colors sm:gap-2.5 sm:py-5 sm:pr-2 ${
                sel ? 'text-mrc-blue-deep' : pronto ? 'cursor-not-allowed text-mrc-gray/60' : 'text-mrc-gray hover:text-mrc-blue'
              }`}
            >
              <Icono className={`h-4 w-4 sm:h-5 sm:w-5 ${sel ? 'text-mrc-blue' : ''}`} />
              <span className="text-[0.8rem] font-black uppercase tracking-wide sm:text-lg">{nombre}</span>
              {pronto && (
                <span className="rounded-full bg-mrc-paper-alt px-2 py-0.5 text-[0.58rem] font-bold uppercase tracking-[0.12em] text-mrc-blue/70">
                  <span className="sm:hidden">{t.pestanas.pronto}</span>
                  <span className="hidden sm:inline">{t.pestanas.proximamente}</span>
                </span>
              )}
            </button>
          );
        })}
        <span
          aria-hidden="true"
          className="mrc-rule mrc-indicador absolute -bottom-px left-0 h-[4px]"
          style={{ width: barra.w, transform: `translateX(${barra.x}px)` }}
        />
      </div>
    </div>
  );
}
