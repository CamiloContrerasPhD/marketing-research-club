import type { CSSProperties } from 'react';
import { ArrowRight } from 'lucide-react';
import { SITIO } from '@/config/sitio';
import { APARICIONES, PROFESORES, medios } from '@/data/al-mercado';
import { useEnVista } from '@/lib/movimiento';
import { Enlace } from '@/components/Enlace';
import { Cintillo, Retrato } from './piezas';
import { useT } from '@/lib/idioma';

/**
 * Bloque del inicio que lleva a /profesores. Los retratos entran escalonados
 * en diagonal, como las caras del isotipo, y el cintillo muestra los medios.
 */
export function TeaserProfesores() {
  const [ref, visible] = useEnVista<HTMLElement>();
  const { t, llenar } = useT();
  const P = t.profesores;
  // Se subraya el final del lema ("mercado" / "market") cuando aparece al cierre.
  const resaltado = P.lema.endsWith(P.lemaResaltado) ? P.lemaResaltado : '';
  const antes = P.lema.slice(0, P.lema.length - resaltado.length);

  return (
    <section
      ref={ref}
      id="profesores"
      data-seccion="profesores-teaser"
      className={`relative overflow-hidden bg-white ${visible ? 'is-visible' : ''}`}
    >
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
        <div className="mrc-revelar">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-mrc-blue">{P.titulo}</p>
          <h2 className="mt-3 text-[2rem] font-black leading-tight tracking-tight text-mrc-blue-deep sm:text-4xl md:text-5xl">
            {resaltado ? (
              <>
                {antes}
                <span className={visible ? 'mrc-subrayado-vivo' : ''}>{resaltado}</span>
              </>
            ) : (
              P.lema
            )}
          </h2>
          <div className="mrc-rule mt-5" />
          <p className="mt-6 max-w-xl text-base leading-relaxed text-mrc-gray sm:text-lg">{P.descripcion}</p>
          <p className="mt-5 text-sm font-bold uppercase tracking-[0.16em] text-mrc-blue-deep">
            <span className="text-2xl font-black text-mrc-orange">{medios(APARICIONES).length}</span>{' '}
            {llenar(P.cifraMedios, { anio: SITIO.profesores.desde.slice(0, 4) })}
          </p>
          <Enlace
            to="/profesores"
            className="btn-reveal mt-8 inline-flex items-center gap-2 rounded-xl bg-mrc-blue px-7 py-4 text-sm font-bold uppercase tracking-wide text-white transition-colors hover:bg-mrc-blue-deep"
          >
            {t.inicio.teaser.boton}
            <ArrowRight className="h-4 w-4" />
          </Enlace>
        </div>

        {/* Retratos en escalera isométrica */}
        <ul className="flex flex-wrap justify-center gap-x-4 gap-y-6 sm:gap-x-6" aria-label={P.titulo}>
          {PROFESORES.map((p, i) => (
            <li
              key={p.slug}
              className="mrc-revelar w-[30%]"
              style={{ '--i': i + 2, marginTop: i % 2 ? '1.75rem' : 0 } as CSSProperties}
            >
              <Enlace to={`/profesores/${p.slug}`} className="group block">
                <Retrato profesor={p} className="aspect-square w-full" />
                <span className="mt-3 block text-sm font-black leading-tight text-mrc-blue-deep transition-colors group-hover:text-mrc-blue sm:text-base">
                  {p.nombre}
                </span>
              </Enlace>
            </li>
          ))}
        </ul>
      </div>
      {SITIO.secciones.alMercado === 'activo' && <Cintillo apariciones={APARICIONES} />}
    </section>
  );
}
