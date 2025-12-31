"use client";

import { LoadingButton } from "@/shared/components/ui/loading-button";
import { authClient } from "@/core/auth/auth-client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authToasts } from "@/core/auth/auth-toasts";
import { mapAuthError } from "@/core/auth/auth-errors";

export function LogoutButton() {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleLogout() {
    setLoading(true);

    const toastId = authToasts.loading("Cerrando sesión");

    const { error } = await authClient.signOut();

    setLoading(false);
    authToasts.dismiss(toastId);

    if (error) {
      authToasts.error(mapAuthError(error.code));
      return;
    }

    authToasts.success("Sesión cerrada, vuelve pronto!");
    router.push("/login");
  }


  return (
    <LoadingButton
      variant="destructive"
      onClick={handleLogout}
      loading={loading}
      className="w-full dark:bg-destructive/80 "
    >
      Cerrar Sesión
    </LoadingButton>
  );
}
