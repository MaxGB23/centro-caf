"use client";

import { ArrowLeft, Home } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/core/ui/button";

export default function DashboardNotFound() {
  const router = useRouter();
  const handleBack = () => {
    if (window.history.length > 2) {
      router.back();
    } else {
      router.push("/dashboard");
    }
  };

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-background px-4 text-center">
      <div className="space-y-8 animate-in fade-in zoom-in-95 duration-600">
        <div className="space-y-4">
          <h1 className="text-8xl font-black tracking-tighter text-primary/20 select-none sm:text-9xl">
            404
          </h1>
          <div className="space-y-2">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Recurso no encontrado
            </h2>
            <p className="mx-auto max-w-[500px] text-muted-foreground md:text-lg">
              No pudimos encontrar la página o el recurso que estás buscando
              dentro del sistema. Verifique la URL o intente nuevamente.
            </p>
          </div>
        </div>

        <div className="flex justify-center gap-4">
          <Button
            size="lg"
            variant="outline"
            onClick={handleBack}
            className="w-32"
          >
            <ArrowLeft className="mr-1 h-4 w-4" />
            Regresar
          </Button>
          <Button
            size="lg"
            onClick={() => router.push("/dashboard")}
            className="w-32"
          >
            <Home className="mr-1 h-4 w-4" />
            Inicio
          </Button>
        </div>
      </div>

      <div className="absolute bottom-8 text-xs text-muted-foreground">
        Centro CAF Acámbaro
      </div>
    </div>
  );
}
