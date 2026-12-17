// src/components/layout/Header.tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { useEffect, useRef, useState } from "react";
import { Ticket, Menu, X, LogOut, ChevronDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ModeToggle } from "@/components/layout/ThemeToggle";
import { RoleBadge } from "@/components/tickets/StatusBadges";

type NavLink = { href: string; label: string };

const PUBLIC_LINKS: NavLink[] = [
  { href: "/", label: "Inicio" },
  { href: "/aboutPage", label: "Acerca de" },
  { href: "/contactPage", label: "Contacto" },
];

const ROLE_LINKS: Record<string, NavLink[]> = {
  ADMIN: [
    { href: "/admin/dashboard", label: "Panel Admin & BI" },
    { href: "/empleado", label: "Panel Empleado" },
    { href: "/usuario", label: "Mis Tickets" },
  ],
  EMPLEADO: [
    { href: "/empleado", label: "Panel Empleado" },
    { href: "/usuario", label: "Mis Tickets" },
  ],
  USUARIO: [{ href: "/usuario", label: "Mis Tickets" }],
};

const PROTECTED_PREFIXES = ["/admin", "/empleado", "/usuario"];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function isProtectedPath(pathname: string) {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export default function Header() {
  const pathname = usePathname() || "/";
  const { data: session, status, update } = useSession();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const prevPathnameRef = useRef(pathname);

  const role = (session?.user as { role?: string } | undefined)?.role ?? "";
  const userName = session?.user?.name ?? session?.user?.email ?? "Mi cuenta";
  const isAuthenticated = status === "authenticated";
  const roleLinks = role ? ROLE_LINKS[role] ?? [] : [];

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Sync session on route transitions into protected areas so the header
  // always reflects the active session without a full reload.
  useEffect(() => {
    const prev = prevPathnameRef.current;
    prevPathnameRef.current = pathname;

    if (prev === pathname) return;
    if (status !== "unauthenticated") return;
    if (!isProtectedPath(pathname)) return;

    void update();
  }, [pathname, status, update]);

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await signOut({ redirect: false });
      // Always land on the real browser origin, never an internal bind address.
      window.location.assign("/");
    } catch {
      setIsSigningOut(false);
    }
  };

  const linkClass = (href: string) =>
    `relative inline-flex h-14 items-center text-sm transition-colors ${
      isActive(pathname, href)
        ? "text-foreground font-semibold"
        : "text-muted-foreground hover:text-foreground font-medium"
    }`;

  const activeIndicator = (href: string) =>
    isActive(pathname, href)
      ? "after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary"
      : "";

  return (
    <header
      className={`sticky top-0 z-50 w-full border-b transition-all duration-300 ease-in-out ${
        isScrolled
          ? "bg-background/95 backdrop-blur-lg shadow-md"
          : "bg-background/80 backdrop-blur-sm shadow-none"
      }`}
    >
      <div className="container mx-auto flex h-14 items-center justify-between gap-4 px-4">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-xl font-bold text-foreground"
          >
            <Ticket className="h-5 w-5 text-primary" aria-hidden="true" />
            Ticko
          </Link>

          <nav className="hidden items-center gap-6 md:flex" aria-label="Navegación principal">
            {PUBLIC_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`${linkClass(link.href)} ${activeIndicator(link.href)}`}
                aria-current={isActive(pathname, link.href) ? "page" : undefined}
              >
                {link.label}
              </Link>
            ))}

            {isAuthenticated && roleLinks.length > 0 && (
              <>
                <span className="h-6 w-px bg-border" aria-hidden="true" />
                {roleLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`${linkClass(link.href)} ${activeIndicator(link.href)}`}
                    aria-current={isActive(pathname, link.href) ? "page" : undefined}
                  >
                    {link.label}
                  </Link>
                ))}
              </>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <ModeToggle />

          {isAuthenticated ? (
            <div className="hidden items-center gap-2 md:flex">
              {role && <RoleBadge role={role} />}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="gap-1">
                    <span className="max-w-[10rem] truncate">{userName}</span>
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="truncate">{userName}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {roleLinks.map((link) => (
                    <DropdownMenuItem key={link.href} asChild>
                      <Link href={link.href}>{link.label}</Link>
                    </DropdownMenuItem>
                  ))}
                  {roleLinks.length > 0 && <DropdownMenuSeparator />}
                  <DropdownMenuItem
                    onSelect={(event) => {
                      event.preventDefault();
                      void handleSignOut();
                    }}
                    disabled={isSigningOut}
                    className="text-red-600 focus:text-red-600 dark:text-red-400"
                  >
                    <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
                    Cerrar sesión
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ) : (
            <div className="hidden items-center gap-2 md:flex">
              <span className="inline-flex items-center rounded-full border border-border bg-muted px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Demo
              </span>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/login">Iniciar Sesión</Link>
              </Button>
            </div>
          )}

          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </Button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          id="mobile-nav"
          className="border-t bg-background md:hidden"
          aria-label="Navegación móvil"
        >
          <div className="container mx-auto flex flex-col gap-1 px-4 py-3">
            {PUBLIC_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-md px-3 py-2 text-sm ${
                  isActive(pathname, link.href)
                    ? "bg-muted font-semibold text-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
                aria-current={isActive(pathname, link.href) ? "page" : undefined}
              >
                {link.label}
              </Link>
            ))}

            {isAuthenticated && roleLinks.length > 0 && (
              <>
                <span className="my-2 h-px w-full bg-border" aria-hidden="true" />
                {roleLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`rounded-md px-3 py-2 text-sm ${
                      isActive(pathname, link.href)
                        ? "bg-muted font-semibold text-foreground"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                    aria-current={isActive(pathname, link.href) ? "page" : undefined}
                  >
                    {link.label}
                  </Link>
                ))}
              </>
            )}

            <span className="my-2 h-px w-full bg-border" aria-hidden="true" />

            {isAuthenticated ? (
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2 px-3 py-1">
                  {role && <RoleBadge role={role} />}
                  <span className="truncate text-sm text-muted-foreground">{userName}</span>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void handleSignOut()}
                  disabled={isSigningOut}
                  className="justify-center"
                >
                  <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
                  Cerrar sesión
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2 px-3 py-1">
                  <span className="inline-flex items-center rounded-full border border-border bg-muted px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    Demo
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Modo demostración
                  </span>
                </div>
                <Button variant="outline" size="sm" asChild>
                  <Link href="/login">Iniciar Sesión</Link>
                </Button>
              </div>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
