import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/core/ui/button";

export default function NotFound() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background px-4 text-center">
      <div className="space-y-8 animate-in fade-in zoom-in-95 duration-600">
        <div className="space-y-4">
          <h1 className="text-8xl font-black tracking-tighter text-primary/20 select-none sm:text-9xl">
            404
          </h1>
          <div className="space-y-2">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Página no encontrada
            </h2>
            <p className="mx-auto max-w-[500px] text-muted-foreground md:text-lg">
              Lo sentimos, la página que estás buscando no existe o ha sido
              movida.
            </p>
          </div>
        </div>

        <div className="flex justify-center">
          <Button asChild size="lg" className="gap-2 shadow-lg">
            <Link href="/">
              <ArrowLeft className="h-4 w-4" />
              Volver al Inicio
            </Link>
          </Button>
        </div>
      </div>

      <div className="absolute bottom-8 text-xs text-muted-foreground">
        Centro CAF Acámbaro
      </div>
    </div>
  );
}
