import { UnauthorizedError } from "@/core/errors/custom-errors";

export default async function TestErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const { type } = await searchParams;

  if (type === "auth") {
    // Simula el error de sesión expirada
    throw new UnauthorizedError();
  }

  if (type === "generic") {
    // Simula un crash genérico
    throw new Error("Este es un error genérico de prueba para verificar el Error Boundary.");
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 p-10">
      <h1 className="text-2xl font-bold">🧪 Laboratorio de Errores</h1>
      <p className="text-muted-foreground">
        Haz clic en los botones para disparar intencionalmente un error y probar la UI de `error.tsx`.
      </p>

      <div className="flex gap-4">
        <a
          href="/test-error?type=auth"
          className="rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
        >
          Probar "Sesión Expirada"
        </a>

        <a
          href="/test-error?type=generic"
          className="rounded-md bg-red-600 px-4 py-2 text-white hover:bg-red-700"
        >
          Probar Error Genérico
        </a>
      </div>
    </div>
  );
}
