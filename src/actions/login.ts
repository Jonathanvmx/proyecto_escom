// src/actions/login.ts
"use server";

import { signIn, signOut } from "@/auth";
import { AuthError } from "next-auth";
import { loginSchema, loginAdminSchema } from "@/lib/zod";
import { prisma } from "@/lib/db";
import type { RolClave } from "@/types/next-auth";
import { z } from "zod";

const ROLE_HOME: Record<RolClave, string> = {
    ADMIN: "/admin/dashboard",
    EMPLEADO: "/empleado",
    USUARIO: "/usuario",
};

type LoginResult =
    | { success: true; redirectTo: string }
    | { error: string };

async function resolveRedirectForEmail(email: string): Promise<string> {
    const user = await prisma.usuario.findUnique({
        where: { correo: email },
        include: { rol: true },
    });

    if (!user || !user.activo) {
        return "/login";
    }

    const role = user.rol.clave as RolClave;
    return ROLE_HOME[role] ?? "/usuario";
}

async function performCredentialsLogin(
    email: string,
    password: string,
): Promise<LoginResult> {
    const redirectTo = await resolveRedirectForEmail(email);

    try {
        await signIn("credentials", {
            email,
            password,
            redirect: false,
        });
    } catch (error) {
        if (error instanceof AuthError) {
            switch (error.type) {
                case "CredentialsSignin":
                    return { error: "Credenciales inválidas!" };
                default:
                    return { error: "Algo salió mal!" };
            }
        }
        throw error;
    }

    return { success: true, redirectTo };
}

export const login = async (
    values: z.infer<typeof loginSchema>,
): Promise<LoginResult> => {
    const validatedFields = loginSchema.safeParse(values);

    if (!validatedFields.success) {
        return { error: "Campos inválidos!" };
    }

    const { email, password } = validatedFields.data;

    return performCredentialsLogin(email, password);
};

export const loginAdmin = async (
    values: z.infer<typeof loginAdminSchema>,
): Promise<LoginResult> => {
    const validatedFields = loginAdminSchema.safeParse(values);

    if (!validatedFields.success) {
        return { error: "Campos inválidos!" };
    }

    const { email, password } = validatedFields.data;

    return performCredentialsLogin(email, password);
};

export const logout = async () => {
    await signOut({ redirect: false });
};
