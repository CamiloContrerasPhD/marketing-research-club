import { useEffect, useState, type CSSProperties } from 'react';
import {
  ArrowRight,
  Brain,
  Calendar,
  ClipboardList,
  Cpu,
  Database,
  FileText,
  FlaskConical,
  Gem,
  Globe,
  LineChart,
  MessagesSquare,
  Presentation,
  Sigma,
  Target,
  Users,
  Waves,
  CheckCircle,
  Clock,
  ExternalLink,
  Instagram,
  Linkedin,
  MapPin,
  Send,
  User,
  Video,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { TeaserProfesores } from '@/components/al-mercado/TeaserProfesores';
import { SITIO } from '@/config/sitio';
import { recurso, useMetaPagina } from '@/lib/rutas';
import { useT } from '@/lib/idioma';
import { registrarEvento } from '@/lib/analytics';
import { useConteo, useEnVista, useHeroeAlScroll } from '@/lib/movimiento';
import { Isotipo } from '@/components/brand/Isotipo';
import {
  AREA_URL,
  CLUB_FORM_URL,
  EMAIL_RECIPIENT,
  PROGRAMA,
  ALIADOS,
  FACULTAD_URL,
  MACC,
  QS_RANKING_URL,
  RANKING,
  allEvents,
  phases,
  type ProgramEvent,
  type SessionType,
} from '@/data/program';

/**
 * En pantallas pequeñas las retículas de tarjetas se vuelven carruseles
 * deslizables: en vez de apilar 16 sesiones o 7 dominios en una columna
 * interminable de texto, se ve una tarjeta completa con su imagen y el borde de
 * la siguiente, que invita a deslizar. Desde md vuelven a ser retícula.
 */
const CARRUSEL =
  'mrc-carrusel-vivo -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 pb-6 pt-2 no-scrollbar sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mx-0 md:grid md:gap-6 md:overflow-visible md:px-0 md:pb-0 md:pt-0';
const CARRUSEL_ITEM = 'w-[84%] shrink-0 snap-start sm:w-[58%] md:w-auto';

/** Pista de deslizamiento: solo en móvil, junto al contador de tarjetas. */
function Desliza({ total, oscuro = false }: { total: number; oscuro?: boolean }) {
  const { t, llenar } = useT();
  return (
    <p
      className={`mb-3 flex items-center justify-between text-[0.68rem] font-bold uppercase tracking-[0.18em] md:hidden ${
        oscuro ? 'text-white/55' : 'text-mrc-blue/60'
      }`}
    >
      <span>{llenar(t.inicio.desliza.total, { n: total })}</span>
      <span className="flex items-center gap-1.5">
        {t.inicio.desliza.accion} <ArrowRight className="h-3.5 w-3.5 animate-pulse" />
      </span>
    </p>
  );
}

/** Cromática de las etiquetas de modalidad, sobre la paleta oficial. */
const TYPE_STYLES: Record<SessionType, string> = {
  Virtual: 'bg-mrc-blue/10 text-mrc-blue border-mrc-blue/20',
  Presencial: 'bg-mrc-orange/10 text-mrc-orange-deep border-mrc-orange/25',
  Híbrido: 'bg-mrc-yellow/15 text-mrc-yellow-deep border-mrc-yellow/35',
};

/** Clave del texto de cada modalidad en es.json / en.json. */
const MODALIDAD: Record<SessionType, 'virtual' | 'presencial' | 'hibrido'> = {
  Virtual: 'virtual',
  Presencial: 'presencial',
  Híbrido: 'hibrido',
};

/** Iconos y colores de las tarjetas; sus textos están en es.json / en.json, en el mismo orden. */
const DOMINIOS = [
  { icono: Brain, fondo: 'bg-mrc-blue' },
  { icono: Waves, fondo: 'bg-mrc-orange' },
  { icono: Gem, fondo: 'bg-mrc-blue-deep' },
  { icono: Target, fondo: 'bg-mrc-blue-light' },
  { icono: LineChart, fondo: 'bg-mrc-blue-deep' },
  { icono: Globe, fondo: 'bg-mrc-orange' },
  { icono: Cpu, fondo: 'bg-mrc-blue' },
];
const METODOS = [FlaskConical, Sigma, MessagesSquare, Database];
const ENTREGABLES = [
  { icono: FileText, fondo: 'bg-mrc-blue', iso: 'blanco' as const },
  { icono: Presentation, fondo: 'bg-mrc-orange', iso: 'blanco' as const },
  { icono: ClipboardList, fondo: 'bg-mrc-blue-deep', iso: 'blanco' as const },
  { icono: Users, fondo: 'bg-mrc-yellow', iso: 'principal' as const },
];

const PHASE_ACCENT: Record<string, { bar: string; icon: string }> = {
  blue: { bar: 'bg-mrc-blue', icon: 'text-mrc-blue-light' },
  'blue-light': { bar: 'bg-mrc-blue-light', icon: 'text-mrc-blue-light' },
  orange: { bar: 'bg-mrc-orange', icon: 'text-mrc-orange' },
  yellow: { bar: 'bg-mrc-yellow', icon: 'text-mrc-yellow' },
};

export default function Inicio() {
  useMetaPagina();
  const tr = useT();
  const { llenar } = tr;
  const T = tr.t.inicio;
  const dia = tr.texto(PROGRAMA.dia);
  const heroe = useHeroeAlScroll();
  const horario = tr.texto(PROGRAMA.horario);
  const [selectedEvent, setSelectedEvent] = useState<ProgramEvent | null>(null);
  const [sessionDialogOpen, setSessionDialogOpen] = useState(false);
  const [sessionForm, setSessionForm] = useState({ nombre: '', email: '', sesion: '' });
  const [sessionSubmitting, setSessionSubmitting] = useState(false);
  const [sessionSuccess, setSessionSuccess] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);

  const handleSessionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSessionSubmitting(true);
    setSessionError(null);

    const selected = allEvents.find((ev) => ev.id.toString() === sessionForm.sesion);

    try {
      // El endpoint de Formspree que había aquí pertenecía a una cuenta ajena:
      // los datos de cada estudiante llegaban a un buzón fuera de nuestro control.
      // Hasta que exista el formulario propio en Microsoft Forms, la inscripción
      // se compone como un correo dirigido al buzón del semillero.
      // El correo sale en el idioma de la página: es el que escribe el visitante.
      const C = T.correo;
      const sesion = selected
        ? llenar(C.sesion, { n: selected.week, titulo: tr.texto(selected.title) })
        : null;
      const asunto = llenar(C.asunto, { sesion: sesion ?? C.porConfirmar });
      const cuerpo = [
        C.intro,
        '',
        `${C.nombre}: ${sessionForm.nombre}`,
        `${C.correo}: ${sessionForm.email}`,
        `${C.etiquetaSesion}: ${sesion ?? C.noEspecificada}`,
        `${C.fecha}: ${selected ? tr.texto(selected.date) : 'N/A'}`,
        `${C.hora}: ${selected ? tr.texto(selected.time) : 'N/A'}`,
      ].join('\n');

      registrarEvento('inscripcion_sesion', { sesion: selected ? selected.title : 'sin especificar' });
      window.location.href = `mailto:${EMAIL_RECIPIENT}?subject=${encodeURIComponent(
        asunto,
      )}&body=${encodeURIComponent(cuerpo)}`;

      setSessionSuccess(true);
      window.setTimeout(() => {
        setSessionDialogOpen(false);
        setSessionSuccess(false);
        setSessionForm({ nombre: '', email: '', sesion: '' });
      }, 2200);
    } catch {
      setSessionError(T.inscripcion.error);
    } finally {
      setSessionSubmitting(false);
    }
  };

  const inputClass =
    'w-full rounded-lg border border-mrc-blue/20 bg-white px-4 py-3 text-mrc-ink outline-none transition-colors placeholder:text-mrc-gray/70 focus:border-mrc-blue focus:ring-2 focus:ring-mrc-blue/20';

  return (
    <>

      {/* ================= HERO — azul de marca dominante ================= */}
      <section ref={heroe} data-seccion="portada" className="relative flex min-h-[100svh] items-center overflow-hidden bg-mrc-blue-deep">
        <div className="absolute inset-0 bg-[radial-gradient(120%_100%_at_15%_0%,var(--mrc-blue-light)_0%,var(--mrc-blue)_42%,var(--mrc-blue-deep)_100%)]" />
        <div className="mrc-iso-grid mrc-iso-deriva absolute inset-0 opacity-35" />
        {/* Fondo limpio (observación de la Facultad): un solo acento tenue y el
            isotipo apenas perceptible, para que el contenido tenga el protagonismo. */}
        <div className="pointer-events-none absolute -left-20 bottom-10 h-64 w-64 rounded-full bg-mrc-yellow/10 blur-[110px]" />
        <div className="mrc-heroe-fondo pointer-events-none absolute inset-0">
        <Isotipo
          variant="blanco"
          className="mrc-flotar pointer-events-none absolute -right-16 bottom-0 h-[40%] w-auto opacity-[0.035] sm:h-[55%] lg:-right-10 lg:h-[78%] lg:opacity-[0.04]"
        />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-7xl px-5 pb-20 pt-32 sm:px-6 lg:pt-36">
          <div className="mrc-heroe-contenido max-w-3xl">
            <p data-aparecer className="mb-5 text-[0.7rem] font-bold uppercase tracking-[0.28em] text-mrc-yellow sm:text-xs">
              <a
                href={FACULTAD_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="underline-offset-4 transition-colors hover:text-white hover:underline"
              >
                {T.hero.institucion}
              </a>
            </p>
            <h1 className="text-[2.6rem] font-black leading-[0.95] tracking-tight text-white sm:text-6xl lg:text-7xl">
              {/* Titular cinético: cada palabra sube desde su máscara y al final
                  se pinta el subrayado amarillo bajo "Decisiones en Marketing". */}
              <Palabras texto={T.hero.titulo} desde={0} />
              <br />
              <Palabras texto={T.hero.tituloPara} desde={palabras(T.hero.titulo)} />{' '}
              <span
                className="mrc-subrayado-vivo text-white"
                style={{ animationDelay: `${(palabras(T.hero.titulo) + palabras(T.hero.tituloPara) + palabras(T.hero.tituloResaltado)) * 110 + 500}ms` }}
              >
                <Palabras
                  texto={T.hero.tituloResaltado}
                  desde={palabras(T.hero.titulo) + palabras(T.hero.tituloPara)}
                />
              </span>
            </h1>
            <p data-aparecer data-orden="5" className="mt-6 max-w-xl text-base font-medium text-white/75 sm:text-xl">
              {T.hero.texto}
            </p>

            <div data-aparecer data-orden="6" className="mt-10 flex flex-col gap-3 sm:flex-row">
              <a
                href={CLUB_FORM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-reveal inline-flex items-center justify-center gap-2 rounded-xl bg-mrc-yellow px-8 py-4 text-base font-bold uppercase tracking-wide text-mrc-blue-deep transition-colors hover:bg-mrc-yellow-deep"
              >
                {tr.t.llamado.largo}
                <ExternalLink className="h-5 w-5" />
              </a>
              <button
                type="button"
                onClick={() => setSessionDialogOpen(true)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-white/40 px-8 py-4 text-base font-bold uppercase tracking-wide text-white transition-colors hover:border-white hover:bg-white hover:text-mrc-blue-deep"
              >
                <Video className="h-5 w-5" />
                {T.hero.sesion}
              </button>
            </div>

            {/* Cápsula de ranking: credencial visible sin competir con el titular */}
            <a
              data-aparecer
              data-orden="7"
              href={QS_RANKING_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group mt-9 grid w-full grid-cols-3 items-center gap-y-3 rounded-2xl sm:inline-flex sm:w-auto sm:flex-wrap sm:gap-x-5 sm:gap-y-2 border border-mrc-yellow/35 bg-mrc-yellow/[0.09] px-5 py-3.5 transition-colors hover:border-mrc-yellow hover:bg-mrc-yellow/[0.16]"
            >
              {RANKING.posiciones.map((r, i) => (
                <span key={r.donde} className="flex items-center justify-center gap-5">
                  {i > 0 && <span className="hidden h-7 w-px bg-mrc-yellow/25 sm:block" />}
                  <span className="flex flex-col items-center gap-1 sm:flex-row sm:items-baseline sm:gap-1.5">
                    <span className="text-2xl font-black leading-none text-mrc-yellow sm:text-xl">
                      {r.puesto}
                    </span>
                    <span className="text-[0.65rem] font-bold uppercase tracking-wide text-white/70 sm:text-xs">
                      {tr.texto(r.donde)}
                    </span>
                  </span>
                </span>
              ))}
              <span className="col-span-3 flex items-center justify-center gap-1.5 border-t border-mrc-yellow/20 pt-3 text-[0.7rem] sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0 font-bold uppercase tracking-wide text-white/50 transition-colors group-hover:text-mrc-yellow">
                {tr.texto(RANKING.fuente)}
                <ExternalLink className="h-3 w-3" />
              </span>
            </a>

            <p data-aparecer data-orden="8" className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium text-white/60">
              <span className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-mrc-yellow" /> {dia}, {horario}
              </span>
              <span className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-mrc-yellow" /> {tr.texto(PROGRAMA.lugar)}
              </span>
            </p>
          </div>
        </div>
      </section>

      {/* ================= CIFRAS — claro ================= */}
      <section data-seccion="cifras" className="border-b border-mrc-blue/10 bg-white py-14">
        <div className="mx-auto max-w-6xl px-5 sm:px-6">
          <div data-aparecer="hijos" className="grid grid-cols-2 gap-8 md:grid-cols-4">
            {[
              { number: '7', label: T.cifras.dominios },
              { number: '2', label: T.cifras.vias },
              { number: '12+', label: T.cifras.expertos },
              { number: '8+', label: T.cifras.anios },
            ].map((stat, index) => (
              <div key={stat.label} className="text-center">
                <Cifra valor={stat.number} retraso={index * 120} />
                <p className="mt-2 text-sm font-semibold text-mrc-gray">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ CÓMO FUNCIONA — azul profundo ============ */}
      <section
        id="como-funciona"
        data-seccion="como-funciona"
        className="relative overflow-hidden bg-mrc-blue-deep py-16 sm:py-24"
      >
        <div className="mrc-iso-grid mrc-iso-deriva absolute inset-0 opacity-60" />
        <div className="relative mx-auto max-w-7xl px-5 sm:px-6">
          <div className="mb-10 max-w-3xl sm:mb-14">
            <p data-aparecer className="text-xs font-bold uppercase tracking-[0.22em] text-mrc-yellow">
              {T.comoFunciona.antetitulo}
            </p>
            <h2 data-aparecer="titulo" data-orden="1" className="mt-3 text-[2rem] sm:text-4xl font-black leading-tight tracking-tight text-white md:text-5xl">
              <Cinetico texto={T.comoFunciona.titulo} />
            </h2>
            <div data-aparecer="regla" data-orden="2" className="mrc-rule mt-5" />
            <p data-aparecer data-orden="3" className="mt-6 text-base sm:text-lg leading-relaxed text-white/75">
              {T.comoFunciona.texto}
            </p>
          </div>

          {/* Ejemplo concreto, destacado */}
          <div data-aparecer data-orden="3" className="relative mb-12 overflow-hidden rounded-2xl border border-mrc-yellow/25 bg-mrc-yellow/[0.07] p-6 pl-8 sm:p-8 sm:pl-10">
            <span className="absolute inset-y-0 left-0 w-1.5 bg-mrc-yellow" />
            <Isotipo
              variant="blanco"
              className="pointer-events-none absolute -bottom-6 right-2 h-28 w-auto opacity-[0.06] sm:-bottom-8 sm:right-4 sm:h-40"
            />
            <p className="relative text-xs font-bold uppercase tracking-[0.2em] text-mrc-yellow">
              {T.comoFunciona.ejemploTitulo}
            </p>
            <p className="relative mt-4 max-w-3xl text-base sm:text-lg leading-relaxed text-white/85">
              {T.comoFunciona.ejemplo}
            </p>
          </div>

          <Desliza total={3} oscuro />
          <div data-aparecer="hijos" className={`${CARRUSEL} md:grid-cols-3`}>
            {T.comoFunciona.bloques.map((bloque, i) => ({ ...bloque, n: String(i + 1).padStart(2, '0') })).map((b) => (
              <div
                key={b.n}
                className={`${CARRUSEL_ITEM} mrc-foco hover-lift group relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.06] p-6 backdrop-blur-sm transition-colors hover:border-mrc-yellow/40`}
              >
                <span className="mrc-barra absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-mrc-yellow to-transparent" />
                <span className="mrc-numero-fantasma pointer-events-none absolute -right-3 -top-6 text-[7rem] font-black leading-none text-white/[0.05] transition-colors group-hover:text-mrc-yellow/10">
                  {b.n}
                </span>
                <p className="relative text-sm font-black tracking-[0.2em] text-mrc-yellow">
                  {b.n}
                </p>
                <h3 className="relative mt-4 text-xl font-black text-white">{b.titulo}</h3>
                <p className="relative mt-3 text-sm leading-relaxed text-white/70">{b.texto}</p>
              </div>
            ))}
          </div>

          <p data-aparecer className="mt-10 max-w-2xl text-sm leading-relaxed text-white/55">
            {T.comoFunciona.roles}
          </p>
        </div>
      </section>

      {/* ============ DOMINIOS — claro ============ */}
      <section id="areas" data-seccion="dominios" className="bg-white py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-6">
          <div className="mb-10 max-w-2xl sm:mb-14">
            <p data-aparecer className="text-xs font-bold uppercase tracking-[0.22em] text-mrc-blue">
              {T.dominios.antetitulo}
            </p>
            <h2 data-aparecer="titulo" data-orden="1" className="mt-3 text-[2rem] sm:text-4xl font-black tracking-tight text-mrc-blue-deep md:text-6xl">
              <Cinetico texto={T.dominios.titulo} />
            </h2>
            <div data-aparecer="regla" data-orden="2" className="mrc-rule mt-5" />
            <p data-aparecer data-orden="3" className="mt-6 text-base sm:text-lg text-mrc-gray">
              {T.dominios.textoAntes}{' '}
              <strong className="font-bold text-mrc-blue">{T.dominios.textoResaltado}</strong>{' '}
              {T.dominios.textoDespues}
            </p>
          </div>

          <Desliza total={7} />
          <div data-aparecer="hijos" className={`${CARRUSEL} md:grid-cols-2 xl:grid-cols-3`}>
            {T.dominios.items.map((d, i) => ({ ...d, ...DOMINIOS[i] })).map((d, i) => {
              const ancho = i === 6; // la última cierra la fila a lo ancho
              return (
              <div
                key={d.nombre}
                className={`${CARRUSEL_ITEM} hover-lift group overflow-hidden rounded-2xl border border-mrc-blue/10 bg-white shadow-sm transition-colors hover:border-mrc-blue/30 ${
                  ancho ? 'md:col-span-2 md:flex xl:col-span-2' : ''
                }`}
              >
                {/* tapa gráfica: la geometría isométrica de la marca hace de imagen */}
                <div
                  className={`relative overflow-hidden ${d.fondo} ${
                    ancho ? 'h-32 md:h-auto md:w-1/2 md:shrink-0' : 'h-32'
                  }`}
                >
                  <div className="mrc-iso-grid absolute inset-0 opacity-80" />
                  <Isotipo
                    armado
                    variant="blanco"
                    className="pointer-events-none absolute -bottom-6 -right-4 h-36 w-auto opacity-[0.16] transition-transform duration-500 group-hover:scale-110"
                  />
                  <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-[0.62rem] font-black uppercase tracking-wider text-mrc-blue-deep">
                    {T.dominios.etiqueta} {String(i + 1).padStart(2, '0')}
                  </span>
                  <d.icono className="absolute bottom-4 left-4 h-9 w-9 text-white" />
                </div>

                <div className={`p-6 ${ancho ? 'md:flex md:flex-col md:justify-center md:p-8' : ''}`}>
                  <h3 className="text-xl font-bold leading-tight text-mrc-blue-deep transition-colors group-hover:text-mrc-blue">
                    {d.nombre}
                  </h3>
                  <p className="mt-3 text-[0.95rem] leading-relaxed text-mrc-gray">{d.texto}</p>
                </div>
              </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============ MÉTODOS — azul profundo ============ */}
      <section data-seccion="metodos" className="relative overflow-hidden bg-mrc-blue-deep py-16 sm:py-24">
        <div className="mrc-iso-grid mrc-iso-deriva absolute inset-0 opacity-60" />
        <div className="relative mx-auto max-w-7xl px-5 sm:px-6">
          <div className="mb-10 max-w-2xl sm:mb-14">
            <p data-aparecer className="text-xs font-bold uppercase tracking-[0.22em] text-mrc-yellow">
              {T.metodos.antetitulo}
            </p>
            <h2 data-aparecer="titulo" data-orden="1" className="mt-3 text-[2rem] sm:text-4xl font-black tracking-tight text-white md:text-6xl">
              <Cinetico texto={T.metodos.titulo} />
            </h2>
            <div data-aparecer="regla" data-orden="2" className="mrc-rule mt-5" />
            <p data-aparecer data-orden="3" className="mt-6 text-base sm:text-lg text-white/70">
              {T.metodos.texto}
            </p>
          </div>

          <Desliza total={4} oscuro />
          <div data-aparecer="hijos" className={`${CARRUSEL} md:grid-cols-2 xl:grid-cols-4`}>
            {T.metodos.items.map((m, i) => ({ ...m, icono: METODOS[i] })).map((m, i) => (
              <div
                key={m.nombre}
                className={`${CARRUSEL_ITEM} mrc-foco hover-lift group relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.06] backdrop-blur-sm transition-colors hover:border-mrc-yellow/50`}
              >
                <div className="relative h-28 overflow-hidden bg-mrc-yellow">
                  <div className="mrc-iso-grid absolute inset-0 opacity-70" />
                  <Isotipo
                    armado
                    variant="principal"
                    className="pointer-events-none absolute -bottom-5 -right-3 h-32 w-auto opacity-[0.18] transition-transform duration-500 group-hover:scale-110"
                  />
                  <span className="absolute left-4 top-4 text-[0.62rem] font-black uppercase tracking-wider text-mrc-blue-deep/70">
                    {T.metodos.etiqueta} {String(i + 1).padStart(2, '0')}
                  </span>
                  <m.icono className="absolute bottom-4 left-4 h-8 w-8 text-mrc-blue-deep" />
                </div>

                <div className="p-6">
                  <h3 className="text-lg font-bold leading-tight text-white">{m.nombre}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-white/70">{m.texto}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= AGENDA — claro ================= */}
      <section id="agenda" data-seccion="agenda" className="bg-mrc-paper-alt py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-6">
          <div className="mb-10 max-w-2xl sm:mb-12">
            <p data-aparecer className="text-xs font-bold uppercase tracking-[0.22em] text-mrc-blue">
              {llenar(T.agenda.antetitulo, { anio: PROGRAMA.anio })}
            </p>
            <h2 data-aparecer="titulo" data-orden="1" className="mt-3 text-[2rem] sm:text-4xl font-black tracking-tight text-mrc-blue-deep md:text-5xl">
              <Cinetico texto={T.agenda.titulo} />
            </h2>
            <div data-aparecer="regla" data-orden="2" className="mrc-rule mt-5" />
            <p data-aparecer data-orden="3" className="mt-6 text-base sm:text-lg text-mrc-gray">
              {T.agenda.textoAntes}{' '}
              <strong className="font-bold text-mrc-blue">
                {/* En español el día va en minúscula dentro de la frase ("los lunes"). */}
                {llenar(T.agenda.horario, { dia: tr.idioma === 'es' ? dia.toLowerCase() : dia, horario })}
              </strong>.
            </p>
          </div>

          <Desliza total={allEvents.length} />
          <div data-aparecer="hijos" className={`${CARRUSEL} md:grid-cols-2 xl:grid-cols-3`}>
            {allEvents.map((event) => (
              <button
                key={event.id}
                type="button"
                data-seguimiento={`sesion: ${event.title}`}
                onClick={() => setSelectedEvent(event)}
                className={`${CARRUSEL_ITEM} hover-lift group overflow-hidden rounded-2xl border border-mrc-blue/10 bg-white text-left shadow-sm hover:border-mrc-blue/30`}
              >
                <div className="image-hover-zoom relative h-44 overflow-hidden sm:h-40">
                  <img
                    src={event.image}
                    alt=""
                    loading="lazy"
                    className="mrc-zoom-entra h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-mrc-blue-deep/45 to-transparent" />
                  <span className="absolute left-3 top-3 rounded-full bg-mrc-blue px-3 py-1 text-[0.68rem] font-black uppercase tracking-wide text-white">
                    {llenar(T.agenda.semana, { n: event.week })}
                  </span>
                  <span
                    className={`absolute right-3 top-3 rounded-full border bg-white px-3 py-1 text-[0.62rem] font-bold uppercase tracking-wide ${TYPE_STYLES[event.type]}`}
                  >
                    {T.agenda.modalidad[MODALIDAD[event.type]]}
                  </span>
                </div>

                <div className="p-5">
                  <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-mrc-gray">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Calendar className="h-3.5 w-3.5 text-mrc-blue" />
                      {tr.texto(event.date)}
                    </span>
                    <span className="flex items-center gap-1.5 font-medium">
                      <Clock className="h-3.5 w-3.5 text-mrc-blue" />
                      {tr.texto(event.time)}
                    </span>
                    {event.room && (
                      <span className="flex items-center gap-1.5 font-medium">
                        <MapPin className="h-3.5 w-3.5 text-mrc-blue" />
                        {tr.texto(event.room)}
                      </span>
                    )}
                  </div>

                  <h3 className="line-clamp-2 text-lg font-bold leading-tight text-mrc-blue-deep transition-colors group-hover:text-mrc-blue">
                    {tr.texto(event.title)}
                  </h3>

                  <div className="mt-3 flex items-center gap-2 text-sm">
                    <User className="h-4 w-4 shrink-0 text-mrc-blue-light" />
                    <span className="font-medium text-mrc-gray">{tr.texto(event.speaker)}</span>
                  </div>

                  <span className="mt-4 flex items-center gap-2 border-t border-mrc-blue/10 pt-4 text-sm font-bold text-mrc-blue transition-opacity md:opacity-0 md:group-hover:opacity-100">
                    {T.agenda.verDetalles}
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ================= FASES — azul profundo ================= */}
      <section id="fases" data-seccion="fases" className="relative overflow-hidden bg-mrc-blue-deep py-16 sm:py-24">
        <div className="mrc-iso-grid mrc-iso-deriva absolute inset-0 opacity-60" />
        <div className="relative mx-auto max-w-7xl px-5 sm:px-6">
          <div className="mb-10 max-w-2xl sm:mb-12">
            <p data-aparecer className="text-xs font-bold uppercase tracking-[0.22em] text-mrc-yellow">
              {T.fases.antetitulo}
            </p>
            <h2 data-aparecer="titulo" data-orden="1" className="mt-3 text-[2rem] sm:text-4xl font-black tracking-tight text-white md:text-5xl">
              <Cinetico texto={T.fases.titulo} />
            </h2>
            <div data-aparecer="regla" data-orden="2" className="mrc-rule mt-5" />
          </div>

          <div data-aparecer="hijos" className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
            {phases.map((phase) => {
              const accent = PHASE_ACCENT[phase.accent];
              return (
                <div
                  key={phase.name}
                  className="mrc-foco hover-lift relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-sm sm:p-6"
                >
                  <span className={`mrc-barra absolute inset-x-0 top-0 h-1 ${accent.bar}`} />
                  <phase.icon className={`mb-4 h-7 w-7 sm:mb-5 sm:h-8 sm:w-8 ${accent.icon}`} />
                  <h3 className="text-lg font-black text-white sm:text-xl">{tr.texto(phase.name)}</h3>
                  <p className="mt-1 text-sm font-medium text-white/65">{tr.texto(phase.subtitle)}</p>
                  <span className="mt-5 inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/70">
                    {llenar(T.fases.sesiones, { n: phase.events.length })}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================= NOSOTROS — claro ================= */}
      <section id="nosotros" data-seccion="nosotros" className="bg-white py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-6">
          <div className="grid items-center gap-12 sm:gap-14 lg:grid-cols-2 lg:gap-16">
            <div>
              <p data-aparecer className="text-xs font-bold uppercase tracking-[0.22em] text-mrc-blue">
                {T.nosotros.antetitulo}
              </p>
              <h2 data-aparecer="titulo" data-orden="1" className="mt-3 text-[2rem] sm:text-4xl font-black leading-tight tracking-tight text-mrc-blue-deep md:text-5xl">
                <Cinetico texto={T.nosotros.titulo} />
              </h2>
              <div data-aparecer="regla" data-orden="2" className="mrc-rule mt-5" />
              <p data-aparecer data-orden="3" className="mt-6 text-base sm:text-lg leading-relaxed text-mrc-gray">
                {T.nosotros.parrafo1}
              </p>
              <p data-aparecer data-orden="4" className="mt-4 text-base sm:text-lg leading-relaxed text-mrc-gray">
                {T.nosotros.parrafo2}
              </p>

              <div data-aparecer="hijos" className="mt-8 grid grid-cols-2 gap-3">
                {T.nosotros.valores.map(({ titulo: title, texto: copy }) => (
                  <div
                    key={title}
                    className="rounded-xl border border-mrc-blue/10 bg-mrc-paper-alt p-3 sm:p-4"
                  >
                    <p className="text-sm font-bold text-mrc-blue">{title}</p>
                    <p className="mt-1 text-sm text-mrc-gray">{copy}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative">
              <div data-aparecer="imagen" className="aspect-[4/3] overflow-hidden rounded-2xl">
                <img
                  src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1000&q=80"
                  alt={T.nosotros.imagenAlt}
                  loading="lazy"
                  className="hover-zoom h-full w-full object-cover"
                />
              </div>
              <a
                data-aparecer
                data-orden="6"
                href={QS_RANKING_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="group absolute -bottom-6 -left-4 rounded-2xl bg-mrc-yellow p-6 shadow-brand transition-colors hover:bg-mrc-yellow-deep sm:-left-6"
              >
                <p className="text-3xl font-black text-mrc-blue-deep">
                  {RANKING.posiciones[0].puesto}
                </p>
                <p className="mt-1 text-xs font-bold uppercase leading-tight tracking-wide text-mrc-blue-deep/75">
                  {tr.texto(RANKING.posiciones[0].donde)}
                  <br />
                  {tr.texto(RANKING.fuente)}
                </p>
                <span className="mt-2 inline-flex items-center gap-1 text-[0.65rem] font-bold uppercase tracking-wide text-mrc-blue-deep/60 group-hover:text-mrc-blue-deep">
                  {T.nosotros.verRanking}
                  <ExternalLink className="h-3 w-3" />
                </span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ================= ÁREA DE MERCADEO — azul profundo ================= */}
      <section id="area" data-seccion="area-mercadeo" className="relative overflow-hidden bg-mrc-blue-deep py-16 sm:py-24">
        <div className="mrc-iso-grid mrc-iso-deriva absolute inset-0 opacity-60" />
        <div className="relative mx-auto max-w-7xl px-5 sm:px-6">
          <div className="grid items-center gap-12 sm:gap-14 lg:grid-cols-2 lg:gap-16">
            <div className="relative order-2 lg:order-1">
              <div data-aparecer="imagen" className="aspect-[4/3] overflow-hidden rounded-2xl">
                <img
                  src="https://images.unsplash.com/photo-1553877522-43269d4ea984?w=1000&q=80"
                  alt={T.area.imagenAlt}
                  loading="lazy"
                  className="hover-zoom h-full w-full object-cover"
                />
              </div>
              <a
                data-aparecer
                data-orden="6"
                href={QS_RANKING_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="group absolute -bottom-6 -right-4 rounded-2xl border border-mrc-yellow/30 bg-mrc-blue-ink p-6 shadow-brand transition-colors hover:border-mrc-yellow sm:-right-6"
              >
                <p className="text-4xl font-black text-mrc-yellow">
                  {RANKING.posiciones[2].puesto}
                </p>
                <p className="mt-1 text-xs font-bold uppercase leading-tight tracking-wide text-white/65">
                  {tr.texto(RANKING.posiciones[2].donde)}
                  <br />
                  {tr.texto(RANKING.fuente)}
                </p>
                <span className="mt-2 inline-flex items-center gap-1 text-[0.65rem] font-bold uppercase tracking-wide text-white/45 group-hover:text-mrc-yellow">
                  {T.nosotros.verRanking}
                  <ExternalLink className="h-3 w-3" />
                </span>
              </a>
            </div>

            <div className="order-1 lg:order-2">
              <p data-aparecer className="text-xs font-bold uppercase tracking-[0.22em] text-mrc-yellow">
                {T.area.antetitulo}
              </p>
              <h2 data-aparecer="titulo" data-orden="1" className="mt-3 text-[2rem] sm:text-4xl font-black leading-tight tracking-tight text-white md:text-5xl">
                <Cinetico texto={T.area.titulo} />
              </h2>
              <div data-aparecer="regla" data-orden="2" className="mrc-rule mt-5" />
              <p data-aparecer data-orden="3" className="mt-6 text-base sm:text-lg leading-relaxed text-white/75">
                {T.area.parrafo1}
              </p>
              <p data-aparecer data-orden="4" className="mt-4 text-base sm:text-lg leading-relaxed text-white/75">
                {T.area.parrafo2}
              </p>

              <div data-aparecer="hijos" className="mt-8 grid max-w-sm grid-cols-2 gap-4">
                {RANKING.posiciones.slice(0, 2).map((r) => (
                  <div
                    key={r.donde}
                    className="rounded-xl border border-white/10 bg-white/[0.06] p-4 text-center"
                  >
                    <p className="text-2xl font-black text-mrc-yellow">{r.puesto}</p>
                    <p className="text-xs font-medium text-white/60">{tr.texto(r.donde)}</p>
                  </div>
                ))}
              </div>

              <div data-aparecer data-orden="5" className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a
                  href={AREA_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-mrc-yellow px-6 py-3.5 text-sm font-bold uppercase tracking-wide text-mrc-blue-deep transition-colors hover:bg-mrc-yellow-deep"
                >
                  {T.area.visitar}
                  <ExternalLink className="h-4 w-4" />
                </a>
                <a
                  href={FACULTAD_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-white/25 px-6 py-3.5 text-sm font-bold uppercase tracking-wide text-white transition-colors hover:border-white hover:bg-white hover:text-mrc-blue-deep"
                >
                  {T.area.conoceFacultad}
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ====== OTRAS COSAS QUE DEBES CONOCER — subsección del Área ====== */}
      <section
        id="tambien-en-la-facultad"
        data-seccion="tambien-en-la-facultad"
        className="relative overflow-hidden bg-mrc-blue-ink py-16 sm:py-20"
      >
        <div className="mrc-iso-grid mrc-iso-deriva absolute inset-0 opacity-40" />
        <div className="relative mx-auto max-w-7xl px-5 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p data-aparecer className="text-xs font-bold uppercase tracking-[0.22em] text-mrc-yellow">
                {T.tambien.antetitulo}
              </p>
              <h3 data-aparecer data-orden="1" className="mt-3 text-2xl font-black leading-tight tracking-tight text-white sm:text-3xl">
                {T.tambien.titulo}
                <br className="hidden sm:block" /> {T.tambien.tituloSegundaLinea}
              </h3>
            </div>
            <p data-aparecer data-orden="2" className="max-w-sm text-sm leading-relaxed text-white/55">
              {T.tambien.texto}
            </p>
          </div>

          {/* Tarjeta MACC: el rosa de su marca entra como acento, no como ruido. */}
          <article data-aparecer data-orden="3" className="mt-10 overflow-hidden rounded-2xl bg-white shadow-brand sm:grid sm:grid-cols-[14rem_1fr]">
            <div className="flex items-center justify-center bg-[#ef4164] py-10 sm:py-0">
              <img
                src={recurso("brand/macc.png")}
                alt={T.tambien.maccLogoAlt}
                loading="lazy"
                className="h-28 w-28 sm:h-32 sm:w-32"
              />
            </div>

            <div className="p-7 sm:p-9">
              <p className="text-[0.7rem] font-bold uppercase tracking-[0.2em] text-mrc-gray">
                {T.tambien.maccEtiqueta}
              </p>
              <h4 className="mt-2 text-2xl font-black leading-tight tracking-tight text-mrc-blue-deep sm:text-3xl">
                Marketing and Creativity Club
              </h4>
              <div data-aparecer="regla" data-orden="2" className="mrc-rule mt-5" />
              <p data-aparecer data-orden="3" className="mt-6 text-base leading-relaxed text-mrc-gray">
                {T.tambien.maccTexto} <strong>{T.tambien.maccResaltado}</strong>.
              </p>
              <p className="mt-3 text-base leading-relaxed text-mrc-gray">
                {T.tambien.maccInscripciones}
              </p>

              <ul data-aparecer="hijos" className="mt-6 flex flex-wrap gap-2">
                {T.tambien.maccTemas.map(
                  (item) => (
                    <li
                      key={item}
                      className="rounded-full border border-[#ef4164]/25 bg-[#ef4164]/[0.07] px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide text-[#c62a4c]"
                    >
                      {item}
                    </li>
                  ),
                )}
              </ul>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <a
                  href={MACC.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-reveal inline-flex items-center justify-center gap-2 rounded-xl bg-[#ef4164] px-6 py-3.5 text-sm font-bold uppercase tracking-wide text-white transition-colors hover:bg-[#d62f4f]"
                >
                  <Linkedin className="h-4 w-4" />
                  {T.tambien.maccConocer}
                </a>
                <a
                  href={MACC.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-mrc-blue/15 px-6 py-3.5 text-sm font-bold uppercase tracking-wide text-mrc-blue transition-colors hover:border-mrc-blue hover:bg-mrc-blue hover:text-white"
                >
                  <Instagram className="h-4 w-4" />
                  @maccuniandes
                </a>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* ============ PROFESORES — Del paper al mercado ============ */}
      {SITIO.secciones.profesores === 'activo' && <TeaserProfesores />}

      {/* ============ QUÉ TE LLEVAS — claro ============ */}
      <section id="certificacion" data-seccion="que-te-llevas" className="bg-mrc-paper-alt py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-6">
          <div className="mb-10 grid items-end gap-6 sm:mb-14 sm:gap-8 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <p data-aparecer className="text-xs font-bold uppercase tracking-[0.22em] text-mrc-blue">
                {T.llevas.antetitulo}
              </p>
              <h2 data-aparecer="titulo" data-orden="1" className="mt-3 text-[2rem] sm:text-4xl font-black leading-tight tracking-tight text-mrc-blue-deep md:text-5xl">
                <Cinetico texto={T.llevas.titulo} />
              </h2>
              <div data-aparecer="regla" data-orden="2" className="mrc-rule mt-5" />
            </div>
            <div data-aparecer data-orden="3" className="relative rounded-2xl bg-mrc-blue-deep p-6 lg:mb-1">
              <Isotipo
                variant="blanco"
                className="pointer-events-none absolute -bottom-3 right-3 h-24 w-auto opacity-[0.08]"
              />
              <p className="relative text-sm leading-relaxed text-white/75">
                {T.llevas.certificacion}
              </p>
            </div>
          </div>

          <Desliza total={4} />
          <div data-aparecer="hijos" className={`${CARRUSEL} md:grid-cols-2 lg:grid-cols-4`}>
            {T.llevas.items.map((e, i) => ({ ...e, ...ENTREGABLES[i] })).map((e, i) => (
              <div
                key={e.titulo}
                className={`${CARRUSEL_ITEM} hover-lift group flex flex-col overflow-hidden rounded-2xl border border-mrc-blue/10 bg-white shadow-sm transition-colors hover:border-mrc-blue/30`}
              >
                <div className={`relative h-28 overflow-hidden ${e.fondo}`}>
                  <div className="mrc-iso-grid absolute inset-0 opacity-80" />
                  <Isotipo
                    armado
                    variant={e.iso}
                    className="pointer-events-none absolute -bottom-5 -right-3 h-32 w-auto opacity-[0.16] transition-transform duration-500 group-hover:scale-110"
                  />
                  <span
                    className={`absolute left-4 top-4 text-[0.62rem] font-black uppercase tracking-wider ${
                      e.iso === 'principal' ? 'text-mrc-blue-deep/70' : 'text-white/80'
                    }`}
                  >
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <e.icono
                    className={`absolute bottom-4 left-4 h-8 w-8 ${
                      e.iso === 'principal' ? 'text-mrc-blue-deep' : 'text-white'
                    }`}
                  />
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <h3 className="text-lg font-bold leading-snug text-mrc-blue-deep">
                    {e.titulo}
                  </h3>
                  <p className="mt-3 flex-1 text-sm leading-relaxed text-mrc-gray">{e.detalle}</p>
                  <p className="mt-5 border-t border-mrc-blue/10 pt-4 text-[0.7rem] font-bold uppercase tracking-wide text-mrc-blue">
                    {e.sirve}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= ALIADOS — banda clara, cierre de credibilidad ================= */}
      <section id="aliados" data-seccion="aliados" className="border-t border-mrc-blue/10 bg-white py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-6">
          <div className="grid items-end gap-6 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <p data-aparecer className="text-xs font-bold uppercase tracking-[0.22em] text-mrc-blue">
                {T.aliados.antetitulo}
              </p>
              <h2 data-aparecer="titulo" data-orden="1" className="mt-3 text-[2rem] sm:text-4xl font-black leading-tight tracking-tight text-mrc-blue-deep md:text-5xl">
                <Cinetico texto={T.aliados.titulo} />
              </h2>
              <div data-aparecer="regla" data-orden="2" className="mrc-rule mt-5" />
            </div>
            <p data-aparecer data-orden="3" className="text-base leading-relaxed text-mrc-gray lg:mb-1">
              {T.aliados.texto}
            </p>
          </div>

          <div data-aparecer="hijos" className="mt-10 grid grid-cols-2 gap-px sm:mt-14 overflow-hidden rounded-2xl border border-mrc-blue/10 bg-mrc-blue/10 sm:grid-cols-3 lg:grid-cols-5">
            {ALIADOS.map((aliado) => (
              <div
                key={aliado.logo}
                className="group flex h-24 items-center justify-center bg-white px-4 sm:h-28 sm:px-6"
                title={aliado.nombre}
              >
                <LogoAliado src={recurso(aliado.logo)} nombre={aliado.nombre} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= CTA FINAL — amarillo de acento ================= */}
      <section id="unete" data-seccion="unete" className="bg-mrc-yellow py-16 sm:py-24">
        <div className="mx-auto max-w-4xl px-5 text-center sm:px-6">
          <div data-aparecer="iso">
            <Isotipo armado variant="principal" className="mx-auto h-14 w-auto overflow-visible" />
          </div>
          <h2 data-aparecer="titulo" data-orden="1" className="mt-8 text-[2rem] sm:text-4xl font-black leading-tight tracking-tight text-mrc-blue-deep md:text-5xl">
            <Cinetico texto={T.unete.titulo} />
          </h2>
          <p data-aparecer data-orden="2" className="mx-auto mt-5 max-w-2xl text-base sm:text-lg font-medium text-mrc-blue-deep/75">
            {T.unete.texto}
          </p>
          <div data-aparecer data-orden="3" className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
            <a
              href={CLUB_FORM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-reveal inline-flex items-center justify-center gap-2 rounded-xl bg-mrc-blue-deep px-8 py-4 text-base font-bold uppercase tracking-wide text-white transition-colors hover:bg-mrc-blue"
            >
              {T.unete.club}
              <ExternalLink className="h-5 w-5" />
            </a>
            <button
              type="button"
              onClick={() => setSessionDialogOpen(true)}
              className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-mrc-blue-deep px-8 py-4 text-base font-bold uppercase tracking-wide text-mrc-blue-deep transition-colors hover:bg-mrc-blue-deep hover:text-mrc-yellow"
            >
              <Video className="h-5 w-5" />
              {T.unete.sesion}
            </button>
          </div>
        </div>
      </section>


      {/* ================= DIÁLOGO: detalle de sesión ================= */}
      <Dialog open={!!selectedEvent} onOpenChange={() => setSelectedEvent(null)}>
        <DialogContent className="max-h-[90svh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl border-mrc-blue/15 bg-white text-mrc-ink">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black text-mrc-blue-deep">
              {selectedEvent && tr.texto(selectedEvent.title)}
            </DialogTitle>
            <DialogDescription className="text-mrc-gray">
              {selectedEvent && llenar(T.detalle.semana, { n: selectedEvent.week })}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="relative aspect-video overflow-hidden rounded-xl">
              <img
                src={selectedEvent?.image}
                alt=""
                className="h-full w-full object-cover"
              />
              {selectedEvent && (
                <span
                  className={`absolute right-3 top-3 rounded-full border bg-white px-3 py-1 text-[0.62rem] font-bold uppercase tracking-wide ${TYPE_STYLES[selectedEvent.type]}`}
                >
                  {T.agenda.modalidad[MODALIDAD[selectedEvent.type]]}
                </span>
              )}
            </div>

            <p className="text-mrc-gray">{selectedEvent && tr.texto(selectedEvent.description)}</p>

            <div className="space-y-3 rounded-xl bg-mrc-paper-alt p-4 text-sm">
              <div className="flex items-center gap-3 text-mrc-ink">
                <Calendar className="h-4 w-4 text-mrc-blue" />
                <span className="font-medium">{selectedEvent && tr.texto(selectedEvent.date)}</span>
              </div>
              <div className="flex items-center gap-3 text-mrc-ink">
                <Clock className="h-4 w-4 text-mrc-blue" />
                <span className="font-medium">{selectedEvent && tr.texto(selectedEvent.time)}</span>
              </div>
              <div className="flex items-center gap-3 text-mrc-ink">
                <User className="h-4 w-4 text-mrc-blue" />
                <span className="font-medium">{selectedEvent && tr.texto(selectedEvent.speaker)}</span>
              </div>
              {selectedEvent?.room && (
                <div className="flex items-center gap-3 text-mrc-ink">
                  <MapPin className="h-4 w-4 text-mrc-blue" />
                  <span className="font-medium">{tr.texto(selectedEvent.room)}</span>
                </div>
              )}
            </div>

            <Button
              onClick={() => {
                if (selectedEvent) {
                  setSessionForm((f) => ({ ...f, sesion: selectedEvent.id.toString() }));
                }
                setSelectedEvent(null);
                setSessionDialogOpen(true);
              }}
              className="w-full bg-mrc-blue py-6 text-base font-bold text-white hover:bg-mrc-blue-deep"
            >
              {T.detalle.inscribirme}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ================= DIÁLOGO: inscripción a sesión ================= */}
      <Dialog open={sessionDialogOpen} onOpenChange={setSessionDialogOpen}>
        <DialogContent className="max-h-[90svh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border-mrc-blue/15 bg-white text-mrc-ink">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black text-mrc-blue-deep">
              {T.inscripcion.titulo}
            </DialogTitle>
            <DialogDescription className="text-mrc-gray">
              {T.inscripcion.descripcion}
            </DialogDescription>
          </DialogHeader>

          {sessionSuccess ? (
            <div className="py-8 text-center">
              <CheckCircle className="mx-auto mb-4 h-16 w-16 text-mrc-blue" />
              <h3 className="text-xl font-bold text-mrc-blue-deep">{T.inscripcion.exito}</h3>
              <p className="mt-1 text-mrc-gray">{T.inscripcion.exitoTexto}</p>
            </div>
          ) : (
            <form className="space-y-4" onSubmit={handleSessionSubmit}>
              <div>
                <label
                  htmlFor="nombre"
                  className="mb-1 block text-sm font-semibold text-mrc-ink"
                >
                  {T.inscripcion.nombre}
                </label>
                <input
                  id="nombre"
                  type="text"
                  required
                  value={sessionForm.nombre}
                  onChange={(e) => setSessionForm({ ...sessionForm, nombre: e.target.value })}
                  className={inputClass}
                  placeholder={T.inscripcion.nombreEjemplo}
                />
              </div>
              <div>
                <label
                  htmlFor="correo"
                  className="mb-1 block text-sm font-semibold text-mrc-ink"
                >
                  {T.inscripcion.correo}
                </label>
                <input
                  id="correo"
                  type="email"
                  required
                  value={sessionForm.email}
                  onChange={(e) => setSessionForm({ ...sessionForm, email: e.target.value })}
                  className={inputClass}
                  placeholder={T.inscripcion.correoEjemplo}
                />
              </div>
              <div>
                <label
                  htmlFor="sesion"
                  className="mb-1 block text-sm font-semibold text-mrc-ink"
                >
                  {T.inscripcion.sesion}
                </label>
                <select
                  id="sesion"
                  required
                  value={sessionForm.sesion}
                  onChange={(e) => setSessionForm({ ...sessionForm, sesion: e.target.value })}
                  className={inputClass}
                >
                  <option value="">{T.inscripcion.eligeSesion}</option>
                  {allEvents.map((event) => (
                    <option key={event.id} value={event.id}>
                      {llenar(T.inscripcion.opcion, {
                        n: event.week,
                        titulo: tr.texto(event.title),
                        fecha: tr.texto(event.date),
                      })}
                    </option>
                  ))}
                </select>
              </div>

              {sessionError && (
                <p className="rounded-lg bg-mrc-orange/10 px-3 py-2 text-sm font-medium text-mrc-orange-deep">
                  {sessionError}
                </p>
              )}

              <Button
                type="submit"
                disabled={sessionSubmitting}
                className="w-full bg-mrc-blue py-6 text-base font-bold text-white hover:bg-mrc-blue-deep disabled:opacity-60"
              >
                <span className="flex items-center gap-2">
                  <Send className="h-4 w-4" />
                  {sessionSubmitting ? T.inscripcion.enviando : T.inscripcion.confirmar}
                </span>
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>

    </>
  );
}

/**
 * Logo de aliado con tamaño visual parejo: todos ocupan más o menos la misma
 * área, así un logo cuadrado no se ve diminuto junto a uno muy ancho. Va sobre
 * la celda blanca, que funciona como reserva para logos con fondo sólido.
 */
function LogoAliado({ src, nombre }: { src: string; nombre: string }) {
  const [alto, setAlto] = useState<number | null>(null);
  return (
    <img
      src={src}
      alt={nombre}
      loading="lazy"
      onLoad={(e) => {
        const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
        if (w && h) setAlto(Math.min(56, Math.sqrt(4600 / (w / h))));
      }}
      style={alto ? { height: alto } : undefined}
      className={`${alto ? '' : 'h-10'} w-auto max-w-full object-contain opacity-70 grayscale transition duration-300 group-hover:opacity-100 group-hover:grayscale-0`}
    />
  );
}

/** Número de palabras de un texto (para encadenar el titular cinético). */
const palabras = (texto: string) => texto.trim().split(/\s+/).filter(Boolean).length;

/** Cada palabra sube desde una máscara, en cadena desde la posición `desde`. */
function Palabras({ texto, desde }: { texto: string; desde: number }) {
  const lista = texto.trim().split(/\s+/).filter(Boolean);
  return (
    <>
      {lista.map((p, i) => (
        <span key={`${p}-${i}`}>
          {i > 0 && ' '}
          <span className="mrc-palabra">
            <span style={{ '--i': desde + i } as CSSProperties}>{p}</span>
          </span>
        </span>
      ))}
    </>
  );
}

/** Cifra que cuenta desde cero cuando entra en pantalla ("12+" conserva el +). */
function Cifra({ valor, retraso }: { valor: string; retraso: number }) {
  const [ref, visible] = useEnVista<HTMLParagraphElement>();
  const numero = parseInt(valor, 10);
  const sufijo = valor.replace(/^\d+/, '');
  const [listo, setListo] = useState(false);
  useEffect(() => {
    if (!visible) return;
    const t = window.setTimeout(() => setListo(true), retraso);
    return () => window.clearTimeout(t);
  }, [visible, retraso]);
  const actual = useConteo(numero, listo, 1300);
  return (
    <p ref={ref} className="text-4xl font-black tabular-nums text-mrc-blue md:text-5xl">
      {actual}
      {sufijo}
    </p>
  );
}

/** Título de sección: cada palabra sube desde su máscara cuando el título entra en pantalla. */
function Cinetico({ texto }: { texto: string }) {
  const lista = texto.trim().split(/\s+/).filter(Boolean);
  return (
    <>
      {lista.map((p, i) => (
        <span key={`${p}-${i}`}>
          {i > 0 && ' '}
          <span className="mrc-palabra mrc-palabra-espera">
            <span style={{ '--i': i } as CSSProperties}>{p}</span>
          </span>
        </span>
      ))}
    </>
  );
}
