"use client";

import { AlertTriangle, Home, LogIn, RefreshCw } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Button } from "@/core/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log del error para debugging/monitoreo
    console.error("🔴 Error Boundary capturó:", error);
  }, [error]);

  const router = useRouter();
  const pathname = usePathname();

  // Detectar si es un error de autenticación/sesión
  const isAuthError =
    error.message.includes("Debes iniciar sesión") ||
    error.name === "UnauthorizedError" ||
    error.message.includes("Unauthorized") ||
    // PRODUCTION FIX: Next.js obscures error messages in prod, so we check the digest
    error.digest === "AUTH_ERROR";

  if (isAuthError) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
        <div className="w-full max-w-md space-y-8 text-center animate-in fade-in zoom-in-95 duration-500">
          <div className="space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-muted">
              <LogIn className="h-8 w-8 text-foreground/60" />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-bold tracking-tight">
                Sesión Expirada
              </h1>
              <p className="text-muted-foreground">
                Tu sesión ha terminado. Por favor, inicia sesión nuevamente para
                continuar.
              </p>
            </div>
          </div>

          <Button
            onClick={() => (window.location.href = "/login")}
            className="w-full gap-2"
          >
            <LogIn className="h-4 w-4" />
            Ir al Login
          </Button>
        </div>
      </div>
    );
  }

  const goHomeOrReset = () => {
    if (pathname === "/dashboard") {
      reset();
      return;
    }

    router.replace("/dashboard");
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="w-full max-w-md space-y-8 text-center animate-in fade-in zoom-in-95 duration-500">
        <div className="space-y-4">
          <AlertTriangle className="mx-auto h-16 w-16 text-destructive animate-pulse" />
          <div className="space-y-4">
            <h1 className="text-3xl font-bold tracking-tight">
              Algo salió mal
            </h1>
            <p className="text-muted-foreground">
              Ha ocurrido un error inesperado. Por favor, intenta recargar la
              página.
            </p>
          </div>
        </div>

        {/* Mostrar detalles del error solo en desarrollo */}
        {process.env.NODE_ENV === "development" && (
          <div className="rounded-lg bg-destructive/10 p-4 text-left border border-destructive/20">
            <p className="text-xs font-semibold text-destructive mb-2">
              Error de Desarrollo:
            </p>
            <p className="text-sm font-mono text-destructive break-all">
              {error.message}
            </p>
            {error.digest && (
              <p className="text-xs text-muted-foreground mt-2">
                Digest: {error.digest}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Button onClick={reset} className="gap-2">
            <RefreshCw className="h-4 w-4" />
            Intentar de nuevo
          </Button>
          <Button
            variant="outline"
            onClick={() => goHomeOrReset()}
            className="gap-2"
          >
            <Home className="h-4 w-4" />
            Ir al inicio
          </Button>
        </div>

        <p className="text-xs text-muted-foreground">Centro CAF Acámbaro</p>
      </div>
    </div>
  );
}
