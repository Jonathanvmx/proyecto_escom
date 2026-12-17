// src/components/empleado/EmpleadoDashboardClient.tsx
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Alert } from '@/components/ui/alert';
import { PriorityBadge, StatusBadge } from '@/components/tickets/StatusBadges';
import { TicketDetailModal } from '@/components/tickets/TicketDetailModal';

type UserRole = 'ADMIN' | 'EMPLEADO';

interface EmpleadoDashboardClientProps {
  currentUserId: string;
  userName: string;
  userRole: UserRole;
}

type EstadoTicket = 'ABIERTO' | 'EN_PROGRESO' | 'PENDIENTE' | 'RESUELTO' | 'CERRADO';
type PrioridadTicket = 'BAJA' | 'MEDIA' | 'ALTA' | 'CRITICA';
type QueueTab = 'todos' | 'mios' | 'sin_asignar';
type ViewMode = 'cola' | 'kanban';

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
  categoria: { id: string; nombre: string; color?: string | null } | null;
  departamento: { id: string; nombre: string } | null;
  creadoPor: { id: string; nombre: string; correo: string } | null;
  asignadoA: { id: string; nombre: string; correo: string } | null;
  _count?: { comentarios: number; historialTickets: number };
}

interface TicketsResponse {
  tickets: Ticket[];
}

const PRIORIDADES: PrioridadTicket[] = ['BAJA', 'MEDIA', 'ALTA', 'CRITICA'];
const ESTADOS: EstadoTicket[] = ['ABIERTO', 'EN_PROGRESO', 'PENDIENTE', 'RESUELTO', 'CERRADO'];
const KANBAN_COLUMNS: EstadoTicket[] = ['ABIERTO', 'EN_PROGRESO', 'PENDIENTE', 'RESUELTO'];

const PRIORIDAD_LABEL: Record<PrioridadTicket, string> = {
  BAJA: 'Baja',
  MEDIA: 'Media',
  ALTA: 'Alta',
  CRITICA: 'Crítica',
};

const ESTADO_LABEL: Record<EstadoTicket, string> = {
  ABIERTO: 'Abierto',
  EN_PROGRESO: 'En Progreso',
  PENDIENTE: 'Pendiente',
  RESUELTO: 'Resuelto',
  CERRADO: 'Cerrado',
};

const KANBAN_ACCENT: Record<EstadoTicket, string> = {
  ABIERTO: 'border-t-sky-500',
  EN_PROGRESO: 'border-t-amber-500',
  PENDIENTE: 'border-t-violet-500',
  RESUELTO: 'border-t-emerald-500',
  CERRADO: 'border-t-slate-500',
};

function formatFecha(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
}

const cardMotion = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.2 },
};

export function EmpleadoDashboardClient({
  currentUserId,
  userName,
  userRole,
}: EmpleadoDashboardClientProps) {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [catalogs, setCatalogs] = useState<CatalogsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyTicketId, setBusyTicketId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [viewMode, setViewMode] = useState<ViewMode>('cola');
  const [queueTab, setQueueTab] = useState<QueueTab>('todos');
  const [estadoFilter, setEstadoFilter] = useState<string>('');
  const [prioridadFilter, setPrioridadFilter] = useState<string>('');
  const [search, setSearch] = useState('');
  const [detailTicketId, setDetailTicketId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [ticketsRes, catalogsRes] = await Promise.all([
        fetch('/api/tickets?scope=all', { cache: 'no-store' }),
        fetch('/api/catalogs', { cache: 'no-store' }),
      ]);

      if (!ticketsRes.ok) {
        const body = await ticketsRes.json().catch(() => null);
        throw new Error(body?.error ?? 'No se pudieron cargar los tickets');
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
      const res = await fetch('/api/tickets?scope=all', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as TicketsResponse;
      setTickets(data.tickets ?? []);
    } catch {
      // silencioso: el feedback principal ya se maneja en las acciones
    }
  }, []);

  const patchTicket = useCallback(
    async (ticketId: string, payload: Record<string, unknown>, successMessage: string) => {
      setBusyTicketId(ticketId);
      setFeedback(null);
      try {
        const res = await fetch(`/api/tickets/${ticketId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const body = await res.json().catch(() => null);
          throw new Error(body?.error ?? 'No se pudo actualizar el ticket');
        }

        setFeedback({ type: 'success', message: successMessage });
        await refreshTickets();
      } catch (error) {
        setFeedback({
          type: 'error',
          message: error instanceof Error ? error.message : 'Error al actualizar el ticket',
        });
      } finally {
        setBusyTicketId(null);
      }
    },
    [refreshTickets],
  );

  const kpis = useMemo(() => {
    const asignadosAMi = tickets.filter((t) => t.asignadoA?.id === currentUserId).length;
    const pendientes = tickets.filter((t) => t.estado === 'PENDIENTE').length;
    const enProgreso = tickets.filter((t) => t.estado === 'EN_PROGRESO').length;
    const resueltos = tickets.filter((t) => t.estado === 'RESUELTO' || t.estado === 'CERRADO').length;
    const total = tickets.length;
    const progreso = total > 0 ? Math.round((resueltos / total) * 100) : 0;
    return { asignadosAMi, pendientes, enProgreso, resueltos, total, progreso };
  }, [tickets, currentUserId]);

  const urgentTickets = useMemo(
    () =>
      tickets.filter(
        (t) =>
          (t.prioridad === 'CRITICA' || t.prioridad === 'ALTA') &&
          t.estado !== 'RESUELTO' &&
          t.estado !== 'CERRADO',
      ),
    [tickets],
  );

  const filteredTickets = useMemo(() => {
    const term = search.trim().toLowerCase();

    return tickets.filter((ticket) => {
      if (queueTab === 'mios' && ticket.asignadoA?.id !== currentUserId) return false;
      if (queueTab === 'sin_asignar' && ticket.asignadoA) return false;
      if (estadoFilter && ticket.estado !== estadoFilter) return false;
      if (prioridadFilter && ticket.prioridad !== prioridadFilter) return false;

      if (term) {
        const haystack = [
          ticket.numeroTicket,
          ticket.titulo,
          ticket.descripcion,
          ticket.creadoPor?.nombre ?? '',
          ticket.categoria?.nombre ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(term)) return false;
      }

      return true;
    });
  }, [tickets, queueTab, estadoFilter, prioridadFilter, search, currentUserId]);

  const kanbanColumns = useMemo(() => {
    const map = new Map<EstadoTicket, Ticket[]>();
    KANBAN_COLUMNS.forEach((estado) => map.set(estado, []));
    filteredTickets.forEach((ticket) => {
      const bucket = map.get(ticket.estado);
      if (bucket) bucket.push(ticket);
    });
    return map;
  }, [filteredTickets]);

  const queueTabs: Array<{ key: QueueTab; label: string }> = [
    { key: 'todos', label: 'Todos' },
    { key: 'mios', label: 'Mis Tickets' },
    { key: 'sin_asignar', label: 'Sin Asignar' },
  ];

  const kpiCards = [
    { label: 'Asignados a mí', value: kpis.asignadosAMi, accent: 'text-sky-600 dark:text-sky-400' },
    { label: 'Pendientes', value: kpis.pendientes, accent: 'text-violet-600 dark:text-violet-400' },
    { label: 'En Progreso', value: kpis.enProgreso, accent: 'text-amber-600 dark:text-amber-400' },
    { label: 'Resueltos', value: kpis.resueltos, accent: 'text-emerald-600 dark:text-emerald-400' },
  ];

  const renderTicketActions = (ticket: Ticket, compact = false) => {
    const isBusy = busyTicketId === ticket.id;
    const isUnassigned = !ticket.asignadoA;

    return (
      <div className="flex flex-wrap items-center gap-2">
        {isUnassigned ? (
          <Button
            type="button"
            size="sm"
            disabled={isBusy}
            onClick={() =>
              void patchTicket(
                ticket.id,
                { asignadoAId: currentUserId },
                `Ticket ${ticket.numeroTicket} asignado a ti.`,
              )
            }
          >
            Tomar ticket
          </Button>
        ) : null}

        <select
          aria-label={`Prioridad de ${ticket.numeroTicket}`}
          value={ticket.prioridad}
          disabled={isBusy}
          onChange={(e) =>
            void patchTicket(
              ticket.id,
              { prioridad: e.target.value as PrioridadTicket },
              `Prioridad actualizada a ${PRIORIDAD_LABEL[e.target.value as PrioridadTicket]}.`,
            )
          }
          className="h-8 rounded-md border border-input bg-background px-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
        >
          {PRIORIDADES.map((prioridad) => (
            <option key={prioridad} value={prioridad}>
              {PRIORIDAD_LABEL[prioridad]}
            </option>
          ))}
        </select>

        {!compact ? (
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isBusy || ticket.estado === 'EN_PROGRESO'}
              onClick={() =>
                void patchTicket(
                  ticket.id,
                  { estado: 'EN_PROGRESO' },
                  `Ticket ${ticket.numeroTicket} marcado en progreso.`,
                )
              }
            >
              En Progreso
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isBusy || ticket.estado === 'PENDIENTE'}
              onClick={() =>
                void patchTicket(
                  ticket.id,
                  { estado: 'PENDIENTE' },
                  `Ticket ${ticket.numeroTicket} marcado pendiente.`,
                )
              }
            >
              Pendiente
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isBusy || ticket.estado === 'RESUELTO'}
              onClick={() =>
                void patchTicket(
                  ticket.id,
                  { estado: 'RESUELTO' },
                  `Ticket ${ticket.numeroTicket} marcado resuelto.`,
                )
              }
            >
              Resuelto
            </Button>
          </>
        ) : null}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="mb-8 flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Panel de Empleado
          </h1>
          <p className="text-sm text-muted-foreground">
            Hola, {userName}. Gestiona la cola de tickets y actualiza su estado.
          </p>
        </header>

        <AnimatePresence>
          {feedback ? (
            <motion.div
              key="feedback"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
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

        {/* KPIs */}
        <section aria-label="Indicadores" className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {kpiCards.map((kpi, index) => (
            <motion.div
              key={kpi.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.06 }}
            >
              <Card className="transition-shadow hover:shadow-md">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    {kpi.label}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className={`text-3xl font-semibold ${kpi.accent}`}>{kpi.value}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </section>

        {/* Progreso de resolución */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="font-medium text-foreground">Progreso de Resolución</span>
              <span className="text-muted-foreground">
                {kpis.resueltos} de {kpis.total} · {kpis.progreso}%
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={kpis.progreso}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Progreso de resolución"
              className="h-2.5 w-full overflow-hidden rounded-full bg-muted"
            >
              <motion.div
                className="h-full rounded-full bg-emerald-500"
                initial={{ width: 0 }}
                animate={{ width: `${kpis.progreso}%` }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
              />
            </div>
          </CardContent>
        </Card>

        {/* Alerta de urgentes */}
        <AnimatePresence>
          {urgentTickets.length > 0 ? (
            <motion.div
              key="urgent"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mb-6"
            >
              <Alert className="border-destructive/50 bg-destructive/10 text-destructive">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium">
                    {urgentTickets.length} ticket{urgentTickets.length === 1 ? '' : 's'} urgente
                    {urgentTickets.length === 1 ? '' : 's'} sin resolver:
                  </span>
                  {urgentTickets.slice(0, 4).map((ticket) => (
                    <button
                      key={ticket.id}
                      type="button"
                      onClick={() => setDetailTicketId(ticket.id)}
                      className="rounded-md border border-destructive/40 bg-background/60 px-2 py-0.5 font-mono text-xs underline-offset-2 hover:underline"
                    >
                      {ticket.numeroTicket}
                    </button>
                  ))}
                  {urgentTickets.length > 4 ? (
                    <span className="text-xs">+{urgentTickets.length - 4} más</span>
                  ) : null}
                </div>
              </Alert>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Filtros y cambio de vista */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div
                  role="tablist"
                  aria-label="Cola de tickets"
                  className="inline-flex w-full rounded-lg border border-border bg-muted p-1 sm:w-auto"
                >
                  {queueTabs.map((tab) => {
                    const active = queueTab === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setQueueTab(tab.key)}
                        className={
                          'flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors sm:flex-none ' +
                          (active
                            ? 'bg-background text-foreground shadow-sm'
                            : 'text-muted-foreground hover:text-foreground')
                        }
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div
                  role="tablist"
                  aria-label="Modo de vista"
                  className="inline-flex w-full rounded-lg border border-border bg-muted p-1 sm:w-auto"
                >
                  {(['cola', 'kanban'] as ViewMode[]).map((mode) => {
                    const active = viewMode === mode;
                    return (
                      <button
                        key={mode}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setViewMode(mode)}
                        className={
                          'flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors sm:flex-none ' +
                          (active
                            ? 'bg-background text-foreground shadow-sm'
                            : 'text-muted-foreground hover:text-foreground')
                        }
                      >
                        {mode === 'cola' ? 'Vista Cola' : 'Tablero Kanban'}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="filtro-estado" className="text-sm font-medium text-foreground">
                    Estado
                  </label>
                  <select
                    id="filtro-estado"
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

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="filtro-prioridad" className="text-sm font-medium text-foreground">
                    Prioridad
                  </label>
                  <select
                    id="filtro-prioridad"
                    value={prioridadFilter}
                    onChange={(e) => setPrioridadFilter(e.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="">Todas</option>
                    {PRIORIDADES.map((prioridad) => (
                      <option key={prioridad} value={prioridad}>
                        {PRIORIDAD_LABEL[prioridad]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label htmlFor="filtro-search" className="text-sm font-medium text-foreground">
                    Buscar
                  </label>
                  <Input
                    id="filtro-search"
                    type="search"
                    placeholder="Número, título, solicitante…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Contenido principal */}
        {loading ? (
          <Card>
            <CardContent className="p-8 text-center text-sm text-muted-foreground">
              Cargando tickets…
            </CardContent>
          </Card>
        ) : filteredTickets.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center text-sm text-muted-foreground">
              No hay tickets que coincidan con los filtros seleccionados.
            </CardContent>
          </Card>
        ) : (
          <AnimatePresence mode="wait">
            {viewMode === 'cola' ? (
              <motion.section
                key="cola"
                aria-label="Tickets"
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.2 }}
                className="space-y-4"
              >
                {filteredTickets.map((ticket) => {
                  const isMine = ticket.asignadoA?.id === currentUserId;
                  return (
                    <motion.div key={ticket.id} layout {...cardMotion}>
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
                                Ver detalle
                              </Button>
                            </div>

                            <div className="grid grid-cols-1 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2 lg:grid-cols-4">
                              <div className="flex items-center gap-1.5 text-muted-foreground">
                                <span className="font-medium text-foreground">Solicitante:</span>
                                <span className="truncate">{ticket.creadoPor?.nombre ?? '—'}</span>
                              </div>
                              <div className="flex items-center gap-1.5 text-muted-foreground">
                                <span className="font-medium text-foreground">Categoría:</span>
                                <span className="truncate">
                                  {ticket.categoria?.nombre ?? 'Sin categoría'}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 text-muted-foreground">
                                <span className="font-medium text-foreground">Asignado:</span>
                                <span className="truncate">
                                  {ticket.asignadoA?.nombre ?? 'Sin asignar'}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 text-muted-foreground">
                                <span className="font-medium text-foreground">Fecha:</span>
                                <span>{formatFecha(ticket.creado_en)}</span>
                              </div>
                            </div>

                            <div className="border-t border-border pt-3">
                              {renderTicketActions(ticket)}
                            </div>

                            {isMine ? (
                              <p className="text-xs text-muted-foreground">
                                Este ticket está asignado a ti.
                              </p>
                            ) : null}
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })}
              </motion.section>
            ) : (
              <motion.section
                key="kanban"
                aria-label="Tablero Kanban"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 12 }}
                transition={{ duration: 0.2 }}
                className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4"
              >
                {KANBAN_COLUMNS.map((estado, colIndex) => {
                  const columnTickets = kanbanColumns.get(estado) ?? [];
                  return (
                    <motion.div
                      key={estado}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25, delay: colIndex * 0.05 }}
                      className="flex flex-col rounded-lg border border-border bg-muted/40"
                    >
                      <div className="flex items-center justify-between border-b border-border/60 px-3 py-2.5">
                        <div className="flex items-center gap-2">
                          <span
                            className={`h-2 w-2 rounded-full ${
                              estado === "ABIERTO"
                                ? "bg-blue-500"
                                : estado === "EN_PROGRESO"
                                  ? "bg-amber-500"
                                  : estado === "PENDIENTE"
                                    ? "bg-orange-500"
                                    : "bg-emerald-500"
                            }`}
                            aria-hidden="true"
                          />
                          <h3 className="text-sm font-semibold text-foreground">
                            {ESTADO_LABEL[estado]}
                          </h3>
                        </div>
                        <span className="rounded-full bg-background px-2 py-0.5 text-xs font-medium text-muted-foreground">
                          {columnTickets.length}
                        </span>
                      </div>

                      <div className="flex flex-1 flex-col gap-2 px-2 pb-2">
                        <AnimatePresence initial={false}>
                          {columnTickets.length === 0 ? (
                            <motion.p
                              key="empty"
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              className="rounded-md border border-dashed border-border p-4 text-center text-xs text-muted-foreground"
                            >
                              Sin tickets
                            </motion.p>
                          ) : (
                            columnTickets.map((ticket) => (
                              <motion.div key={ticket.id} layout {...cardMotion}>
                                <Card className="overflow-hidden">
                                  <CardContent className="space-y-2 p-3">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="font-mono text-[11px] text-muted-foreground">
                                        {ticket.numeroTicket}
                                      </span>
                                      <PriorityBadge priority={ticket.prioridad} />
                                    </div>
                                    <h4 className="line-clamp-2 text-sm font-semibold text-foreground">
                                      {ticket.titulo}
                                    </h4>
                                    <p className="text-xs text-muted-foreground">
                                      {ticket.creadoPor?.nombre ?? '—'} ·{' '}
                                      {formatFecha(ticket.creado_en)}
                                    </p>
                                    <div className="flex flex-wrap items-center gap-2">
                                      {renderTicketActions(ticket, true)}
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setDetailTicketId(ticket.id)}
                                      >
                                        Ver detalle
                                      </Button>
                                    </div>
                                  </CardContent>
                                </Card>
                              </motion.div>
                            ))
                          )}
                        </AnimatePresence>
                      </div>
                    </motion.div>
                  );
                })}
              </motion.section>
            )}
          </AnimatePresence>
        )}

        {catalogs ? (
          <p className="mt-6 text-xs text-muted-foreground">
            {catalogs.categorias.length} categorías · {catalogs.departamentos.length} departamentos ·{' '}
            {catalogs.empleados.length} empleados activos
          </p>
        ) : null}
      </div>

      {detailTicketId ? (
        <TicketDetailModal
          ticketId={detailTicketId}
          userRole={userRole}
          onClose={() => setDetailTicketId(null)}
          onUpdated={() => {
            void refreshTickets();
          }}
        />
      ) : null}
    </div>
  );
}
