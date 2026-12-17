// src/app/api/tickets/[id]/comments/route.ts
import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { handleError, HttpError, requireUser } from '@/lib/authz';
import { createCommentSchema } from '@/lib/validators';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const user = await requireUser();
    const { id } = await params;
    const body: unknown = await request.json();

    const parsed = createCommentSchema.safeParse(body);
    if (!parsed.success) {
      const message = parsed.error.issues
        .map((issue) => `${issue.path.join('.') || 'body'}: ${issue.message}`)
        .join('; ');
      throw new HttpError(400, message);
    }

    const ticket = await prisma.ticket.findUnique({
      where: { id },
      select: { id: true, creadoPorId: true },
    });
    if (!ticket) throw new HttpError(404, 'Ticket no encontrado');

    if (user.role === 'USUARIO' && ticket.creadoPorId !== user.id) {
      throw new HttpError(403, 'No autorizado');
    }

    const esInterno = user.role === 'USUARIO' ? false : parsed.data.esInterno;

    const comentario = await prisma.comentario.create({
      data: {
        ticketId: id,
        usuarioId: user.id,
        contenido: parsed.data.contenido,
        esInterno,
      },
      include: { usuario: { select: { id: true, nombre: true, correo: true } } },
    });

    return NextResponse.json({ comentario }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
