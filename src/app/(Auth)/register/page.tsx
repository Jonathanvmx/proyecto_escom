// src/app/(Auth)/register/page.tsx
"use client";

import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

const DEMO_CREDENTIALS = [
  { role: "Admin", email: "admin@test.com", password: "admin123" },
  { role: "Empleado", email: "empleado@test.com", password: "empleado123" },
  { role: "Usuario", email: "usuario@test.com", password: "usuario123" },
] as const;

const RegisterPage = () => {
  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">Modo Demo</CardTitle>
          <CardDescription className="mb-4">
            El registro de nuevas cuentas está deshabilitado en esta demostración.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Puedes iniciar sesión con cualquiera de las siguientes cuentas de
            demostración:
          </p>

          <ul className="space-y-2">
            {DEMO_CREDENTIALS.map((cred) => (
              <li
                key={cred.role}
                className="rounded-md border p-3 text-sm"
              >
                <p className="font-medium">{cred.role}</p>
                <p className="text-muted-foreground">
                  {cred.email} / {cred.password}
                </p>
              </li>
            ))}
          </ul>
        </CardContent>

        <CardFooter className="flex justify-center">
          <Button asChild className="w-full">
            <Link href="/login">Ir a Iniciar Sesión</Link>
          </Button>
        </CardFooter>
      </Card>
    </motion.div>
  );
};

export default RegisterPage;
