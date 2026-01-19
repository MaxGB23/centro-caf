"use client";

import { LoadingButton } from "@/shared/components/ui/loading-button";
import { authClient } from "@/core/auth/auth-client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { getErrorMessage } from "@/core/errors/error-mapping";

export function LogoutButton() {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleLogout() {
    setLoading(true);

    const toastId = toast.loading("Cerrando sesión");
    const { error } = await authClient.signOut();

    setLoading(false);
    toast.dismiss(toastId);

    if (error) {
      toast.error(getErrorMessage(error.code ?? ""));
      return;
    }

    toast.success("Sesión cerrada, vuelve pronto!");
    router.push("/login");
  }


  return (
    <LoadingButton
      variant="destructive"
      onClick={handleLogout}
      loading={loading}
      className="w-full"
    >
      Cerrar Sesión
    </LoadingButton>
  );
}
