import { toast } from "sonner";

type ToastId = string | number

export const authToasts = {
  loading: (message = "Cargando..."): ToastId =>
    toast.loading(message),
  success: (message: string) =>
    toast.success(message),
  error: (message = "Ha ocurrido un error") =>
    toast.error(message),
  dismiss: (id?: ToastId) =>
    toast.dismiss(id),
}