// src/components/usuario/UsuarioDashboardClient.tsx
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Alert } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { PriorityBadge, StatusBadge } from '@/components/tickets/StatusBadges';
import { TicketDetailModal } from '@/components/tickets/TicketDetailModal';

interface UsuarioDashboardClientProps {
  userName: string;
}

type EstadoTicket = 'ABIERTO' | 'EN_PROGRESO' | 'PENDIENTE' | 'RESUELTO' | 'CERRADO';
type PrioridadTicket = 'BAJA' | 'MEDIA' | 'ALTA' | 'CRITICA';

interface CatalogItem {
  id: string;
  nombre: string;
  color?: string | null;
}

interface CatalogsResponse {
  categorias: CatalogItem[];
  departamentos: CatalogItem[];
  empleados: Array<{ id: string; nombre: string; correo: string }>;
  roles: Array<{ id: string; clave: string; nombre: string }>;
}

interface Ticket {
  id: string;
  numeroTicket: string;
  titulo: string;
  descripcion: string;
  estado: EstadoTicket;
  prioridad: PrioridadTicket;
  creado_en: string;
  calificacion?: number | null;
  categoria: { id: string; nombre: string; color?: string | null } | null;
  departamento: { id: string; nombre: string } | null;
  creadoPor: { id: string; nombre: string; correo: string } | null;
  asignadoA: { id: string; nombre: string; correo: string } | null;
  _count?: { comentarios: number; historialTickets: number };
}

interface TicketsResponse {
  tickets: Ticket[];
}

const ESTADOS: EstadoTicket[] = ['ABIERTO', 'EN_PROGRESO', 'PENDIENTE', 'RESUELTO', 'CERRADO'];

const ESTADO_LABEL: Record<EstadoTicket, string> = {
  ABIERTO: 'Abierto',
  EN_PROGRESO: 'En Progreso',
  PENDIENTE: 'Pendiente',
  RESUELTO: 'Resuelto',
  CERRADO: 'Cerrado',
};

const ESTADO_BAR_COLOR: Record<EstadoTicket, string> = {
  ABIERTO: 'bg-sky-500',
  EN_PROGRESO: 'bg-indigo-500',
  PENDIENTE: 'bg-amber-500',
  RESUELTO: 'bg-emerald-500',
  CERRADO: 'bg-slate-500',
};

const STEPPER_STEPS: Array<{ key: EstadoTicket; label: string }> = [
  { key: 'ABIERTO', label: 'Abierto' },
  { key: 'EN_PROGRESO', label: 'En Progreso' },
  { key: 'PENDIENTE', label: 'Pendiente' },
  { key: 'RESUELTO', label: 'Resuelto' },
];

const STEPPER_INDEX: Record<EstadoTicket, number> = {
  ABIERTO: 0,
  EN_PROGRESO: 1,
  PENDIENTE: 2,
  RESUELTO: 3,
  CERRADO: 3,
};

const SUPPORT_TIPS: Array<{ title: string; body: string }> = [
  {
    title: 'Describe el problema con detalle',
    body: 'Incluye pasos para reproducirlo, mensajes de error y el momento en que ocurrió.',
  },
  {
    title: 'Revisa el historial',
    body: 'Abre el detalle del ticket para seguir la línea de tiempo y las respuestas del equipo.',
  },
  {
    title: 'Califica cuando se resuelva',
    body: 'Tu calificación nos ayuda a mejorar la atención y priorizar futuras solicitudes.',
  },
];

function formatFecha(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function Stars({ value }: { value: number }) {
  const rounded = Math.max(0, Math.min(5, Math.round(value)));
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`Calificación ${rounded} de 5`}>
      {Array.from({ length: 5 }).map((_, index) => (
        <span
          key={index}
          aria-hidden="true"
          className={index < rounded ? 'text-amber-500' : 'text-muted-foreground/40'}
        >
          ★
        </span>
      ))}
    </span>
  );
}

function TicketStepper({ estado }: { estado: EstadoTicket }) {
  const currentIndex = STEPPER_INDEX[estado];
  const isClosed = estado === 'CERRADO';

  return (
    <ol
      className="flex items-center gap-1 sm:gap-2"
      aria-label={`Progreso del ticket: ${ESTADO_LABEL[estado]}`}
    >
      {STEPPER_STEPS.map((step, index) => {
        const isCompleted = index < currentIndex || (index === currentIndex && isClosed);
        const isCurrent = index === currentIndex && !isClosed;
        const isLast = index === STEPPER_STEPS.length - 1;

        return (
          <li key={step.key} className="flex min-w-0 flex-1 items-center gap-1 sm:gap-2">
            <div className="flex min-w-0 flex-col items-center gap-1">
              <motion.span
                initial={false}
                animate={{
                  scale: isCurrent ? 1.15 : 1,
                  backgroundColor: isCompleted
                    ? 'rgb(16 185 129)'
                    : isCurrent
                      ? 'rgb(99 102 241)'
                      : 'rgb(148 163 184)',
                }}
                transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-white"
                aria-hidden="true"
              >
                {isCompleted ? '✓' : index + 1}
              </motion.span>
              <span
                className={
                  isCurrent
                    ? 'truncate text-[10px] font-semibold text-foreground sm:text-xs'
                    : isCompleted
                      ? 'truncate text-[10px] font-medium text-emerald-600 dark:text-emerald-400 sm:text-xs'
                      : 'truncate text-[10px] text-muted-foreground sm:text-xs'
                }
              >
                {step.label}
              </span>
            </div>
            {!isLast ? (
              <div className="mb-4 h-0.5 flex-1 overflow-hidden rounded-full bg-muted">
                <motion.div
                  initial={false}
                  animate={{ width: index < currentIndex ? '100%' : '0%' }}
                  transition={{ duration: 0.4, ease: 'easeOut' }}
                  className="h-full rounded-full bg-emerald-500"
                />
              </div>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

export function UsuarioDashboardClient({ userName }: UsuarioDashboardClientProps) {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [catalogs, setCatalogs] = useState<CatalogsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  const [estadoFilter, setEstadoFilter] = useState<string>('');
  const [categoriaFilter, setCategoriaFilter] = useState<string>('');
  const [search, setSearch] = useState('');

  const [detailTicketId, setDetailTicketId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [ticketsRes, catalogsRes] = await Promise.all([
        fetch('/api/tickets', { cache: 'no-store' }),
        fetch('/api/catalogs', { cache: 'no-store' }),
      ]);

      if (!ticketsRes.ok) {
        const body = await ticketsRes.json().catch(() => null);
        throw new Error(body?.error ?? 'No se pudieron cargar tus tickets');
      }
      if (!catalogsRes.ok) {
        const body = await catalogsRes.json().catch(() => null);
        throw new Error(body?.error ?? 'No se pudieron cargar los catálogos');
      }

      const ticketsData = (await ticketsRes.json()) as TicketsResponse;
      const catalogsData = (await catalogsRes.json()) as CatalogsResponse;

      setTickets(ticketsData.tickets ?? []);
      setCatalogs(catalogsData);
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : 'Error al cargar datos',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const refreshTickets = useCallback(async () => {
    try {
      const res = await fetch('/api/tickets', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as TicketsResponse;
      setTickets(data.tickets ?? []);
    } catch {
      // silencioso
    }
  }, []);

  const summary = useMemo(() => {
    const totales = tickets.length;
    const activos = tickets.filter(
      (t) => t.estado === 'ABIERTO' || t.estado === 'EN_PROGRESO' || t.estado === 'PENDIENTE',
    ).length;
    const resueltos = tickets.filter(
      (t) => t.estado === 'RESUELTO' || t.estado === 'CERRADO',
    ).length;
    return { totales, activos, resueltos };
  }, [tickets]);

  const estadoBreakdown = useMemo(() => {
    const counts = new Map<EstadoTicket, number>();
    ESTADOS.forEach((estado) => counts.set(estado, 0));
    tickets.forEach((ticket) => {
      counts.set(ticket.estado, (counts.get(ticket.estado) ?? 0) + 1);
    });
    const total = tickets.length || 1;
    return ESTADOS.map((estado) => {
      const count = counts.get(estado) ?? 0;
      return {
        estado,
        count,
        percentage: Math.round((count / total) * 100),
      };
    });
  }, [tickets]);

  const categoryChips = useMemo(() => {
    const map = new Map<string, { id: string; nombre: string; count: number }>();
    tickets.forEach((ticket) => {
      const id = ticket.categoria?.id ?? '__sin_categoria__';
      const nombre = ticket.categoria?.nombre ?? 'Sin categoría';
      const existing = map.get(id);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(id, { id, nombre, count: 1 });
      }
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    const term = search.trim().toLowerCase();

    return tickets.filter((ticket) => {
      if (estadoFilter && ticket.estado !== estadoFilter) return false;
      if (categoriaFilter) {
        const ticketCategoryId = ticket.categoria?.id ?? '__sin_categoria__';
        if (ticketCategoryId !== categoriaFilter) return false;
      }
      if (term) {
        const haystack = [
          ticket.numeroTicket,
          ticket.titulo,
          ticket.descripcion,
          ticket.categoria?.nombre ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      return true;
    });
  }, [tickets, estadoFilter, categoriaFilter, search]);

  const hasActiveFilters = Boolean(estadoFilter || categoriaFilter || search.trim());

  const clearFilters = useCallback(() => {
    setEstadoFilter('');
    setCategoriaFilter('');
    setSearch('');
  }, []);

  const toggleCategoriaFilter = useCallback((id: string) => {
    setCategoriaFilter((prev) => (prev === id ? '' : id));
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Hero */}
        <motion.header
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Mis Tickets
            </h1>
            <p className="text-sm text-muted-foreground">
              Hola, {userName}. Consulta el estado de tus solicitudes y explora su historial.
            </p>
          </div>
          <Button
            type="button"
            size="lg"
            disabled
            title="La creación de tickets está deshabilitada en modo demo"
            aria-disabled="true"
          >
            Nuevo Ticket (Modo Demo)
          </Button>
        </motion.header>

        {/* Banner Modo Demo */}
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.05, ease: 'easeOut' }}
          className="mb-6"
        >
          <Alert className="border-sky-500/40 bg-sky-500/10 text-sky-800 dark:text-sky-300">
            <div className="flex flex-col gap-1">
              <span className="text-sm font-semibold">Estás en Modo Demo</span>
              <span className="text-sm">
                La creación de nuevos tickets está deshabilitada para evitar saturar la base de
                datos. Puedes explorar tus tickets, filtrarlos, revisar la línea de tiempo, agregar
                comentarios y calificar los tickets resueltos.
              </span>
            </div>
          </Alert>
        </motion.div>

        <AnimatePresence>
          {feedback ? (
            <motion.div
              key="feedback"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="mb-6 overflow-hidden"
            >
              <Alert
                className={
                  feedback.type === 'error'
                    ? 'border-destructive/50 bg-destructive/10 text-destructive'
                    : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                }
              >
                <div className="flex items-start justify-between gap-4">
                  <span className="text-sm">{feedback.message}</span>
                  <button
                    type="button"
                    onClick={() => setFeedback(null)}
                    className="text-xs font-medium underline-offset-2 hover:underline"
                    aria-label="Cerrar notificación"
                  >
                    Cerrar
                  </button>
                </div>
              </Alert>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Layout 2 columnas */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Columna izquierda */}
          <div className="flex flex-col gap-6 lg:col-span-8">
            {/* Filtros */}
            <Card>
              <CardContent className="p-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="usuario-filtro-estado"
                      className="text-sm font-medium text-foreground"
                    >
                      Estado
                    </label>
                    <select
                      id="usuario-filtro-estado"
                      value={estadoFilter}
                      onChange={(e) => setEstadoFilter(e.target.value)}
                      className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    >
                      <option value="">Todos</option>
                      {ESTADOS.map((estado) => (
                        <option key={estado} value={estado}>
                          {ESTADO_LABEL[estado]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <label
                      htmlFor="usuario-filtro-search"
                      className="text-sm font-medium text-foreground"
                    >
                      Buscar
                    </label>
                    <Input
                      id="usuario-filtro-search"
                      type="search"
                      placeholder="Número, título, categoría…"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>
                </div>

                <AnimatePresence>
                  {hasActiveFilters ? (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <span className="text-xs text-muted-foreground">
                          {filteredTickets.length} de {tickets.length} tickets
                        </span>
                        <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
                          Limpiar filtros
                        </Button>
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </CardContent>
            </Card>

            {/* Historial de tickets */}
            <section aria-label="Historial de tickets" className="space-y-4">
              {loading ? (
                <Card>
                  <CardContent className="p-8 text-center text-sm text-muted-foreground">
                    Cargando tus tickets…
                  </CardContent>
                </Card>
              ) : filteredTickets.length === 0 ? (
                <Card>
                  <CardContent className="p-8 text-center text-sm text-muted-foreground">
                    {tickets.length === 0
                      ? 'Aún no tienes tickets registrados en esta demo.'
                      : 'No hay tickets que coincidan con los filtros seleccionados.'}
                  </CardContent>
                </Card>
              ) : (
                <AnimatePresence mode="popLayout">
                  {filteredTickets.map((ticket) => (
                    <motion.div
                      key={ticket.id}
                      layout
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.25, ease: 'easeOut' }}
                    >
                      <Card className="overflow-hidden">
                        <CardContent className="p-4 sm:p-5">
                          <div className="flex flex-col gap-4">
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono text-xs text-muted-foreground">
                                    {ticket.numeroTicket}
                                  </span>
                                  <StatusBadge status={ticket.estado} />
                                  <PriorityBadge priority={ticket.prioridad} />
                                </div>
                                <h3 className="mt-1.5 truncate text-base font-semibold text-foreground">
                                  {ticket.titulo}
                                </h3>
                                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                                  {ticket.descripcion}
                                </p>
                              </div>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setDetailTicketId(ticket.id)}
                                className="shrink-0"
                              >
                                Ver historial y detalle
                              </Button>
                            </div>

                            {/* Stepper de estado */}
                            <div className="rounded-md border border-border/60 bg-muted/30 px-3 py-3">
                              <TicketStepper estado={ticket.estado} />
                            </div>

                            <div className="grid grid-cols-1 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2 lg:grid-cols-4">
                              <div className="flex items-center gap-1.5 text-muted-foreground">
                                <span className="font-medium text-foreground">Categoría:</span>
                                <span className="truncate">
                                  {ticket.categoria?.nombre ?? 'Sin categoría'}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 text-muted-foreground">
                                <span className="font-medium text-foreground">Asignado:</span>
                                <span className="truncate">
                                  {ticket.asignadoA?.nombre ?? 'Por asignar'}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 text-muted-foreground">
                                <span className="font-medium text-foreground">Fecha:</span>
                                <span>{formatFecha(ticket.creado_en)}</span>
                              </div>
                              <div className="flex items-center gap-1.5 text-muted-foreground">
                                <span className="font-medium text-foreground">Comentarios:</span>
                                <span>{ticket._count?.comentarios ?? 0}</span>
                              </div>
                            </div>

                            {typeof ticket.calificacion === 'number' && ticket.calificacion > 0 ? (
                              <>
                                <Separator />
                                <div className="flex items-center gap-2 text-sm">
                                  <span className="font-medium text-foreground">
                                    Tu calificación:
                                  </span>
                                  <Stars value={ticket.calificacion} />
                                  <span className="text-muted-foreground">
                                    ({ticket.calificacion}/5)
                                  </span>
                                </div>
                              </>
                            ) : null}
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}
            </section>
          </div>

          {/* Columna derecha: Resumen y Centro de Ayuda */}
          <aside className="flex flex-col gap-6 lg:col-span-4">
            {/* KPIs */}
            <motion.section
              aria-label="Resumen"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-1"
            >
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Totales
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <motion.p
                    key={summary.totales}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.25 }}
                    className="text-3xl font-semibold text-foreground"
                  >
                    {summary.totales}
                  </motion.p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Activos
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <motion.p
                    key={summary.activos}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.25 }}
                    className="text-3xl font-semibold text-foreground"
                  >
                    {summary.activos}
                  </motion.p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Resueltos
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <motion.p
                    key={summary.resueltos}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.25 }}
                    className="text-3xl font-semibold text-foreground"
                  >
                    {summary.resueltos}
                  </motion.p>
                </CardContent>
              </Card>
            </motion.section>

            {/* Desglose por estado */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Desglose por estado</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {estadoBreakdown.map(({ estado, count, percentage }) => (
                  <div key={estado} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-foreground">{ESTADO_LABEL[estado]}</span>
                      <span className="text-muted-foreground">
                        {count} · {percentage}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${percentage}%` }}
                        transition={{ duration: 0.6, ease: 'easeOut' }}
                        className={`h-full rounded-full ${ESTADO_BAR_COLOR[estado]}`}
                      />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Chips de categorías */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Filtrar por categoría</CardTitle>
              </CardHeader>
              <CardContent>
                {categoryChips.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Aún no hay categorías disponibles en tus tickets.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {categoryChips.map((chip) => {
                      const active = categoriaFilter === chip.id;
                      return (
                        <motion.button
                          key={chip.id}
                          type="button"
                          onClick={() => toggleCategoriaFilter(chip.id)}
                          whileTap={{ scale: 0.96 }}
                          aria-pressed={active}
                          className={
                            active
                              ? 'inline-flex items-center gap-1.5 rounded-full border border-primary bg-primary px-3 py-1 text-xs font-medium text-primary-foreground transition-colors'
                              : 'inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-foreground transition-colors hover:bg-muted'
                          }
                        >
                          <span>{chip.nombre}</span>
                          <span
                            className={
                              active
                                ? 'rounded-full bg-primary-foreground/20 px-1.5 text-[10px]'
                                : 'rounded-full bg-muted px-1.5 text-[10px] text-muted-foreground'
                            }
                          >
                            {chip.count}
                          </span>
                        </motion.button>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Centro de ayuda */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Centro de Ayuda</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {SUPPORT_TIPS.map((tip) => (
                  <div
                    key={tip.title}
                    className="rounded-md border border-border/60 bg-muted/30 p-3"
                  >
                    <p className="text-sm font-medium text-foreground">{tip.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{tip.body}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </aside>
        </div>
      </div>

      <AnimatePresence>
        {detailTicketId ? (
          <TicketDetailModal
            ticketId={detailTicketId}
            userRole="USUARIO"
            onClose={() => setDetailTicketId(null)}
            onUpdated={() => {
              void refreshTickets();
            }}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}
