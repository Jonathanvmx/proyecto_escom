// src/components/tickets/TicketDetailModal.tsx
"use client";

import { useCallback, useEffect, useState } from "react";
import { X, Star, Send, User, Tag, Building2, Calendar } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { StatusBadge, PriorityBadge } from "@/components/tickets/StatusBadges";

type UserRole = "ADMIN" | "EMPLEADO" | "USUARIO";

type Comment = {
  id: string;
  contenido: string;
  esInterno?: boolean;
  autor?: { nombre?: string; email?: string } | string;
  createdAt?: string;
};

type HistoryEntry = {
  id: string;
  accion?: string;
  descripcion?: string;
  estado?: string;
  usuario?: { nombre?: string } | string;
  createdAt?: string;
};

type TicketDetail = {
  id: string;
  numeroTicket?: string | number;
  titulo?: string;
  descripcion?: string;
  estado?: string;
  prioridad?: string;
  categoria?: string;
  departamento?: string;
  solicitante?: { nombre?: string; email?: string } | string;
  asignado?: { nombre?: string; email?: string } | string | null;
  createdAt?: string;
  comentarios?: Comment[];
  historial?: HistoryEntry[];
  calificacion?: number | null;
};

function displayName(value: unknown): string {
  if (!value) return "Sin asignar";
  if (typeof value === "string") return value;
  if (typeof value === "object") {
    const v = value as { nombre?: string; email?: string };
    return v.nombre || v.email || "Sin asignar";
  }
  return "Sin asignar";
}

function formatDate(value?: string): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function TicketDetailModal({
  ticketId,
  onClose,
  userRole,
  onUpdated,
}: {
  ticketId: string | null;
  onClose: () => void;
  userRole: UserRole;
  onUpdated?: () => void;
}) {
  const [ticket, setTicket] = useState<TicketDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [commentText, setCommentText] = useState("");
  const [isInternal, setIsInternal] = useState(false);
  const [postingComment, setPostingComment] = useState(false);

  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [submittingRating, setSubmittingRating] = useState(false);
  const [ratingDone, setRatingDone] = useState(false);

  const canCommentInternal = userRole === "ADMIN" || userRole === "EMPLEADO";

  const loadTicket = useCallback(async () => {
    if (!ticketId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/tickets/${ticketId}`, { cache: "no-store" });
      if (!res.ok) throw new Error("No se pudo cargar el ticket.");
      const data = (await res.json()) as TicketDetail;
      setTicket(data);
      setRating(data.calificacion ?? 0);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al cargar el ticket.");
    } finally {
      setLoading(false);
    }
  }, [ticketId]);

  useEffect(() => {
    if (ticketId) {
      setTicket(null);
      setCommentText("");
      setIsInternal(false);
      setRatingDone(false);
      loadTicket();
    }
  }, [ticketId, loadTicket]);

  useEffect(() => {
    if (!ticketId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [ticketId, onClose]);

  if (!ticketId) return null;

  const estado = (ticket?.estado || "").toUpperCase();
  const canRate =
    userRole === "USUARIO" && (estado === "RESUELTO" || estado === "CERRADO");

  const handlePostComment = async () => {
    const contenido = commentText.trim();
    if (!contenido || !ticketId) return;
    setPostingComment(true);
    setError(null);
    try {
      const res = await fetch(`/api/tickets/${ticketId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contenido,
          esInterno: canCommentInternal && isInternal,
        }),
      });
      if (!res.ok) throw new Error("No se pudo publicar el comentario.");
      setCommentText("");
      setIsInternal(false);
      await loadTicket();
      onUpdated?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al publicar el comentario.");
    } finally {
      setPostingComment(false);
    }
  };

  const handleSubmitRating = async () => {
    if (!ticketId || rating < 1) return;
    setSubmittingRating(true);
    setError(null);
    try {
      const res = await fetch(`/api/tickets/${ticketId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ calificacion: rating }),
      });
      if (!res.ok) throw new Error("No se pudo enviar la calificación.");
      setRatingDone(true);
      await loadTicket();
      onUpdated?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al enviar la calificación.");
    } finally {
      setSubmittingRating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ticket-modal-title"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-lg border bg-background shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b p-5">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {ticket?.numeroTicket
                ? `Ticket #${ticket.numeroTicket}`
                : "Detalle del ticket"}
            </p>
            <h2 id="ticket-modal-title" className="mt-1 truncate text-xl font-bold">
              {loading ? "Cargando..." : ticket?.titulo || "Sin título"}
            </h2>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Cerrar">
            <X className="h-5 w-5" aria-hidden="true" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {loading && (
            <div className="space-y-3" aria-busy="true">
              <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
              <div className="h-4 w-full animate-pulse rounded bg-muted" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
            >
              {error}
            </div>
          )}

          {!loading && ticket && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center gap-2">
                {ticket.estado && <StatusBadge status={ticket.estado} />}
                {ticket.prioridad && <PriorityBadge priority={ticket.prioridad} />}
              </div>

              <div>
                <h3 className="mb-1 text-sm font-semibold text-muted-foreground">
                  Descripción
                </h3>
                <p className="whitespace-pre-wrap text-sm leading-relaxed">
                  {ticket.descripcion || "Sin descripción."}
                </p>
              </div>

              <Separator />

              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex items-start gap-2">
                  <User className="mt-0.5 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  <div>
                    <dt className="text-xs text-muted-foreground">Solicitante</dt>
                    <dd className="text-sm font-medium">
                      {displayName(ticket.solicitante)}
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <User className="mt-0.5 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  <div>
                    <dt className="text-xs text-muted-foreground">Asignado</dt>
                    <dd className="text-sm font-medium">
                      {displayName(ticket.asignado)}
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Tag className="mt-0.5 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  <div>
                    <dt className="text-xs text-muted-foreground">Categoría</dt>
                    <dd className="text-sm font-medium">{ticket.categoria || "—"}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Building2
                    className="mt-0.5 h-4 w-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <div>
                    <dt className="text-xs text-muted-foreground">Departamento</dt>
                    <dd className="text-sm font-medium">
                      {ticket.departamento || "—"}
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Calendar
                    className="mt-0.5 h-4 w-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      Fecha de creación
                    </dt>
                    <dd className="text-sm font-medium">
                      {formatDate(ticket.createdAt)}
                    </dd>
                  </div>
                </div>
              </dl>

              <Separator />

              <section aria-labelledby="comments-heading">
                <h3 id="comments-heading" className="mb-3 text-sm font-semibold">
                  Comentarios
                </h3>

                <div className="space-y-3">
                  {(ticket.comentarios ?? []).length === 0 && (
                    <p className="text-sm text-muted-foreground">
                      Aún no hay comentarios en este ticket.
                    </p>
                  )}

                  {(ticket.comentarios ?? []).map((c) => (
                    <div
                      key={c.id}
                      className={`rounded-md border p-3 text-sm ${
                        c.esInterno
                          ? "border-amber-200 bg-amber-50 dark:border-amber-900/50 dark:bg-amber-950/30"
                          : "bg-muted/40"
                      }`}
                    >
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <span className="font-medium">{displayName(c.autor)}</span>
                        <span className="text-xs text-muted-foreground">
                          {formatDate(c.createdAt)}
                        </span>
                      </div>
                      <p className="whitespace-pre-wrap">{c.contenido}</p>
                      {c.esInterno && (
                        <span className="mt-2 inline-block text-xs font-medium text-amber-700 dark:text-amber-300">
                          Nota interna
                        </span>
                      )}
                    </div>
                  ))}
                </div>

                <div className="mt-4 space-y-2">
                  <Textarea
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Escribe un comentario..."
                    rows={3}
                    disabled={postingComment}
                    aria-label="Nuevo comentario"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {canCommentInternal ? (
                      <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
                        <input
                          type="checkbox"
                          checked={isInternal}
                          onChange={(e) => setIsInternal(e.target.checked)}
                          className="h-4 w-4 rounded border-input accent-primary"
                        />
                        Comentario interno
                      </label>
                    ) : (
                      <span />
                    )}
                    <Button
                      size="sm"
                      onClick={handlePostComment}
                      disabled={postingComment || !commentText.trim()}
                    >
                      <Send className="mr-2 h-4 w-4" aria-hidden="true" />
                      {postingComment ? "Enviando..." : "Publicar comentario"}
                    </Button>
                  </div>
                </div>
              </section>

              <Separator />

              <section aria-labelledby="history-heading">
                <h3 id="history-heading" className="mb-3 text-sm font-semibold">
                  Historial
                </h3>

                {(ticket.historial ?? []).length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Sin movimientos registrados.
                  </p>
                ) : (
                  <ol className="relative ml-2 space-y-4 border-l border-border pl-5">
                    {(ticket.historial ?? []).map((h) => (
                      <li key={h.id} className="relative">
                        <span
                          className="absolute -left-[1.4rem] top-1 flex h-3 w-3 items-center justify-center rounded-full border-2 border-background bg-primary"
                          aria-hidden="true"
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-medium">
                            {h.accion || h.estado || "Actualización"}
                          </span>
                          {h.estado && <StatusBadge status={h.estado} />}
                        </div>
                        {h.descripcion && (
                          <p className="mt-1 text-sm text-muted-foreground">
                            {h.descripcion}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-muted-foreground">
                          {displayName(h.usuario)} · {formatDate(h.createdAt)}
                        </p>
                      </li>
                    ))}
                  </ol>
                )}
              </section>

              {canRate && (
                <>
                  <Separator />
                  <section aria-labelledby="rating-heading">
                    <h3 id="rating-heading" className="mb-3 text-sm font-semibold">
                      Califica la atención recibida
                    </h3>

                    {ratingDone ? (
                      <p className="text-sm text-emerald-700 dark:text-emerald-300">
                        ¡Gracias! Tu calificación fue registrada.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        <div
                          className="flex items-center gap-1"
                          role="radiogroup"
                          aria-label="Calificación de 1 a 5 estrellas"
                        >
                          {[1, 2, 3, 4, 5].map((value) => {
                            const active = (hoverRating || rating) >= value;
                            return (
                              <button
                                key={value}
                                type="button"
                                role="radio"
                                aria-checked={rating === value}
                                aria-label={`${value} ${value === 1 ? "estrella" : "estrellas"}`}
                                onMouseEnter={() => setHoverRating(value)}
                                onMouseLeave={() => setHoverRating(0)}
                                onClick={() => setRating(value)}
                                className="rounded p-0.5 transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              >
                                <Star
                                  className={`h-7 w-7 transition-colors ${
                                    active
                                      ? "fill-yellow-400 text-yellow-400"
                                      : "text-muted-foreground"
                                  }`}
                                  aria-hidden="true"
                                />
                              </button>
                            );
                          })}
                        </div>
                        <Button
                          size="sm"
                          onClick={handleSubmitRating}
                          disabled={submittingRating || rating < 1}
                        >
                          {submittingRating ? "Enviando..." : "Enviar calificación"}
                        </Button>
                      </div>
                    )}
                  </section>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default TicketDetailModal;
