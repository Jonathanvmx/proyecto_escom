// src/app/(inicio)/page.tsx
"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Button } from "@/components/ui/button";
import {
  Ticket,
  Users,
  BarChartHorizontal,
  ArrowRight,
  Inbox,
  ListFilter,
  Loader,
  CheckCircle2,
} from "lucide-react";

const STAGES = [
  { key: "recepcion", label: "Recepción", icon: Inbox },
  { key: "priorizacion", label: "Priorización", icon: ListFilter },
  { key: "proceso", label: "En Proceso", icon: Loader },
  { key: "resuelto", label: "Resuelto", icon: CheckCircle2 },
] as const;

const FEATURES = [
  {
    icon: Ticket,
    title: "Gestión Centralizada",
    description:
      "Recibe y gestiona tickets de múltiples canales en una bandeja de entrada unificada.",
  },
  {
    icon: Users,
    title: "Asignación de Equipo",
    description:
      "Asigna tickets automáticamente a los agentes correctos basado en reglas o departamento.",
  },
  {
    icon: BarChartHorizontal,
    title: "Reportes y Métricas",
    description:
      "Mide el tiempo de respuesta, la satisfacción del cliente y el rendimiento de tu equipo.",
  },
];

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

function TicketWorkflow() {
  const reduceMotion = useReducedMotion() ?? false;

  return (
    <div
      className="rounded-xl border border-border bg-card p-5 text-card-foreground shadow-lg"
      aria-label="Flujo ilustrativo de un ticket a través de las etapas de soporte"
    >
      <div className="mb-5 flex items-center justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Flujo de trabajo
          </p>
          <h2 className="text-lg font-bold">Ciclo de vida de un ticket</h2>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
          Ilustrativo
        </span>
      </div>

      <div className="relative">
        {!reduceMotion && (
          <motion.div
            className="pointer-events-none absolute top-5 z-10 h-2.5 w-2.5 rounded-full bg-primary shadow-[0_0_0_4px_hsl(var(--primary)/0.2)]"
            initial={{ left: "0%" }}
            animate={{ left: ["0%", "100%"] }}
            transition={{
              duration: 3.2,
              ease: "easeInOut",
              repeat: Infinity,
              repeatType: "reverse",
            }}
          />
        )}

        <div className="grid grid-cols-4 gap-2">
          {STAGES.map((stage, index) => {
            const Icon = stage.icon;
            return (
              <motion.div
                key={stage.key}
                className="flex flex-col items-center gap-2 text-center"
                initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { duration: 0.4, ease: EASE_OUT, delay: index * 0.08 }
                }
              >
                <motion.div
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background"
                  animate={
                    reduceMotion
                      ? undefined
                      : {
                          borderColor: [
                            "hsl(var(--border))",
                            "hsl(var(--primary))",
                            "hsl(var(--border))",
                          ],
                          scale: [1, 1.08, 1],
                        }
                  }
                  transition={
                    reduceMotion
                      ? undefined
                      : {
                          duration: 3.2,
                          ease: "easeInOut",
                          repeat: Infinity,
                          delay: index * 0.8,
                        }
                  }
                >
                  <Icon className="h-4 w-4 text-primary" aria-hidden="true" />
                </motion.div>
                <span className="text-[11px] font-medium leading-tight text-muted-foreground">
                  {stage.label}
                </span>
              </motion.div>
            );
          })}
        </div>

        <div className="absolute left-5 right-5 top-5 -z-0 h-px bg-border" aria-hidden="true" />
      </div>

      <div className="relative mt-6 h-16 overflow-hidden rounded-lg border border-border bg-muted/40">
        <motion.div
          className="absolute top-1/2 flex -translate-y-1/2 items-center gap-2 rounded-md border border-border bg-background px-3 py-2 shadow-sm"
          initial={reduceMotion ? { left: "4%" } : { left: "4%", opacity: 0 }}
          animate={
            reduceMotion
              ? { left: "4%" }
              : { left: ["4%", "72%"], opacity: [0, 1, 1, 0] }
          }
          transition={
            reduceMotion
              ? { duration: 0 }
              : {
                  duration: 3.2,
                  ease: "easeInOut",
                  repeat: Infinity,
                  repeatDelay: 0.4,
                }
          }
        >
          <Ticket className="h-4 w-4 text-primary" aria-hidden="true" />
          <span className="text-xs font-medium">Ticket</span>
        </motion.div>
      </div>

      <p className="mt-4 text-xs text-muted-foreground">
        Cada incidencia avanza por etapas claras hasta su resolución.
      </p>
    </div>
  );
}

const HomePage = () => {
  const reduceMotion = useReducedMotion() ?? false;

  return (
    <>
      <section className="container mx-auto px-4 py-24">
        <div className="grid grid-cols-1 items-center gap-12 md:grid-cols-2">
          <motion.div
            className="space-y-6"
            initial={reduceMotion ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              reduceMotion ? { duration: 0 } : { duration: 0.6, ease: EASE_OUT }
            }
          >
            <h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">
              Transforma tu Soporte al Cliente con Ticko
            </h1>

            <p className="max-w-xl text-lg text-muted-foreground">
              Centraliza, gestiona y resuelve todas las incidencias de tus clientes
              en una plataforma simple y potente.
            </p>

            <div className="flex flex-col gap-4 sm:flex-row">
              <Button size="lg" asChild>
                <Link href="/login">Explorar Demo Interactiva</Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/contactPage">
                  Solicitar una Demo
                  <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </motion.div>

          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={
              reduceMotion
                ? { duration: 0 }
                : { duration: 0.7, ease: EASE_OUT, delay: 0.1 }
            }
          >
            <TicketWorkflow />
          </motion.div>
        </div>
      </section>

      <section className="bg-gray-50 px-4 py-24 dark:bg-zinc-950">
        <div className="container mx-auto text-center">
          <h2 className="mb-4 text-3xl font-bold">
            Todo lo que necesitas en un solo lugar
          </h2>
          <p className="mx-auto mb-12 max-w-2xl text-lg text-muted-foreground">
            Desde la creación del ticket hasta la resolución, Ticko optimiza tu
            flujo de trabajo.
          </p>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            {FEATURES.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <motion.div
                  key={feature.title}
                  className="h-full space-y-3 rounded-lg bg-card p-6 text-left text-card-foreground shadow-md"
                  initial={reduceMotion ? false : { opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={
                    reduceMotion
                      ? { duration: 0 }
                      : { duration: 0.5, ease: EASE_OUT, delay: index * 0.08 }
                  }
                >
                  <Icon className="h-10 w-10 text-primary" aria-hidden="true" />
                  <h3 className="text-xl font-bold">{feature.title}</h3>
                  <p className="text-muted-foreground">{feature.description}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="container mx-auto px-4 py-24 text-center">
        <h2 className="mb-4 text-3xl font-bold">
          ¿Listo para optimizar tu soporte?
        </h2>
        <p className="mx-auto mb-8 max-w-xl text-lg text-muted-foreground">
          No dejes que otro ticket se pierda. Únete a las empresas que ya confían
          en Ticko para gestionar su soporte.
        </p>
        <Button size="lg" asChild>
          <Link href="/contactPage">Solicita tu Demo Gratuita</Link>
        </Button>
      </section>
    </>
  );
};

export default HomePage;
