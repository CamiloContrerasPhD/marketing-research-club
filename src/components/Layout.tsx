import type { ReactNode } from 'react';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { CookieBanner } from '@/components/CookieBanner';
import { AvisoIdioma } from '@/components/Idioma';
import { useT } from '@/lib/idioma';

/**
 * Marco común de todas las páginas: header, contenido, footer y banner de
 * cookies. Una página nueva solo define su contenido; nunca repite el marco.
 */
export function Layout({ children }: { children: ReactNode }) {
  const { t } = useT();
  return (
    <div id="top" className="min-h-screen bg-white font-sans text-mrc-ink">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-lg focus:bg-mrc-yellow focus:px-4 focus:py-2 focus:font-bold focus:text-mrc-blue-deep"
      >
        {t.sitio.saltar}
      </a>
      <SiteHeader />
      <main id="contenido">{children}</main>
      <SiteFooter />
      <CookieBanner />
      <AvisoIdioma />
    </div>
  );
}
