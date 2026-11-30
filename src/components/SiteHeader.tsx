import { useEffect, useState, type CSSProperties } from 'react';
import { ExternalLink, Menu, X } from 'lucide-react';
import { Logo } from '@/components/brand/Isotipo';
import { LogoFacultad } from '@/components/brand/LogoFacultad';
import { SITIO } from '@/config/sitio';
import { Enlace } from '@/components/Enlace';
import { useRuta } from '@/lib/rutas';
import { analizarRuta, useT } from '@/lib/idioma';
import { useAvanceLectura } from '@/lib/movimiento';
import { SelectorIdioma } from '@/components/Idioma';

const CLUB_FORM_URL = SITIO.enlaces.formularioClub;
const FACULTAD_URL = SITIO.enlaces.facultad;

/** Menú desde src/config/sitio.ts; se omiten las secciones apagadas. */
const NAV_LINKS = SITIO.navegacion
  .filter((l) => !(l.destino.startsWith('/profesores') && SITIO.secciones.profesores === 'oculto'))
  .map((l) => ({ href: l.destino, clave: l.clave }));

/** El enlace corresponde a la página abierta (no aplica a las anclas). */
const esActual = (destino: string, ruta: string) =>
  !destino.includes('#') && destino !== '/' && (ruta === destino || ruta.startsWith(`${destino}/`));

/**
 * Header fijo.
 *
 * El header anterior se volvía ilegible al bajar porque alternaba entre
 * `bg-transparent` y una capa translúcida oscura: sobre las secciones claras
 * el logo y los enlaces blancos desaparecían. Aquí el estado "scrolled" pinta
 * un fondo blanco sólido y cambia el logo a su variante de color, de modo que
 * el contenido del header siempre conserva contraste. Además el menú ya existe
 * en móvil, donde antes simplemente no se renderizaba.
 */
export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const ruta = analizarRuta(useRuta()).canonica;
  const { t } = useT();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Bloquea el scroll del fondo mientras el menú móvil está abierto.
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  // Cierra el menú al pasar a escritorio.
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = () => mq.matches && setMenuOpen(false);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const solid = scrolled || menuOpen;
  const avance = useAvanceLectura();

  return (
    <header
      className={`fixed inset-x-0 top-0 z-[100] transition-[background-color,box-shadow,padding] duration-300 ${
        solid
          ? 'bg-white/95 py-2.5 shadow-[0_1px_0_0_color-mix(in_srgb,var(--mrc-blue)_10%,transparent),0_10px_30px_-18px_color-mix(in_srgb,var(--mrc-blue-deep)_45%,transparent)] backdrop-blur-md'
          : 'bg-transparent py-4'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-1 px-5 sm:gap-4 sm:px-6">
        {/* Co-marca según el manual de la Facultad (cobranding): la Facultad a la
            izquierda y, separado por un filete con área de reserva, el club. Solo se
            oculta entre lg y xl, donde el menú completo no deja espacio. */}
        <div className="flex min-w-0 items-center gap-2.5 min-[400px]:gap-3 sm:gap-6">
          <a
            href={FACULTAD_URL}
            target="_blank"
            rel="noopener noreferrer"
            title={t.encabezado.conoceFacultad}
            className={`block shrink-0 rounded-md transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mrc-yellow lg:hidden xl:block ${
              solid ? 'text-neutral-900' : 'text-white'
            }`}
          >
            <LogoFacultad className={`w-auto transition-[height] duration-300 ${solid ? 'h-[21px] min-[400px]:h-6 sm:h-7' : 'h-[21px] min-[400px]:h-6 sm:h-8'}`} />
          </a>
          <span
            aria-hidden="true"
            className={`block h-8 w-px shrink-0 lg:hidden xl:block ${solid ? 'bg-mrc-ink/15' : 'bg-white/25'}`}
          />
          <Enlace
            to="/"
            onClick={() => setMenuOpen(false)}
            className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mrc-yellow focus-visible:ring-offset-2"
            aria-label={t.encabezado.inicio}
          >
            <Logo
              variant={solid ? 'secundaria' : 'blanco'}
              tone={solid ? 'ink' : 'blanco'}
              markClassName={solid ? 'h-8 sm:h-9' : 'h-8 sm:h-10'}
            />
          </Enlace>
        </div>

        <nav className="hidden items-center gap-0.5 lg:flex" aria-label={t.encabezado.menuPrincipal}>
          {NAV_LINKS.map((link) => {
            const actual = esActual(link.href, ruta);
            return (
              <Enlace
                key={link.href}
                to={link.href}
                aria-current={actual ? 'page' : undefined}
                className={`relative whitespace-nowrap rounded-md px-2 py-2 text-[0.76rem] font-semibold uppercase tracking-wide transition-colors ${
                  solid
                    ? 'text-mrc-ink hover:bg-mrc-paper-alt hover:text-mrc-blue'
                    : 'text-white/85 hover:bg-white/10 hover:text-white'
                } ${actual ? (solid ? 'text-mrc-blue' : 'text-white') : ''}`}
              >
                {t.navegacion[link.clave]}
                {actual && (
                  <span className="absolute inset-x-2 -bottom-0.5 h-[3px] rounded-full bg-mrc-yellow" />
                )}
              </Enlace>
            );
          })}
          <a
            href={CLUB_FORM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-reveal ml-2 inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-mrc-yellow px-3.5 py-2.5 text-[0.8rem] font-bold uppercase tracking-wider text-mrc-blue-deep transition-colors hover:bg-mrc-yellow-deep"
          >
            {t.llamado.corto}
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <span className="ml-2">
            <SelectorIdioma variante="encabezado" sobreOscuro={!solid} />
          </span>
        </nav>

        <span className="ml-auto lg:hidden">
          <SelectorIdioma variante="encabezado" sobreOscuro={!solid} />
        </span>

        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-expanded={menuOpen}
          aria-controls="menu-movil"
          aria-label={menuOpen ? t.encabezado.cerrarMenu : t.encabezado.abrirMenu}
          className={`inline-flex h-10 w-10 items-center justify-center rounded-lg transition-colors lg:hidden ${
            solid ? 'text-mrc-blue hover:bg-mrc-paper-alt' : 'text-white hover:bg-white/10'
          }`}
        >
          {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Panel móvil */}
      <div
        id="menu-movil"
        data-abierto={menuOpen ? '' : undefined}
        className={`overflow-hidden border-t border-mrc-blue/10 bg-white transition-[max-height] duration-300 lg:hidden ${
          menuOpen ? 'max-h-[34rem]' : 'max-h-0 border-t-0'
        }`}
      >
        <nav className="flex flex-col px-5 py-3" aria-label={t.encabezado.menuMovil}>
          {NAV_LINKS.map((link, i) => (
            <Enlace
              key={link.href}
              style={{ '--i': i } as CSSProperties}
              to={link.href}
              onClick={() => setMenuOpen(false)}
              aria-current={esActual(link.href, ruta) ? 'page' : undefined}
              className={`mrc-menu-item rounded-md px-2 py-3 text-sm font-semibold uppercase tracking-wider hover:bg-mrc-paper-alt hover:text-mrc-blue ${
                esActual(link.href, ruta) ? 'text-mrc-blue' : 'text-mrc-ink'
              }`}
            >
              {t.navegacion[link.clave]}
            </Enlace>
          ))}
          <a
            href={CLUB_FORM_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setMenuOpen(false)}
            style={{ '--i': NAV_LINKS.length } as CSSProperties}
            className="mrc-menu-item mt-2 inline-flex items-center justify-center gap-2 rounded-lg bg-mrc-yellow px-4 py-3 text-sm font-bold uppercase tracking-wider text-mrc-blue-deep"
          >
            {t.llamado.largo}
            <ExternalLink className="h-4 w-4" />
          </a>
        </nav>
      </div>

      {/* Avance de la lectura: la barra tricolor crece bajo el encabezado. */}
      <span
        aria-hidden="true"
        className="mrc-avance pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-[linear-gradient(90deg,var(--mrc-blue)_0_40%,var(--mrc-orange)_40%_72%,var(--mrc-yellow)_72%_100%)]"
        style={{ transform: `scaleX(${avance})`, opacity: solid && !menuOpen ? 1 : 0 }}
      />
    </header>
  );
}
