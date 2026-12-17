// src/app/api/tickets/route.ts
import { NextResponse, type NextRequest } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { handleError, HttpError, requireUser } from '@/lib/authz';
import {
  createTicketSchema,
  estadoTicketSchema,
  prioridadTicketSchema,
} from '@/lib/validators';

const ticketInclude = {
  categoria: { select: { id: true, nombre: true, color: true } },
  departamento: { select: { id: true, nombre: true } },
  creadoPor: { select: { id: true, nombre: true, correo: true } },
  asignadoA: { select: { id: true, nombre: true, correo: true } },
  _count: { select: { comentarios: true, historialTickets: true } },
} satisfies Prisma.TicketInclude;

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(request.url);

    const estadoParam = searchParams.get('estado');
    const prioridadParam = searchParams.get('prioridad');
    const categoriaId = searchParams.get('categoriaId');
    const search = searchParams.get('search')?.trim();
    const scope = searchParams.get('scope');

    const where: Prisma.TicketWhereInput = {};

    if (estadoParam) {
      const parsed = estadoTicketSchema.safeParse(estadoParam);
      if (!parsed.success) throw new HttpError(400, 'Estado inválido');
      where.estado = parsed.data;
    }

    if (prioridadParam) {
      const parsed = prioridadTicketSchema.safeParse(prioridadParam);
      if (!parsed.success) throw new HttpError(400, 'Prioridad inválida');
      where.prioridad = parsed.data;
    }

    if (categoriaId) where.categoriaId = categoriaId;

    if (search) {
      where.OR = [
        { titulo: { contains: search } },
        { descripcion: { contains: search } },
        { numeroTicket: { contains: search } },
      ];
    }

    if (user.role === 'USUARIO') {
      where.creadoPorId = user.id;
    } else if (user.role === 'EMPLEADO' && scope !== 'all') {
      where.OR = [
        ...(where.OR ?? []),
        { asignadoAId: user.id },
        { asignadoAId: null },
      ];
    }

    const tickets = await prisma.ticket.findMany({
      where,
      include: ticketInclude,
      orderBy: [{ prioridad: 'desc' }, { creado_en: 'desc' }],
    });

    return NextResponse.json({ tickets });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    await requireUser();

    return NextResponse.json(
      {
        error:
          'Modo Demo activo: la creación de nuevos tickets está deshabilitada para no saturar la base de datos.',
      },
      { status: 403 },
    );
  } catch (error) {
    return handleError(error);
  }
}
