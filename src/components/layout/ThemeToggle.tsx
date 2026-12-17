// src/components/layout/ThemeToggle.tsx
"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

import { Button } from "@/components/ui/button";

export function ModeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const toggleTheme = () => {
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  };

  const isDark = mounted && resolvedTheme === "dark";
  const label = isDark ? "Cambiar a tema claro" : "Cambiar a tema oscuro";

  return (
    <Button
      variant="outline"
      size="icon"
      onClick={toggleTheme}
      aria-label={label}
      aria-pressed={isDark}
      title={label}
    >
      <span className="relative flex h-[1.2rem] w-[1.2rem] items-center justify-center">
        {mounted ? (
          <>
            <Sun
              aria-hidden="true"
              className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-transform duration-150 dark:rotate-0 dark:scale-100"
            />
            <Moon
              aria-hidden="true"
              className="absolute h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-transform duration-150 dark:-rotate-90 dark:scale-0"
            />
          </>
        ) : (
          <Sun aria-hidden="true" className="h-[1.2rem] w-[1.2rem]" />
        )}
      </span>
    </Button>
  );
}
