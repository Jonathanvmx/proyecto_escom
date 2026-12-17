// src/components/tickets/StatusBadges.tsx
import * as React from "react";

export type TicketStatus =
  | "ABIERTO"
  | "EN_PROGRESO"
  | "EN_ESPERA"
  | "RESUELTO"
  | "CERRADO"
  | "CANCELADO";

export type TicketPriority = "BAJA" | "MEDIA" | "ALTA" | "URGENTE";

export type UserRole = "ADMIN" | "EMPLEADO" | "USUARIO";

export const STATUS_LABELS: Record<string, string> = {
  ABIERTO: "Abierto",
  EN_PROGRESO: "En progreso",
  EN_ESPERA: "En espera",
  RESUELTO: "Resuelto",
  CERRADO: "Cerrado",
  CANCELADO: "Cancelado",
};

export const PRIORITY_LABELS: Record<string, string> = {
  BAJA: "Baja",
  MEDIA: "Media",
  ALTA: "Alta",
  URGENTE: "Urgente",
};

export const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Administrador",
  EMPLEADO: "Empleado",
  USUARIO: "Usuario",
};

const STATUS_STYLES: Record<string, string> = {
  ABIERTO:
    "bg-blue-50 text-blue-700 ring-blue-600/20 dark:bg-blue-500/10 dark:text-blue-300 dark:ring-blue-400/30",
  EN_PROGRESO:
    "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-400/30",
  EN_ESPERA:
    "bg-purple-50 text-purple-700 ring-purple-600/20 dark:bg-purple-500/10 dark:text-purple-300 dark:ring-purple-400/30",
  RESUELTO:
    "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-400/30",
  CERRADO:
    "bg-zinc-100 text-zinc-700 ring-zinc-600/20 dark:bg-zinc-500/10 dark:text-zinc-300 dark:ring-zinc-400/30",
  CANCELADO:
    "bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-400/30",
};

const PRIORITY_STYLES: Record<string, string> = {
  BAJA:
    "bg-sky-50 text-sky-700 ring-sky-600/20 dark:bg-sky-500/10 dark:text-sky-300 dark:ring-sky-400/30",
  MEDIA:
    "bg-yellow-50 text-yellow-700 ring-yellow-600/20 dark:bg-yellow-500/10 dark:text-yellow-300 dark:ring-yellow-400/30",
  ALTA:
    "bg-orange-50 text-orange-700 ring-orange-600/20 dark:bg-orange-500/10 dark:text-orange-300 dark:ring-orange-400/30",
  URGENTE:
    "bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-400/30",
};

const ROLE_STYLES: Record<string, string> = {
  ADMIN:
    "bg-violet-50 text-violet-700 ring-violet-600/20 dark:bg-violet-500/10 dark:text-violet-300 dark:ring-violet-400/30",
  EMPLEADO:
    "bg-teal-50 text-teal-700 ring-teal-600/20 dark:bg-teal-500/10 dark:text-teal-300 dark:ring-teal-400/30",
  USUARIO:
    "bg-slate-100 text-slate-700 ring-slate-600/20 dark:bg-slate-500/10 dark:text-slate-300 dark:ring-slate-400/30",
};

const baseClasses =
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap";

function Badge({
  label,
  className,
}: {
  label: string;
  className: string;
}) {
  return (
    <span className={`${baseClasses} ${className}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {label}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const key = (status || "").toUpperCase();
  return (
    <Badge
      label={STATUS_LABELS[key] ?? status}
      className={STATUS_STYLES[key] ?? STATUS_STYLES.CERRADO}
    />
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  const key = (priority || "").toUpperCase();
  return (
    <Badge
      label={PRIORITY_LABELS[key] ?? priority}
      className={PRIORITY_STYLES[key] ?? PRIORITY_STYLES.MEDIA}
    />
  );
}

export function RoleBadge({ role }: { role: string }) {
  const key = (role || "").toUpperCase();
  return (
    <Badge
      label={ROLE_LABELS[key] ?? role}
      className={ROLE_STYLES[key] ?? ROLE_STYLES.USUARIO}
    />
  );
}
