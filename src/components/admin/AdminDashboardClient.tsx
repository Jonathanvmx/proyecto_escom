// src/components/admin/AdminDashboardClient.tsx
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  CheckCircle2,
  Info,
  Lock,
  RefreshCw,
  ShieldCheck,
  Ticket as TicketIcon,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Alert } from '@/components/ui/alert';
import {
  PriorityBadge,
  RoleBadge,
  StatusBadge,
} from '@/components/tickets/StatusBadges';
import TicketDetailModal from '@/components/tickets/TicketDetailModal';
import BICharts, { type BIData } from '@/components/admin/BICharts';

type TabKey = 'bi' | 'tickets' | 'accounts';

interface TicketRow {
  id: string;
  numeroTicket: string;
  titulo: string;
  estado: string;
  prioridad: string;
  creado_en: string;
  creadoPor?: { id: string; nombre: string; correo: string } | null;
  asignadoA?: { id: string; nombre: string; correo: string } | null;
  categoria?: { id: string; nombre: string; color: string } | null;
}

interface UserRow {
  id: string;
  nombre: string;
  correo: string;
  activo: boolean;
  rol: { id: string; clave: string; nombre: string };
  departamento?: { id: string; nombre: string } | null;
  _count: { ticketsCreados: number; ticketsAsignados: number };
}

interface CatalogItem {
  id: string;
  nombre: string;
}

interface Catalogs {
  departamentos: CatalogItem[];
  roles: CatalogItem[];
}

interface Feedback {
  type: 'success' | 'error';
  message: string;
}

const ESTADOS = ['ABIERTO', 'EN_PROGRESO', 'PENDIENTE', 'RESUELTO', 'CERRADO'];
const PRIORIDADES = ['BAJA', 'MEDIA', 'ALTA', 'CRITICA'];
const ROLES = ['ADMIN', 'EMPLEADO', 'USUARIO'];

const ESTADO_LABELS: Record<string, string> = {
  ABIERTO: 'Abierto',
  EN_PROGRESO: 'En progreso',
  PENDIENTE: 'Pendiente',
  RESUELTO: 'Resuelto',
  CERRADO: 'Cerrado',
};

const PRIORIDAD_LABELS: Record<string, string> = {
  BAJA: 'Baja',
  MEDIA: 'Media',
  ALTA: 'Alta',
  CRITICA: 'Crítica',
};

const TABS: { key: TabKey; label: string; icon: typeof BarChart3 }[] = [
  { key: 'bi', label: 'BI & Analítica', icon: BarChart3 },
  { key: 'tickets', label: 'Gestión de Tickets', icon: TicketIcon },
  { key: 'accounts', label: 'Gestión de Cuentas', icon: Users },
];

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.06, delayChildren: 0.04 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.28, ease: "easeOut" as const } },
};

const panelVariants = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.25, ease: "easeOut" as const } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.18, ease: "easeIn" as const } },
};

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function Select({
  className = '',
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={`flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    />
  );
}

export default function AdminDashboardClient({
  currentUserId,
  userName,
}: {
  currentUserId: string;
  userName: string;
}) {
  const [tab, setTab] = useState<TabKey>('bi');
  const [biData, setBiData] = useState<BIData | null>(null);
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [catalogs, setCatalogs] = useState<Catalogs>({
    departamentos: [],
    roles: [],
  });
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const [search, setSearch] = useState('');
  const [estadoFilter, setEstadoFilter] = useState('');
  const [prioridadFilter, setPrioridadFilter] = useState('');

  const [detailTicketId, setDetailTicketId] = useState<string | null>(null);
  const [confirmDeleteTicketId, setConfirmDeleteTicketId] = useState<string | null>(null);
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<string | null>(null);

  const notify = useCallback((type: Feedback['type'], message: string) => {
    setFeedback({ type, message });
  }, []);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 4000);
    return () => clearTimeout(timer);
  }, [feedback]);

  const loadBI = useCallback(async () => {
    const res = await fetch('/api/admin/bi', { cache: 'no-store' });
    if (!res.ok) throw new Error('No se pudo cargar la analítica');
    const json = (await res.json()) as BIData;
    setBiData(json);
  }, []);

  const loadTickets = useCallback(async () => {
    const res = await fetch('/api/tickets', { cache: 'no-store' });
    if (!res.ok) throw new Error('No se pudieron cargar los tickets');
    const json = (await res.json()) as { tickets: TicketRow[] };
    setTickets(json.tickets ?? []);
  }, []);

  const loadUsers = useCallback(async () => {
    const res = await fetch('/api/admin/users', { cache: 'no-store' });
    if (!res.ok) throw new Error('No se pudieron cargar las cuentas');
    const json = (await res.json()) as { usuarios: UserRow[] };
    setUsers(json.usuarios ?? []);
  }, []);

  const loadCatalogs = useCallback(async () => {
    const res = await fetch('/api/catalogs', { cache: 'no-store' });
    if (!res.ok) return;
    const json = (await res.json()) as Partial<Catalogs>;
    setCatalogs({
      departamentos: json.departamentos ?? [],
      roles: json.roles ?? [],
    });
  }, []);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    try {
      await Promise.all([loadBI(), loadTickets(), loadUsers(), loadCatalogs()]);
    } catch (error) {
      notify('error', error instanceof Error ? error.message : 'Error al cargar datos');
    } finally {
      setLoading(false);
    }
  }, [loadBI, loadTickets, loadUsers, loadCatalogs, notify]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const empleados = useMemo(
    () => users.filter((u) => u.rol.clave === 'EMPLEADO' || u.rol.clave === 'ADMIN'),
    [users],
  );

  const filteredTickets = useMemo(() => {
    const term = search.trim().toLowerCase();
    return tickets.filter((ticket) => {
      if (estadoFilter && ticket.estado !== estadoFilter) return false;
      if (prioridadFilter && ticket.prioridad !== prioridadFilter) return false;
      if (!term) return true;
      return (
        ticket.numeroTicket.toLowerCase().includes(term) ||
        ticket.titulo.toLowerCase().includes(term) ||
        (ticket.creadoPor?.nombre ?? '').toLowerCase().includes(term) ||
        (ticket.creadoPor?.correo ?? '').toLowerCase().includes(term)
      );
    });
  }, [tickets, search, estadoFilter, prioridadFilter]);

  const clearFilters = () => {
    setSearch('');
    setEstadoFilter('');
    setPrioridadFilter('');
  };

  const patchTicket = useCallback(
    async (id: string, payload: Record<string, unknown>) => {
      const res = await fetch(`/api/tickets/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? 'No se pudo actualizar el ticket');
      }
    },
    [],
  );

  const handleTicketUpdate = useCallback(
    async (id: string, payload: Record<string, unknown>, successMsg: string) => {
      try {
        await patchTicket(id, payload);
        notify('success', successMsg);
        await Promise.all([loadTickets(), loadBI()]);
      } catch (error) {
        notify('error', error instanceof Error ? error.message : 'Error al actualizar');
      }
    },
    [patchTicket, notify, loadTickets, loadBI],
  );

  const handleDeleteTicket = useCallback(
    async (id: string) => {
      try {
        const res = await fetch(`/api/tickets/${id}`, { method: 'DELETE' });
        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as { error?: string } | null;
          throw new Error(body?.error ?? 'No se pudo eliminar el ticket');
        }
        setConfirmDeleteTicketId(null);
        notify('success', 'Ticket eliminado correctamente');
        await Promise.all([loadTickets(), loadBI()]);
      } catch (error) {
        notify('error', error instanceof Error ? error.message : 'Error al eliminar');
      }
    },
    [notify, loadTickets, loadBI],
  );

  const handleRoleChange = useCallback(
    async (userId: string, rolClave: string) => {
      try {
        const res = await fetch(`/api/admin/users/${userId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ rolClave }),
        });
        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as { error?: string } | null;
          throw new Error(body?.error ?? 'No se pudo cambiar el rol');
        }
        notify('success', 'Rol actualizado');
        await loadUsers();
      } catch (error) {
        notify('error', error instanceof Error ? error.message : 'Error al cambiar rol');
      }
    },
    [notify, loadUsers],
  );

  const handleToggleActive = useCallback(
    async (user: UserRow) => {
      try {
        const res = await fetch(`/api/admin/users/${user.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ activo: !user.activo }),
        });
        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as { error?: string } | null;
          throw new Error(body?.error ?? 'No se pudo actualizar el estado');
        }
        notify('success', user.activo ? 'Cuenta desactivada' : 'Cuenta activada');
        await loadUsers();
      } catch (error) {
        notify('error', error instanceof Error ? error.message : 'Error al actualizar');
      }
    },
    [notify, loadUsers],
  );

  const handleDeleteUser = useCallback(
    async (userId: string) => {
      try {
        const res = await fetch(`/api/admin/users/${userId}`, { method: 'DELETE' });
        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as { error?: string } | null;
          throw new Error(body?.error ?? 'No se pudo eliminar la cuenta');
        }
        setConfirmDeleteUserId(null);
        notify('success', 'Cuenta eliminada correctamente');
        await loadUsers();
      } catch (error) {
        notify('error', error instanceof Error ? error.message : 'Error al eliminar');
      }
    },
    [notify, loadUsers],
  );

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Demo Mode banner */}
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: "easeOut" as const }}
          className="mb-5"
        >
          <div className="flex items-start gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-amber-800 dark:text-amber-300">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p className="text-sm leading-relaxed">
              <span className="font-semibold">Modo Demo:</span> puedes reasignar tickets,
              cambiar estados/prioridades, editar roles y explorar el BI. La creación de
              cuentas nuevas está deshabilitada.
            </p>
          </div>
        </motion.div>

        <motion.header
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <motion.div variants={itemVariants}>
            <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-foreground">
              <ShieldCheck className="h-6 w-6 text-primary" aria-hidden="true" />
              Panel de Administración
            </h1>
            <p className="text-sm text-muted-foreground">Bienvenido, {userName}</p>
          </motion.div>
          <motion.div variants={itemVariants}>
            <Button
              variant="outline"
              onClick={() => void refreshAll()}
              disabled={loading}
            >
              <RefreshCw
                className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              {loading ? 'Actualizando…' : 'Actualizar'}
            </Button>
          </motion.div>
        </motion.header>

        <AnimatePresence mode="wait">
          {feedback ? (
            <motion.div
              key={feedback.message}
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="mb-4"
            >
              <Alert variant={feedback.type === 'error' ? 'destructive' : 'default'}>
                <span className="flex items-center gap-2">
                  {feedback.type === 'success' ? (
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  ) : null}
                  {feedback.message}
                </span>
              </Alert>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Tabs */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="mb-6 flex flex-wrap gap-2 border-b border-border pb-2"
          role="tablist"
          aria-label="Secciones del panel"
        >
          {TABS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <motion.div key={item.key} variants={itemVariants}>
                <Button
                  role="tab"
                  aria-selected={active}
                  variant={active ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setTab(item.key)}
                >
                  <Icon className="mr-2 h-4 w-4" aria-hidden="true" />
                  {item.label}
                </Button>
              </motion.div>
            );
          })}
        </motion.div>

        <AnimatePresence mode="wait">
          {tab === 'bi' ? (
            <motion.div
              key="bi"
              variants={panelVariants}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              {biData ? (
                <BICharts data={biData} />
              ) : (
                <Card>
                  <CardContent className="py-10 text-center text-sm text-muted-foreground">
                    {loading
                      ? 'Cargando analítica…'
                      : 'Sin datos de analítica disponibles.'}
                  </CardContent>
                </Card>
              )}
            </motion.div>
          ) : null}

          {tab === 'tickets' ? (
            <motion.div
              key="tickets"
              variants={panelVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="space-y-4"
            >
              <Card>
                <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-end">
                  <div className="flex-1">
                    <Label htmlFor="ticket-search">Buscar</Label>
                    <Input
                      id="ticket-search"
                      placeholder="Número, título o solicitante"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>
                  <div className="w-full sm:w-44">
                    <Label htmlFor="ticket-estado">Estado</Label>
                    <Select
                      id="ticket-estado"
                      value={estadoFilter}
                      onChange={(e) => setEstadoFilter(e.target.value)}
                    >
                      <option value="">Todos</option>
                      {ESTADOS.map((estado) => (
                        <option key={estado} value={estado}>
                          {ESTADO_LABELS[estado]}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="w-full sm:w-44">
                    <Label htmlFor="ticket-prioridad">Prioridad</Label>
                    <Select
                      id="ticket-prioridad"
                      value={prioridadFilter}
                      onChange={(e) => setPrioridadFilter(e.target.value)}
                    >
                      <option value="">Todas</option>
                      {PRIORIDADES.map((prioridad) => (
                        <option key={prioridad} value={prioridad}>
                          {PRIORIDAD_LABELS[prioridad]}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <Button variant="outline" onClick={clearFilters}>
                    Limpiar filtros
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    Tickets ({filteredTickets.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="overflow-x-auto p-0">
                  <table className="w-full min-w-[900px] text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                        <th className="px-4 py-3 font-medium">Número</th>
                        <th className="px-4 py-3 font-medium">Título</th>
                        <th className="px-4 py-3 font-medium">Solicitante</th>
                        <th className="px-4 py-3 font-medium">Estado</th>
                        <th className="px-4 py-3 font-medium">Prioridad</th>
                        <th className="px-4 py-3 font-medium">Asignado</th>
                        <th className="px-4 py-3 font-medium">Fecha</th>
                        <th className="px-4 py-3 font-medium">Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredTickets.length === 0 ? (
                        <tr>
                          <td
                            colSpan={8}
                            className="px-4 py-8 text-center text-muted-foreground"
                          >
                            No hay tickets que coincidan con los filtros.
                          </td>
                        </tr>
                      ) : (
                        filteredTickets.map((ticket) => (
                          <motion.tr
                            key={ticket.id}
                            layout
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 0.2 }}
                            className="border-b border-border last:border-0 hover:bg-muted/40"
                          >
                            <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                              {ticket.numeroTicket}
                            </td>
                            <td className="max-w-[220px] px-4 py-3">
                              <span className="line-clamp-2 text-foreground">
                                {ticket.titulo}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">
                              {ticket.creadoPor?.nombre ?? '—'}
                            </td>
                            <td className="px-4 py-3">
                              <Select
                                aria-label="Cambiar estado"
                                value={ticket.estado}
                                onChange={(e) =>
                                  void handleTicketUpdate(
                                    ticket.id,
                                    { estado: e.target.value },
                                    'Estado actualizado',
                                  )
                                }
                                className="h-8 w-36 text-xs"
                              >
                                {ESTADOS.map((estado) => (
                                  <option key={estado} value={estado}>
                                    {ESTADO_LABELS[estado]}
                                  </option>
                                ))}
                              </Select>
                            </td>
                            <td className="px-4 py-3">
                              <Select
                                aria-label="Cambiar prioridad"
                                value={ticket.prioridad}
                                onChange={(e) =>
                                  void handleTicketUpdate(
                                    ticket.id,
                                    { prioridad: e.target.value },
                                    'Prioridad actualizada',
                                  )
                                }
                                className="h-8 w-28 text-xs"
                              >
                                {PRIORIDADES.map((prioridad) => (
                                  <option key={prioridad} value={prioridad}>
                                    {PRIORIDAD_LABELS[prioridad]}
                                  </option>
                                ))}
                              </Select>
                            </td>
                            <td className="px-4 py-3">
                              <Select
                                aria-label="Reasignar ticket"
                                value={ticket.asignadoA?.id ?? ''}
                                onChange={(e) =>
                                  void handleTicketUpdate(
                                    ticket.id,
                                    { asignadoAId: e.target.value || null },
                                    'Asignación actualizada',
                                  )
                                }
                                className="h-8 w-40 text-xs"
                              >
                                <option value="">Sin asignar</option>
                                {empleados.map((emp) => (
                                  <option key={emp.id} value={emp.id}>
                                    {emp.nombre}
                                  </option>
                                ))}
                              </Select>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                              {formatDate(ticket.creado_en)}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setDetailTicketId(ticket.id)}
                                >
                                  Ver detalle
                                </Button>
                                {confirmDeleteTicketId === ticket.id ? (
                                  <div className="flex items-center gap-1">
                                    <Button
                                      size="sm"
                                      variant="destructive"
                                      onClick={() => void handleDeleteTicket(ticket.id)}
                                    >
                                      Confirmar
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => setConfirmDeleteTicketId(null)}
                                    >
                                      Cancelar
                                    </Button>
                                  </div>
                                ) : (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="text-destructive hover:text-destructive"
                                    onClick={() => setConfirmDeleteTicketId(ticket.id)}
                                  >
                                    Eliminar
                                  </Button>
                                )}
                              </div>
                            </td>
                          </motion.tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </motion.div>
          ) : null}

          {tab === 'accounts' ? (
            <motion.div
              key="accounts"
              variants={panelVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-medium text-foreground">
                  Cuentas ({users.length})
                </h2>
                <div className="group relative">
                  <Button disabled aria-disabled="true" className="cursor-not-allowed">
                    <Lock className="mr-2 h-4 w-4" aria-hidden="true" />
                    Nuevo Usuario
                  </Button>
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute right-0 top-full z-10 mt-2 w-max max-w-[220px] rounded-md border border-border bg-popover px-2.5 py-1.5 text-xs text-popover-foreground opacity-0 shadow-md transition-opacity group-hover:opacity-100"
                  >
                    Deshabilitado en Modo Demo
                  </span>
                </div>
              </div>

              <Card>
                <CardContent className="overflow-x-auto p-0">
                  <table className="w-full min-w-[820px] text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                        <th className="px-4 py-3 font-medium">Nombre</th>
                        <th className="px-4 py-3 font-medium">Correo</th>
                        <th className="px-4 py-3 font-medium">Departamento</th>
                        <th className="px-4 py-3 font-medium">Tickets</th>
                        <th className="px-4 py-3 font-medium">Rol</th>
                        <th className="px-4 py-3 font-medium">Estado</th>
                        <th className="px-4 py-3 font-medium">Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.length === 0 ? (
                        <tr>
                          <td
                            colSpan={7}
                            className="px-4 py-8 text-center text-muted-foreground"
                          >
                            No hay cuentas registradas.
                          </td>
                        </tr>
                      ) : (
                        users.map((user) => {
                          const isSelf = user.id === currentUserId;
                          return (
                            <motion.tr
                              key={user.id}
                              layout
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              transition={{ duration: 0.2 }}
                              className="border-b border-border last:border-0 hover:bg-muted/40"
                            >
                              <td className="px-4 py-3 text-foreground">
                                {user.nombre}
                                {isSelf ? (
                                  <span className="ml-2 text-xs text-muted-foreground">
                                    (tú)
                                  </span>
                                ) : null}
                              </td>
                              <td className="px-4 py-3 text-muted-foreground">
                                {user.correo}
                              </td>
                              <td className="px-4 py-3 text-muted-foreground">
                                {user.departamento?.nombre ?? '—'}
                              </td>
                              <td className="px-4 py-3 tabular-nums text-muted-foreground">
                                {user._count.ticketsCreados} / {user._count.ticketsAsignados}
                              </td>
                              <td className="px-4 py-3">
                                <Select
                                  aria-label="Cambiar rol"
                                  value={user.rol.clave}
                                  disabled={isSelf}
                                  onChange={(e) =>
                                    void handleRoleChange(user.id, e.target.value)
                                  }
                                  className="h-8 w-32 text-xs"
                                >
                                  {ROLES.map((rol) => (
                                    <option key={rol} value={rol}>
                                      {rol}
                                    </option>
                                  ))}
                                </Select>
                              </td>
                              <td className="px-4 py-3">
                                <Button
                                  size="sm"
                                  variant={user.activo ? 'outline' : 'secondary'}
                                  disabled={isSelf}
                                  onClick={() => void handleToggleActive(user)}
                                >
                                  {user.activo ? 'Activo' : 'Inactivo'}
                                </Button>
                              </td>
                              <td className="px-4 py-3">
                                {confirmDeleteUserId === user.id ? (
                                  <div className="flex items-center gap-1">
                                    <Button
                                      size="sm"
                                      variant="destructive"
                                      onClick={() => void handleDeleteUser(user.id)}
                                    >
                                      Confirmar
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => setConfirmDeleteUserId(null)}
                                    >
                                      Cancelar
                                    </Button>
                                  </div>
                                ) : (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="text-destructive hover:text-destructive"
                                    disabled={isSelf}
                                    onClick={() => setConfirmDeleteUserId(user.id)}
                                  >
                                    Eliminar
                                  </Button>
                                )}
                              </td>
                            </motion.tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      {detailTicketId ? (
        <TicketDetailModal
          userRole="ADMIN"
          ticketId={detailTicketId}
          onClose={() => setDetailTicketId(null)}
        />
      ) : null}
    </div>
  );
}
