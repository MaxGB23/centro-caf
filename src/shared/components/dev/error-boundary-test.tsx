"use client";

import { Bomb } from "lucide-react";
import { useState } from "react";
import { Button } from "@/core/ui/button";

/**
 * Componente de prueba para Error Boundary
 *
 * INSTRUCCIONES DE USO:
 * 1. Importa este componente en cualquier página del dashboard
 * 2. Renderízalo: <ErrorBoundaryTest />
 * 3. Haz clic en el botón "Lanzar Error"
 * 4. Deberías ver la página de error.tsx
 * 5. Haz clic en "Intentar de nuevo" para resetear
 *
 * IMPORTANTE: Elimina este componente después de probar
 */
export function ErrorBoundaryTest() {
  const [shouldThrow, setShouldThrow] = useState(false);

  if (shouldThrow) {
    // Esto lanzará un error que el Error Boundary atrapará
    throw new Error(
      "🧪 Error de prueba del Error Boundary - Esto es intencional",
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <Button
        onClick={() => setShouldThrow(true)}
        variant="destructive"
        size="sm"
        className="gap-2 shadow-lg"
      >
        <Bomb className="h-4 w-4" />
        Lanzar Error de Prueba
      </Button>
    </div>
  );
}
