import { Mail } from 'lucide-react';
import { Logo } from '@/components/brand/Isotipo';
import { LogoFacultad } from '@/components/brand/LogoFacultad';
import { SITIO } from '@/config/sitio';
import { Enlace } from '@/components/Enlace';
import { SelectorIdioma } from '@/components/Idioma';
import { useT } from '@/lib/idioma';

/**
 * Pie de página compartido por todas las páginas.
 *
 * Textos, correo y enlaces salen de src/config/sitio.ts; el año se calcula
 * solo. Para cambiar el pie no se edita este componente.
 */
export function SiteFooter() {
  const [usuario, dominio] = SITIO.contacto.correo.split('@');
  const anio = new Date().getFullYear();
  const { t } = useT();

  return (
    <footer className="bg-mrc-blue-ink py-12">
      <div className="mx-auto max-w-7xl px-5 sm:px-6">
        <div className="flex flex-col items-center justify-between gap-8 md:flex-row">
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-8">
            {/* Blanco sobre el azul tinta: la paleta principal (azules) y el texto
                oscuro desaparecían contra este fondo. Queda a juego con la
                Facultad, que también va en blanco. */}
            <a
              href={SITIO.enlaces.facultad}
              target="_blank"
              rel="noopener noreferrer"
              title={t.encabezado.conoceFacultad}
              className="text-white"
            >
              <LogoFacultad className="h-10 w-auto" />
            </a>
            <span className="hidden h-10 w-px bg-white/15 sm:block" />
            <Enlace to="/" aria-label={t.encabezado.inicio} className="rounded-md">
              <Logo variant="blanco" tone="blanco" markClassName="h-12" />
            </Enlace>
          </div>

          {/* w-full + min-w-0: sin esto el bloque toma el ancho del correo (una
              sola palabra de 440 px) y se sale de la pantalla en celular. */}
          <div className="w-full min-w-0 text-center md:w-auto md:text-right">
            <div className="mb-5 flex justify-center md:justify-end">
              <SelectorIdioma variante="pie" sobreOscuro />
            </div>
            <nav
              aria-label={t.pie.enlaces}
              className="mb-4 flex flex-wrap justify-center gap-x-5 gap-y-2 md:justify-end"
            >
              {SITIO.pie.enlaces.map((e) => (
                <Enlace
                  key={e.destino}
                  to={e.destino}
                  className="text-xs font-bold uppercase tracking-[0.16em] text-white/55 transition-colors hover:text-mrc-yellow"
                >
                  {t.navegacion[e.clave]}
                </Enlace>
              ))}
            </nav>
            <a
              href={`mailto:${SITIO.contacto.correo}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex max-w-full items-center gap-2 rounded-md text-xs font-semibold text-mrc-yellow sm:text-sm transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mrc-yellow focus-visible:ring-offset-2 focus-visible:ring-offset-mrc-blue-ink"
            >
              <Mail className="hidden h-4 w-4 shrink-0 sm:block" />
              <span className="min-w-0 [overflow-wrap:anywhere]">
                {usuario}
                <wbr />@{dominio}
              </span>
            </a>
            <p className="mt-3 text-sm text-white/60">
              © {anio} {SITIO.nombre} · {SITIO.institucion}
            </p>
            <p className="mt-1 text-xs text-white/40">
              {t.pie.lineaSecundaria} ·{' '}
              <a
                href={SITIO.enlaces.facultad}
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-white/25 underline-offset-2 transition-colors hover:text-white/80"
              >
                {t.sitio.facultad}
              </a>{' '}
              · {t.sitio.ciudad}
            </p>
            {SITIO.analytics && (
              <button
                type="button"
                onClick={() => window.dispatchEvent(new Event('mrc:abrir-cookies'))}
                className="mt-2 text-xs text-white/40 underline transition-colors hover:text-white/70"
              >
                {t.pie.cookies}
              </button>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
