// src/components/auth/FormLoginAdmin.tsx
"use client";

import { z } from "zod";
import { loginAdminSchema } from "@/lib/zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { loginAdmin } from "@/actions/login";
import { useState, useTransition } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ExclamationTriangleIcon } from "@radix-ui/react-icons";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

const DEMO_ACCOUNTS = [
  { label: "Admin", email: "admin@test.com", password: "admin123" },
  { label: "Empleado", email: "empleado@test.com", password: "empleado123" },
  { label: "Usuario", email: "usuario@test.com", password: "usuario123" },
] as const;

const FormLoginAdmin = () => {
  const [error, setError] = useState<string | undefined>("");
  const [isPending, startTransition] = useTransition();
  const { update } = useSession();
  const router = useRouter();

  const form = useForm<z.infer<typeof loginAdminSchema>>({
    resolver: zodResolver(loginAdminSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  function onSubmit(values: z.infer<typeof loginAdminSchema>) {
    setError("");

    startTransition(async () => {
      const data = await loginAdmin(values);

      if ("error" in data) {
        setError(data.error);
        return;
      }

      await update();
      router.push(data.redirectTo);
      router.refresh();
    });
  }

  function fillDemoAccount(email: string, password: string) {
    form.setValue("email", email, { shouldValidate: true });
    form.setValue("password", password, { shouldValidate: true });
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input
                  disabled={isPending}
                  type="email"
                  placeholder="admin@tuempresa.com"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Password</FormLabel>
              <FormControl>
                <Input disabled={isPending} type="password" placeholder="••••••••" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {error && (
          <Alert variant="destructive">
            <ExclamationTriangleIcon className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <Button disabled={isPending} type="submit" className="w-full">
          Iniciar Sesión
        </Button>

        <div className="space-y-2 pt-2">
          <p className="text-xs text-muted-foreground text-center">
            Cuentas de demostración
          </p>
          <div className="grid grid-cols-3 gap-2">
            {DEMO_ACCOUNTS.map((account) => (
              <Button
                key={account.label}
                type="button"
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={() => fillDemoAccount(account.email, account.password)}
              >
                {account.label}
              </Button>
            ))}
          </div>
        </div>
      </form>
    </Form>
  );
};

export default FormLoginAdmin;
