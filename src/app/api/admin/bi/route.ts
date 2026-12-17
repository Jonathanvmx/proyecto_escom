// src/app/api/admin/bi/route.ts
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { handleError, requireRole } from '@/lib/authz';

const STATUS_LABELS: Record<string, string> = {
  ABIERTO: 'Abiertos',
  EN_PROGRESO: 'En progreso',
  PENDIENTE: 'Pendientes',
  RESUELTO: 'Resueltos',
  CERRADO: 'Cerrados',
};

const PRIORITY_LABELS: Record<string, string> = {
  BAJA: 'Baja',
  MEDIA: 'Media',
  ALTA: 'Alta',
  CRITICA: 'Crítica',
};

function toDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export async function GET(): Promise<NextResponse> {
  try {
    await requireRole('ADMIN');

    const now = new Date();
    const trendStart = new Date(now.getTime() - 13 * 24 * 60 * 60 * 1000);
    trendStart.setHours(0, 0, 0, 0);

    const [
      statusGroups,
      priorityGroups,
      categoryGroups,
      agentGroups,
      resolvedTickets,
      totalUsuarios,
      totalEmpleados,
      calificacionesAgg,
      trendTickets,
      agentTickets,
    ] = await Promise.all([
      prisma.ticket.groupBy({ by: ['estado'], _count: { _all: true } }),
      prisma.ticket.groupBy({ by: ['prioridad'], _count: { _all: true } }),
      prisma.ticket.groupBy({ by: ['categoriaId'], _count: { _all: true } }),
      prisma.ticket.groupBy({ by: ['asignadoAId'], _count: { _all: true } }),
      prisma.ticket.findMany({
        where: { resueltoEn: { not: null } },
        select: { creado_en: true, resueltoEn: true },
      }),
      prisma.usuario.count(),
      prisma.usuario.count({ where: { rol: { clave: 'EMPLEADO' } } }),
      prisma.ticket.aggregate({
        where: { calificacion: { not: null } },
        _avg: { calificacion: true },
      }),
      prisma.ticket.findMany({
        where: {
          OR: [
            { creado_en: { gte: trendStart } },
            { resueltoEn: { gte: trendStart } },
          ],
        },
        select: { creado_en: true, resueltoEn: true },
      }),
      prisma.ticket.findMany({
        where: { asignadoAId: { not: null } },
        select: { asignadoAId: true, estado: true },
      }),
    ]);

    const statusCounts = new Map<string, number>(
      statusGroups.map((g) => [g.estado, g._count._all]),
    );
    const priorityCounts = new Map<string, number>(
      priorityGroups.map((g) => [g.prioridad, g._count._all]),
    );

    const total = statusGroups.reduce((sum, g) => sum + g._count._all, 0);
    const abiertos = statusCounts.get('ABIERTO') ?? 0;
    const enProgreso = statusCounts.get('EN_PROGRESO') ?? 0;
    const pendientes = statusCounts.get('PENDIENTE') ?? 0;
    const resueltos = statusCounts.get('RESUELTO') ?? 0;
    const cerrados = statusCounts.get('CERRADO') ?? 0;

    const tasaResolucion = total > 0 ? (resueltos + cerrados) / total : 0;

    const tiempoPromedioHoras =
      resolvedTickets.length > 0
        ? resolvedTickets.reduce((sum, t) => {
            if (!t.resueltoEn) return sum;
            return sum + (t.resueltoEn.getTime() - t.creado_en.getTime()) / 3_600_000;
          }, 0) / resolvedTickets.length
        : 0;

    const satisfaccionPromedio = calificacionesAgg._avg.calificacion ?? 0;

    const byStatus = Object.keys(STATUS_LABELS).map((key) => ({
      key,
      label: STATUS_LABELS[key],
      count: statusCounts.get(key) ?? 0,
    }));

    const byPriority = Object.keys(PRIORITY_LABELS).map((key) => ({
      key,
      label: PRIORITY_LABELS[key],
      count: priorityCounts.get(key) ?? 0,
    }));

    const categoryIds = categoryGroups
      .map((g) => g.categoriaId)
      .filter((cid): cid is string => cid !== null);

    const categorias = await prisma.categoria.findMany({
      where: { id: { in: categoryIds } },
      select: { id: true, nombre: true, color: true },
    });
    const categoriaMap = new Map(categorias.map((c) => [c.id, c]));

    const byCategory = categoryGroups.map((g) => {
      const cat = g.categoriaId ? categoriaMap.get(g.categoriaId) : undefined;
      return {
        label: cat?.nombre ?? 'Sin categoría',
        color: cat?.color ?? '#94a3b8',
        count: g._count._all,
      };
    });

    const agentIds = agentGroups
      .map((g) => g.asignadoAId)
      .filter((aid): aid is string => aid !== null);

    const agentes = await prisma.usuario.findMany({
      where: { id: { in: agentIds } },
      select: { id: true, nombre: true },
    });
    const agenteMap = new Map(agentes.map((a) => [a.id, a.nombre]));

    const byAgent = agentIds.map((agentId) => {
      const tickets = agentTickets.filter((t) => t.asignadoAId === agentId);
      return {
        id: agentId,
        nombre: agenteMap.get(agentId) ?? 'Desconocido',
        asignados: tickets.length,
        resueltos: tickets.filter(
          (t) => t.estado === 'RESUELTO' || t.estado === 'CERRADO',
        ).length,
        pendientes: tickets.filter((t) => t.estado === 'PENDIENTE').length,
      };
    });

    const dailyTrendMap = new Map<string, { creados: number; resueltos: number }>();
    for (let i = 0; i < 14; i += 1) {
      const day = new Date(trendStart.getTime() + i * 24 * 60 * 60 * 1000);
      dailyTrendMap.set(toDateKey(day), { creados: 0, resueltos: 0 });
    }

    for (const ticket of trendTickets) {
      const createdKey = toDateKey(ticket.creado_en);
      const createdBucket = dailyTrendMap.get(createdKey);
      if (createdBucket) createdBucket.creados += 1;

      if (ticket.resueltoEn) {
        const resolvedKey = toDateKey(ticket.resueltoEn);
        const resolvedBucket = dailyTrendMap.get(resolvedKey);
        if (resolvedBucket) resolvedBucket.resueltos += 1;
      }
    }

    const dailyTrend = Array.from(dailyTrendMap.entries()).map(([date, counts]) => ({
      date,
      creados: counts.creados,
      resueltos: counts.resueltos,
    }));

    return NextResponse.json({
      kpis: {
        total,
        abiertos,
        enProgreso,
        pendientes,
        resueltos,
        cerrados,
        tasaResolucion,
        tiempoPromedioHoras,
        satisfaccionPromedio,
        totalUsuarios,
        totalEmpleados,
      },
      byStatus,
      byPriority,
      byCategory,
      byAgent,
      dailyTrend,
    });
  } catch (error) {
    return handleError(error);
  }
}
