import type { CSSProperties } from 'react';
import { ArrowRight } from 'lucide-react';
import { aparicionesDe, tema, type Profesor } from '@/data/al-mercado';
import { Enlace } from '@/components/Enlace';
import { SITIO } from '@/config/sitio';
import { Huella, Retrato } from './piezas';
import { useT } from '@/lib/idioma';

/** Tarjeta del directorio: retrato, temas y huella "Al mercado". */
export function TarjetaProfesor({ profesor, i = 0 }: { profesor: Profesor; i?: number }) {
  const lista = aparicionesDe(profesor.slug);
  const tr = useT();

  return (
    <li className="mrc-revelar" style={{ '--i': i } as CSSProperties}>
      <Enlace
        to={`/profesores/${profesor.slug}`}
        className="group flex h-full flex-col rounded-2xl border border-mrc-blue/10 bg-white p-6 transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-mrc-blue/25 hover:shadow-brand sm:p-7"
      >
        <div className="flex items-start gap-5">
          <Retrato profesor={profesor} className="h-24 w-24 sm:h-28 sm:w-28" />
          <div className="min-w-0 pt-1">
            <h3 className="text-xl font-black leading-tight tracking-tight text-mrc-blue-deep sm:text-2xl">
              {profesor.nombre}
            </h3>
            <p className="mt-1.5 text-xs font-bold uppercase leading-snug tracking-[0.12em] text-mrc-gray">
              {tr.cargo(profesor)}
            </p>
          </div>
        </div>

        <p className="mt-5 text-[0.95rem] leading-relaxed text-mrc-ink/80">{tr.frase(profesor)}</p>

        <ul className="mt-4 flex flex-wrap gap-1.5">
          {profesor.temas.map((t) => (
            <li
              key={t}
              className="rounded-full bg-mrc-paper-alt px-2.5 py-1 text-[0.68rem] font-semibold text-mrc-blue"
            >
              {tema(t)?.etiqueta}
            </li>
          ))}
        </ul>

        <div className="mt-auto pt-6">
          {lista.length > 0 && SITIO.secciones.alMercado === 'activo' && (
            <>
              <Huella apariciones={lista} leyenda={false} alto="h-2" />
            </>
          )}
          <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-mrc-blue transition-colors group-hover:text-mrc-orange">
            {tr.t.profesores.verPerfil}
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1.5" />
          </span>
        </div>
      </Enlace>
    </li>
  );
}
