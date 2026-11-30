import { Layout } from '@/components/Layout';
import { SITIO } from '@/config/sitio';
import { useAnclaInicial, useRuta } from '@/lib/rutas';
import Inicio from '@/pages/Inicio';
import Profesores from '@/pages/Profesores';
import PerfilProfesor from '@/pages/PerfilProfesor';
import NoEncontrada from '@/pages/NoEncontrada';

/**
 * Tabla de rutas del sitio. Para sumar una página: crear el componente en
 * src/pages/ y agregar una línea aquí (y, si debe tener su propio HTML con
 * metadatos al compartirse, su ruta en plugins/sitio.ts).
 */
function Pagina({ ruta }: { ruta: string }) {
  if (ruta === '/') return <Inicio />;

  if (SITIO.secciones.profesores !== 'oculto') {
    if (ruta === '/profesores') return <Profesores />;
    const perfil = ruta.match(/^\/profesores\/([a-z0-9-]+)$/);
    if (perfil) return <PerfilProfesor slug={perfil[1]} />;
  }

  return <NoEncontrada />;
}

export default function App() {
  const ruta = useRuta();
  useAnclaInicial();
  return (
    <Layout>
      {/* key: cada cambio de página monta de nuevo y reinicia sus animaciones */}
      <Pagina key={ruta} ruta={ruta} />
    </Layout>
  );
}
