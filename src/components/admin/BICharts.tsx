// src/components/admin/BICharts.tsx
'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export interface BIKpis {
  total: number;
  abiertos: number;
  enProgreso: number;
  pendientes: number;
  resueltos: number;
  cerrados: number;
  tasaResolucion: number;
  tiempoPromedioHoras: number;
  satisfaccionPromedio: number;
  totalUsuarios: number;
  totalEmpleados: number;
}

export interface BISlice {
  key: string;
  label: string;
  count: number;
}

export interface BICategory {
  label: string;
  color: string;
  count: number;
}

export interface BIAgent {
  id: string;
  nombre: string;
  asignados: number;
  resueltos: number;
  pendientes: number;
}

export interface BITrendPoint {
  date: string;
  creados: number;
  resueltos: number;
}

export interface BIData {
  kpis: BIKpis;
  byStatus: BISlice[];
  byPriority: BISlice[];
  byCategory: BICategory[];
  byAgent: BIAgent[];
  dailyTrend: BITrendPoint[];
}

const CHART_COLORS = [
  'hsl(var(--chart-1))',
  'hsl(var(--chart-2))',
  'hsl(var(--chart-3))',
  'hsl(var(--chart-4))',
  'hsl(var(--chart-5))',
];

function formatNumber(value: number): string {
  return new Intl.NumberFormat('es-MX').format(value);
}

function formatPercent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

function formatHours(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0 h';
  if (value < 24) return `${value.toFixed(1)} h`;
  return `${(value / 24).toFixed(1)} d`;
}

function formatDayLabel(dateKey: string): string {
  const [, month, day] = dateKey.split('-');
  return `${day}/${month}`;
}

/* ----------------------------- Count-up hook ----------------------------- */

function useCountUp(target: number, duration = 0.9, enabled = true): number {
  const [value, setValue] = useState(enabled ? 0 : target);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled) {
      setValue(target);
      return;
    }
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / 1000 / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(target * eased);
      if (progress < 1) frameRef.current = requestAnimationFrame(tick);
    };
    frameRef.current = requestAnimationFrame(tick);
    return () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    };
  }, [target, duration, enabled]);

  return value;
}

/* ----------------------------- KPI Cards ----------------------------- */

function KpiCard({
  title,
  value,
  hint,
  index,
  reduceMotion,
}: {
  title: string;
  value: string;
  hint?: string;
  index: number;
  reduceMotion: boolean;
}) {
  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 16, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={
        reduceMotion
          ? { duration: 0 }
          : { type: 'spring', stiffness: 260, damping: 24, delay: index * 0.06 }
      }
    >
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            {title}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-semibold tabular-nums tracking-tight">
            {value}
          </p>
          {hint ? (
            <p className="mt-1 text-xs text-muted-foreground tabular-nums">{hint}</p>
          ) : null}
        </CardContent>
      </Card>
    </motion.div>
  );
}

function NumericKpiCard({
  title,
  value,
  format,
  hint,
  index,
  reduceMotion,
}: {
  title: string;
  value: number;
  format: (n: number) => string;
  hint?: string;
  index: number;
  reduceMotion: boolean;
}) {
  const animated = useCountUp(value, 0.9, !reduceMotion);
  return (
    <KpiCard
      title={title}
      value={format(animated)}
      hint={hint}
      index={index}
      reduceMotion={reduceMotion}
    />
  );
}

/* ----------------------------- Donut Chart ----------------------------- */

function DonutChart({ data }: { data: BISlice[] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const reduceMotion = useReducedMotion() ?? false;

  const total = useMemo(
    () => data.reduce((sum, slice) => sum + slice.count, 0),
    [data],
  );

  const radius = 70;
  const strokeWidth = 26;
  const circumference = 2 * Math.PI * radius;

  const segments = useMemo(() => {
    let offset = 0;
    return data.map((slice, index) => {
      const fraction = total > 0 ? slice.count / total : 0;
      const length = fraction * circumference;
      const segment = {
        ...slice,
        index,
        color: CHART_COLORS[index % CHART_COLORS.length],
        length,
        dashArray: `${length} ${Math.max(0, circumference - length)}`,
        dashOffset: -offset,
        fraction,
      };
      offset += length;
      return segment;
    });
  }, [data, total, circumference]);

  const active = activeIndex !== null ? segments[activeIndex] : null;

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:justify-center">
      <div className="relative shrink-0">
        <svg
          viewBox="0 0 200 200"
          className="h-44 w-44 -rotate-90"
          role="img"
          aria-label="Distribución de tickets por estado"
        >
          <circle
            cx="100"
            cy="100"
            r={radius}
            fill="none"
            stroke="hsl(var(--muted))"
            strokeWidth={strokeWidth}
          />
          {segments.map((segment) =>
            segment.count > 0 ? (
              <motion.circle
                key={segment.key}
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                stroke={segment.color}
                strokeLinecap="butt"
                strokeDashoffset={segment.dashOffset}
                initial={
                  reduceMotion
                    ? { strokeDasharray: segment.dashArray, opacity: 1 }
                    : { strokeDasharray: `0 ${circumference}`, opacity: 0 }
                }
                animate={{
                  strokeDasharray: segment.dashArray,
                  strokeWidth:
                    activeIndex === segment.index ? strokeWidth + 6 : strokeWidth,
                  opacity:
                    activeIndex === null || activeIndex === segment.index
                      ? 1
                      : 0.35,
                }}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : {
                        strokeDasharray: {
                          duration: 0.75,
                          ease: 'easeOut',
                          delay: segment.index * 0.1,
                        },
                        strokeWidth: { duration: 0.18, ease: 'easeOut' },
                        opacity: { duration: 0.2 },
                      }
                }
                className="cursor-pointer"
                onMouseEnter={() => setActiveIndex(segment.index)}
                onMouseLeave={() => setActiveIndex(null)}
              />
            ) : null,
          )}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-semibold tabular-nums">
            {formatNumber(active ? active.count : total)}
          </span>
          <span className="text-xs text-muted-foreground">
            {active ? active.label : 'Total'}
          </span>
        </div>
      </div>

      <ul className="grid w-full max-w-xs grid-cols-1 gap-2">
        {segments.map((segment) => (
          <li
            key={segment.key}
            className="flex items-center justify-between gap-3 rounded-md px-2 py-1 text-sm transition-colors hover:bg-muted/60"
            onMouseEnter={() => setActiveIndex(segment.index)}
            onMouseLeave={() => setActiveIndex(null)}
          >
            <span className="flex items-center gap-2">
              <span
                className="inline-block h-3 w-3 shrink-0 rounded-sm"
                style={{ backgroundColor: segment.color }}
              />
              <span className="text-foreground">{segment.label}</span>
            </span>
            <span className="flex items-center gap-2 tabular-nums text-muted-foreground">
              <span className="font-medium text-foreground">
                {formatNumber(segment.count)}
              </span>
              <span className="w-12 text-right">
                {formatPercent(segment.fraction)}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ----------------------------- Trend Chart ----------------------------- */

type TrendFilter = 'todos' | 'creados' | 'resueltos';

function TrendChart({ data }: { data: BITrendPoint[] }) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [filter, setFilter] = useState<TrendFilter>('todos');
  const reduceMotion = useReducedMotion() ?? false;

  const width = 640;
  const height = 260;
  const padding = { top: 20, right: 20, bottom: 36, left: 40 };
  const innerWidth = width - padding.left - padding.right;
  const innerHeight = height - padding.top - padding.bottom;

  const showCreados = filter === 'todos' || filter === 'creados';
  const showResueltos = filter === 'todos' || filter === 'resueltos';

  const maxValue = useMemo(() => {
    const max = data.reduce((acc, point) => {
      const values: number[] = [];
      if (showCreados) values.push(point.creados);
      if (showResueltos) values.push(point.resueltos);
      return Math.max(acc, ...values, 0);
    }, 0);
    return max > 0 ? max : 1;
  }, [data, showCreados, showResueltos]);

  const stepX = data.length > 1 ? innerWidth / (data.length - 1) : innerWidth;
  const xFor = (index: number) => padding.left + index * stepX;
  const yFor = (value: number) =>
    padding.top + innerHeight - (value / maxValue) * innerHeight;

  const buildLinePath = (key: 'creados' | 'resueltos') =>
    data.length === 0
      ? ''
      : data
          .map(
            (point, index) =>
              `${index === 0 ? 'M' : 'L'} ${xFor(index)} ${yFor(point[key])}`,
          )
          .join(' ');

  const buildAreaPath = (key: 'creados' | 'resueltos') => {
    if (data.length === 0) return '';
    const line = buildLinePath(key);
    const baseline = padding.top + innerHeight;
    return `${line} L ${xFor(data.length - 1)} ${baseline} L ${xFor(0)} ${baseline} Z`;
  };

  const creadosPath = useMemo(
    () => buildLinePath('creados'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, stepX, maxValue],
  );
  const resueltosPath = useMemo(
    () => buildLinePath('resueltos'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, stepX, maxValue],
  );
  const creadosArea = useMemo(
    () => buildAreaPath('creados'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, stepX, maxValue],
  );
  const resueltosArea = useMemo(
    () => buildAreaPath('resueltos'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, stepX, maxValue],
  );

  const gridLines = [0, 0.25, 0.5, 0.75, 1];
  const hovered = hoverIndex !== null ? data[hoverIndex] : null;

  const filters: { key: TrendFilter; label: string }[] = [
    { key: 'todos', label: 'Todos' },
    { key: 'creados', label: 'Creados' },
    { key: 'resueltos', label: 'Resueltos' },
  ];

  return (
    <div className="w-full">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: 'hsl(var(--chart-1))' }}
            />
            Creados
          </span>
          <span className="flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: 'hsl(var(--chart-2))' }}
            />
            Resueltos
          </span>
        </div>

        <div
          className="inline-flex items-center rounded-md border border-border bg-muted/40 p-0.5"
          role="group"
          aria-label="Filtrar series de tendencia"
        >
          {filters.map((f) => {
            const active = filter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                aria-pressed={active}
                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="relative">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-64 w-full"
          role="img"
          aria-label="Tendencia de tickets creados y resueltos en los últimos 14 días"
        >
          <defs>
            <linearGradient id="trend-creados-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(var(--chart-1))" stopOpacity="0.28" />
              <stop offset="100%" stopColor="hsl(var(--chart-1))" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="trend-resueltos-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(var(--chart-2))" stopOpacity="0.22" />
              <stop offset="100%" stopColor="hsl(var(--chart-2))" stopOpacity="0" />
            </linearGradient>
          </defs>

          {gridLines.map((ratio) => {
            const y = padding.top + innerHeight * (1 - ratio);
            return (
              <g key={ratio}>
                <line
                  x1={padding.left}
                  x2={width - padding.right}
                  y1={y}
                  y2={y}
                  stroke="hsl(var(--border))"
                  strokeWidth={1}
                  strokeDasharray={ratio === 0 ? undefined : '3 3'}
                />
                <text
                  x={padding.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-muted-foreground text-[10px]"
                >
                  {Math.round(maxValue * ratio)}
                </text>
              </g>
            );
          })}

          {showCreados ? (
            <motion.path
              d={creadosArea}
              fill="url(#trend-creados-fill)"
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { duration: 0.6, ease: 'easeOut', delay: 0.15 }
              }
            />
          ) : null}

          {showResueltos ? (
            <motion.path
              d={resueltosArea}
              fill="url(#trend-resueltos-fill)"
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { duration: 0.6, ease: 'easeOut', delay: 0.25 }
              }
            />
          ) : null}

          {showCreados ? (
            <motion.path
              d={creadosPath}
              fill="none"
              stroke="hsl(var(--chart-1))"
              strokeWidth={2.5}
              strokeLinejoin="round"
              strokeLinecap="round"
              initial={reduceMotion ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={
                reduceMotion ? { duration: 0 } : { duration: 0.9, ease: 'easeOut' }
              }
            />
          ) : null}

          {showResueltos ? (
            <motion.path
              d={resueltosPath}
              fill="none"
              stroke="hsl(var(--chart-2))"
              strokeWidth={2.5}
              strokeLinejoin="round"
              strokeLinecap="round"
              strokeDasharray="6 4"
              initial={reduceMotion ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { duration: 0.9, ease: 'easeOut', delay: 0.1 }
              }
            />
          ) : null}

          {data.map((point, index) => {
            const x = xFor(index);
            const isHovered = hoverIndex === index;
            return (
              <g key={point.date}>
                {showCreados ? (
                  <motion.circle
                    cx={x}
                    cy={yFor(point.creados)}
                    r={isHovered ? 4.5 : 3}
                    fill="hsl(var(--chart-1))"
                    stroke="hsl(var(--background))"
                    strokeWidth={1.5}
                    initial={reduceMotion ? false : { scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : {
                            type: 'spring',
                            stiffness: 320,
                            damping: 20,
                            delay: 0.35 + index * 0.03,
                          }
                    }
                    style={{ transformOrigin: `${x}px ${yFor(point.creados)}px` }}
                  />
                ) : null}
                {showResueltos ? (
                  <motion.circle
                    cx={x}
                    cy={yFor(point.resueltos)}
                    r={isHovered ? 4.5 : 3}
                    fill="hsl(var(--chart-2))"
                    stroke="hsl(var(--background))"
                    strokeWidth={1.5}
                    initial={reduceMotion ? false : { scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : {
                            type: 'spring',
                            stiffness: 320,
                            damping: 20,
                            delay: 0.4 + index * 0.03,
                          }
                    }
                    style={{ transformOrigin: `${x}px ${yFor(point.resueltos)}px` }}
                  />
                ) : null}

                {index % 2 === 0 ? (
                  <text
                    x={x}
                    y={height - 12}
                    textAnchor="middle"
                    className="fill-muted-foreground text-[10px]"
                  >
                    {formatDayLabel(point.date)}
                  </text>
                ) : null}

                <rect
                  x={x - stepX / 2}
                  y={padding.top}
                  width={stepX}
                  height={innerHeight}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoverIndex(index)}
                  onMouseLeave={() => setHoverIndex(null)}
                />
              </g>
            );
          })}

          {hoverIndex !== null ? (
            <line
              x1={xFor(hoverIndex)}
              x2={xFor(hoverIndex)}
              y1={padding.top}
              y2={padding.top + innerHeight}
              stroke="hsl(var(--muted-foreground))"
              strokeWidth={1}
              strokeDasharray="4 4"
              opacity={0.6}
              pointerEvents="none"
            />
          ) : null}
        </svg>

        {hovered && hoverIndex !== null ? (
          <div
            className="pointer-events-none absolute top-2 z-10 rounded-md border border-border bg-card px-3 py-2 text-xs shadow-md"
            style={{
              left: `${(xFor(hoverIndex) / width) * 100}%`,
              transform: 'translateX(-50%)',
            }}
          >
            <p className="mb-1 font-medium text-foreground">
              {formatDayLabel(hovered.date)}
            </p>
            {showCreados ? (
              <p className="flex items-center gap-1.5 text-muted-foreground">
                <span
                  className="inline-block h-2 w-2 rounded-sm"
                  style={{ backgroundColor: 'hsl(var(--chart-1))' }}
                />
                Creados:{' '}
                <span className="tabular-nums text-foreground">{hovered.creados}</span>
              </p>
            ) : null}
            {showResueltos ? (
              <p className="flex items-center gap-1.5 text-muted-foreground">
                <span
                  className="inline-block h-2 w-2 rounded-sm"
                  style={{ backgroundColor: 'hsl(var(--chart-2))' }}
                />
                Resueltos:{' '}
                <span className="tabular-nums text-foreground">
                  {hovered.resueltos}
                </span>
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* ----------------------------- Horizontal Bars ----------------------------- */

function HorizontalBars({
  items,
}: {
  items: { label: string; count: number; color: string }[];
}) {
  const reduceMotion = useReducedMotion() ?? false;
  const total = items.reduce((sum, item) => sum + item.count, 0);

  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">Sin datos disponibles.</p>;
  }

  return (
    <ul className="space-y-3">
      {items.map((item, index) => {
        const sharePct = total > 0 ? (item.count / total) * 100 : 0;
        return (
          <li key={item.label}>
            <div className="mb-1 flex items-center justify-between text-sm">
              <span className="truncate text-foreground">{item.label}</span>
              <span className="ml-2 shrink-0 tabular-nums text-muted-foreground">
                {formatNumber(item.count)} · {sharePct.toFixed(1)}%
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
              <motion.div
                className="h-full rounded-full"
                style={{
                  width: `${sharePct}%`,
                  backgroundColor: item.color,
                  transformOrigin: 'left center',
                }}
                initial={reduceMotion ? false : { scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : {
                        type: 'spring',
                        stiffness: 180,
                        damping: 22,
                        delay: index * 0.08,
                      }
                }
                aria-hidden="true"
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/* ----------------------------- Agent Stacked Bars ----------------------------- */

function AgentBars({ agents }: { agents: BIAgent[] }) {
  const reduceMotion = useReducedMotion() ?? false;

  if (agents.length === 0) {
    return <p className="text-sm text-muted-foreground">Sin empleados asignados.</p>;
  }

  const sorted = [...agents].sort((a, b) => b.asignados - a.asignados);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-2.5 rounded-sm"
            style={{ backgroundColor: 'hsl(var(--chart-2))' }}
          />
          Resueltos
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-2.5 rounded-sm"
            style={{ backgroundColor: 'hsl(var(--chart-3))' }}
          />
          Pendientes
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-2.5 rounded-sm"
            style={{ backgroundColor: 'hsl(var(--chart-1))' }}
          />
          En curso
        </span>
      </div>

      <ul className="space-y-3">
        {sorted.map((agent, rowIndex) => {
          const enCurso = Math.max(
            0,
            agent.asignados - agent.resueltos - agent.pendientes,
          );
          const total = agent.asignados || 1;
          const resueltosPct = (agent.resueltos / total) * 100;
          const pendientesPct = (agent.pendientes / total) * 100;
          const enCursoPct = (enCurso / total) * 100;

          const segments = [
            { key: 'resueltos', pct: resueltosPct, count: agent.resueltos, color: 'hsl(var(--chart-2))', label: 'Resueltos' },
            { key: 'pendientes', pct: pendientesPct, count: agent.pendientes, color: 'hsl(var(--chart-3))', label: 'Pendientes' },
            { key: 'enCurso', pct: enCursoPct, count: enCurso, color: 'hsl(var(--chart-1))', label: 'En curso' },
          ];

          return (
            <li key={agent.id}>
              <div className="mb-1 flex items-center justify-between text-sm">
                <span className="truncate text-foreground">{agent.nombre}</span>
                <span className="ml-2 shrink-0 tabular-nums text-muted-foreground">
                  {agent.asignados} asignados
                </span>
              </div>
              <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted">
                {segments.map((seg, segIndex) =>
                  seg.count > 0 ? (
                    <motion.div
                      key={seg.key}
                      className="h-full"
                      style={{
                        width: `${seg.pct}%`,
                        backgroundColor: seg.color,
                        transformOrigin: 'left center',
                      }}
                      initial={reduceMotion ? false : { scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={
                        reduceMotion
                          ? { duration: 0 }
                          : {
                              type: 'spring',
                              stiffness: 200,
                              damping: 24,
                              delay: rowIndex * 0.06 + segIndex * 0.05,
                            }
                      }
                      title={`${seg.label}: ${seg.count}`}
                    />
                  ) : null,
                )}
              </div>
              <div className="mt-1 flex gap-3 text-xs tabular-nums text-muted-foreground">
                <span>{agent.resueltos} resueltos</span>
                <span>{agent.pendientes} pendientes</span>
                <span>{enCurso} en curso</span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ----------------------------- Main Component ----------------------------- */

export default function BICharts({ data }: { data: BIData }) {
  const reduceMotion = useReducedMotion() ?? false;
  const { kpis, byStatus, byPriority, byCategory, byAgent, dailyTrend } = data;

  const activos = kpis.abiertos + kpis.enProgreso + kpis.pendientes;

  const priorityItems = byPriority.map((item, index) => ({
    label: item.label,
    count: item.count,
    color: CHART_COLORS[index % CHART_COLORS.length],
  }));

  const categoryItems = byCategory.map((item, index) => ({
    label: item.label,
    count: item.count,
    color: item.color || CHART_COLORS[index % CHART_COLORS.length],
  }));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <NumericKpiCard
          title="Tickets Totales"
          value={kpis.total}
          format={(n) => formatNumber(Math.round(n))}
          hint={`${formatNumber(kpis.resueltos)} resueltos · ${formatNumber(kpis.cerrados)} cerrados`}
          index={0}
          reduceMotion={reduceMotion}
        />
        <NumericKpiCard
          title="Tickets Activos"
          value={activos}
          format={(n) => formatNumber(Math.round(n))}
          hint={`${formatNumber(kpis.abiertos)} abiertos · ${formatNumber(kpis.enProgreso)} en progreso · ${formatNumber(kpis.pendientes)} pendientes`}
          index={1}
          reduceMotion={reduceMotion}
        />
        <NumericKpiCard
          title="Tasa de Resolución"
          value={kpis.tasaResolucion}
          format={(n) => formatPercent(n)}
          hint={`Tiempo promedio: ${formatHours(kpis.tiempoPromedioHoras)}`}
          index={2}
          reduceMotion={reduceMotion}
        />
        <NumericKpiCard
          title="Satisfacción Promedio"
          value={kpis.satisfaccionPromedio}
          format={(n) => `${n.toFixed(2)} / 5`}
          hint={`${formatNumber(kpis.totalUsuarios)} usuarios · ${formatNumber(kpis.totalEmpleados)} empleados`}
          index={3}
          reduceMotion={reduceMotion}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Tickets por Estado</CardTitle>
          </CardHeader>
          <CardContent>
            <DonutChart data={byStatus} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Tendencia últimos 14 días</CardTitle>
          </CardHeader>
          <CardContent>
            <TrendChart data={dailyTrend} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Distribución por Prioridad y Categoría
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <h3 className="mb-3 text-sm font-medium text-muted-foreground">
                Por Prioridad
              </h3>
              <HorizontalBars items={priorityItems} />
            </div>
            <div>
              <h3 className="mb-3 text-sm font-medium text-muted-foreground">
                Por Categoría
              </h3>
              <HorizontalBars items={categoryItems} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Rendimiento por Empleado</CardTitle>
          </CardHeader>
          <CardContent>
            <AgentBars agents={byAgent} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
