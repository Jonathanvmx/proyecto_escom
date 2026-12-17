// src/app/api/tickets/[id]/route.ts
import { NextResponse, type NextRequest } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { handleError, HttpError, requireUser } from '@/lib/authz';
import { updateTicketSchema } from '@/lib/validators';

const ticketDetailInclude = {
  categoria: { select: { id: true, nombre: true, color: true } },
  departamento: { select: { id: true, nombre: true } },
  creadoPor: { select: { id: true, nombre: true, correo: true } },
  asignadoA: { select: { id: true, nombre: true, correo: true } },
  comentarios: {
    include: { usuario: { select: { id: true, nombre: true, correo: true } } },
    orderBy: { creado_en: 'asc' },
  },
  historialTickets: {
    include: { usuario: { select: { id: true, nombre: true } } },
    orderBy: { creado_en: 'desc' },
  },
} satisfies Prisma.TicketInclude;

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const user = await requireUser();
    const { id } = await params;

    const ticket = await prisma.ticket.findUnique({
      where: { id },
      include: ticketDetailInclude,
    });

    if (!ticket) throw new HttpError(404, 'Ticket no encontrado');

    if (user.role === 'USUARIO' && ticket.creadoPorId !== user.id) {
      throw new HttpError(403, 'No autorizado');
    }
    if (user.role === 'EMPLEADO' && ticket.asignadoAId !== null && ticket.asignadoAId !== user.id) {
      throw new HttpError(403, 'No autorizado');
    }

    const comentarios =
      user.role === 'USUARIO'
        ? ticket.comentarios.filter((c) => !c.esInterno)
        : ticket.comentarios;

    return NextResponse.json({ ticket: { ...ticket, comentarios } });
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const user = await requireUser();
    const { id } = await params;
    const body: unknown = await request.json();

    const parsed = updateTicketSchema.safeParse(body);
    if (!parsed.success) {
      const message = parsed.error.issues
        .map((issue) => `${issue.path.join('.') || 'body'}: ${issue.message}`)
        .join('; ');
      throw new HttpError(400, message);
    }
    const data = parsed.data;

    const existing = await prisma.ticket.findUnique({ where: { id } });
    if (!existing) throw new HttpError(404, 'Ticket no encontrado');

    const updateData: Prisma.TicketUpdateInput = {};
    const historyEntries: Array<{ campo: string; valorAnterior: string | null; valorNuevo: string | null }> = [];

    const pushHistory = (campo: string, prev: string | null, next: string | null) => {
      if (prev !== next) historyEntries.push({ campo, valorAnterior: prev, valorNuevo: next });
    };

    if (user.role === 'ADMIN') {
      if (data.estado !== undefined) {
        updateData.estado = data.estado;
        pushHistory('estado', existing.estado, data.estado);
        if (data.estado === 'RESUELTO') updateData.resueltoEn = new Date();
        if (data.estado === 'CERRADO') updateData.cerradoEn = new Date();
      }
      if (data.prioridad !== undefined) {
        updateData.prioridad = data.prioridad;
        pushHistory('prioridad', existing.prioridad, data.prioridad);
      }
      if (data.asignadoAId !== undefined) {
        updateData.asignadoA = data.asignadoAId ? { connect: { id: data.asignadoAId } } : { disconnect: true };
        pushHistory('asignadoAId', existing.asignadoAId, data.asignadoAId);
      }
      if (data.categoriaId !== undefined) {
        updateData.categoria = data.categoriaId ? { connect: { id: data.categoriaId } } : { disconnect: true };
        pushHistory('categoriaId', existing.categoriaId, data.categoriaId);
      }
      if (data.departamentoId !== undefined) {
        updateData.departamento = data.departamentoId ? { connect: { id: data.departamentoId } } : { disconnect: true };
        pushHistory('departamentoId', existing.departamentoId, data.departamentoId);
      }
      if (data.titulo !== undefined) {
        updateData.titulo = data.titulo;
        pushHistory('titulo', existing.titulo, data.titulo);
      }
      if (data.descripcion !== undefined) {
        updateData.descripcion = data.descripcion;
        pushHistory('descripcion', existing.descripcion, data.descripcion);
      }
    } else if (user.role === 'EMPLEADO') {
      if (existing.asignadoAId !== null && existing.asignadoAId !== user.id) {
        throw new HttpError(403, 'No autorizado para modificar tickets asignados a otro empleado');
      }
      if (data.estado !== undefined) {
        updateData.estado = data.estado;
        pushHistory('estado', existing.estado, data.estado);
        if (data.estado === 'RESUELTO') updateData.resueltoEn = new Date();
        if (data.estado === 'CERRADO') updateData.cerradoEn = new Date();
      }
      if (data.prioridad !== undefined) {
        updateData.prioridad = data.prioridad;
        pushHistory('prioridad', existing.prioridad, data.prioridad);
      }
      if (data.categoriaId !== undefined) {
        updateData.categoria = data.categoriaId ? { connect: { id: data.categoriaId } } : { disconnect: true };
        pushHistory('categoriaId', existing.categoriaId, data.categoriaId);
      }
      if (data.departamentoId !== undefined) {
        updateData.departamento = data.departamentoId ? { connect: { id: data.departamentoId } } : { disconnect: true };
        pushHistory('departamentoId', existing.departamentoId, data.departamentoId);
      }
      if (data.asignadoAId !== undefined) {
        if (data.asignadoAId !== user.id) {
          throw new HttpError(403, 'Solo puede autoasignarse el ticket');
        }
        if (existing.asignadoAId && existing.asignadoAId !== user.id) {
          throw new HttpError(409, 'El ticket ya está asignado');
        }
        updateData.asignadoA = { connect: { id: user.id } };
        pushHistory('asignadoAId', existing.asignadoAId, user.id);
      }
      if (data.titulo !== undefined || data.descripcion !== undefined) {
        throw new HttpError(403, 'No autorizado para modificar título o descripción');
      }
    } else {
      if (existing.creadoPorId !== user.id) {
        throw new HttpError(403, 'No autorizado');
      }
      if (existing.estado !== 'RESUELTO' && existing.estado !== 'CERRADO') {
        throw new HttpError(409, 'Solo puede calificar tickets resueltos o cerrados');
      }
      if (data.estado !== undefined || data.prioridad !== undefined || data.asignadoAId !== undefined ||
          data.categoriaId !== undefined || data.departamentoId !== undefined ||
          data.titulo !== undefined || data.descripcion !== undefined) {
        throw new HttpError(403, 'No autorizado');
      }
      if (data.calificacion !== undefined) {
        updateData.calificacion = data.calificacion;
        pushHistory('calificacion', existing.calificacion?.toString() ?? null, data.calificacion.toString());
      }
      if (data.comentarioCalificacion !== undefined) {
        updateData.comentarioCalificacion = data.comentarioCalificacion;
        pushHistory('comentarioCalificacion', existing.comentarioCalificacion, data.comentarioCalificacion);
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const fresh = await tx.ticket.findUnique({ where: { id } });
      if (!fresh) throw new HttpError(404, 'Ticket no encontrado');
      if (user.role === 'EMPLEADO' && fresh.asignadoAId !== null && fresh.asignadoAId !== user.id) {
        throw new HttpError(409, 'El ticket ya está asignado a otro empleado');
      }
      const result = await tx.ticket.update({
        where: { id },
        data: updateData,
        include: ticketDetailInclude,
      });

      if (historyEntries.length > 0) {
        await tx.historialTicket.createMany({
          data: historyEntries.map((entry) => ({
            ticketId: id,
            usuarioId: user.id,
            campo: entry.campo,
            valorAnterior: entry.valorAnterior,
            valorNuevo: entry.valorNuevo,
          })),
        });
      }

      return result;
    });

    const safeComentarios =
      user.role === 'USUARIO'
        ? updated.comentarios.filter((c) => !c.esInterno)
        : updated.comentarios;

    return NextResponse.json({ ticket: { ...updated, comentarios: safeComentarios } });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const user = await requireUser();
    if (user.role !== 'ADMIN') throw new HttpError(403, 'No autorizado');

    const { id } = await params;
    const existing = await prisma.ticket.findUnique({ where: { id } });
    if (!existing) throw new HttpError(404, 'Ticket no encontrado');

    await prisma.ticket.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
