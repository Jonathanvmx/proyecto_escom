// src/actions/register.ts
"use server";

import * as z from "zod";
import { registerSchema } from "@/lib/zod";

export const register = async (
  _values: z.infer<typeof registerSchema>
): Promise<{ error?: string; success?: string }> => {
  return {
    error: "Modo Demo activo: la creación de cuentas nuevas está deshabilitada.",
  };
};
