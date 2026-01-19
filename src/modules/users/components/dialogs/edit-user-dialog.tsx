"use client";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { useTransition } from "react"

import { Loader2 } from "lucide-react"
import { Button } from "@/core/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, } from "@/core/ui/dialog"
import { Field, FieldLabel, FieldDescription, FieldError, FieldGroup, } from "@/core/ui/field"
import { Input } from "@/core/ui/input"
import { PasswordInput } from "@/core/ui/password-input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, } from "@/core/ui/select"

import { updateUser } from "../../actions/update-user";
import { updateUserSchema, UpdateUserInput, UserData } from "../../schemas";
import { getErrorMessage } from "@/core/errors/error-mapping";

const roles = ["Admin", "Editor", "Viewer"];
const positions = ["Fisioterapeuta", "Secretaria", "Secretario", "Otro"];

interface EditUserDialogProps {
  user: UserData;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditUserDialog({ user, open, onOpenChange: setOpen }: EditUserDialogProps) {
  const [isPending, startTransition] = useTransition();

  const editUserForm = useForm<UpdateUserInput>({
    resolver: zodResolver(updateUserSchema),
    defaultValues: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role as any,
      position: user.position as any,
      password: "",
      confirmPassword: "",
    },
  });

  function onSubmit(values: UpdateUserInput) {
    startTransition(async () => {
      try {

        const result = await updateUser(values);

        if (result.warning) {
          // Éxito parcial: datos actualizados pero contraseña falló
          const warningMessage = getErrorMessage(result.warning);
          toast.warning(`Usuario actualizado, pero ${warningMessage.toLowerCase()}`);
        } else {
          // Éxito total
          toast.success("Usuario actualizado");
        }
        setOpen(false);
      } catch (error: any) {
        const message = getErrorMessage(error.message);
        toast.error(message);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent scrollable >
        <form onSubmit={editUserForm.handleSubmit(onSubmit)} className="flex flex-col h-full overflow-hidden">
          <DialogHeader className="p-6 pb-2">
            <DialogTitle>Editar Usuario</DialogTitle>
            <DialogDescription>
              Modifica los detalles del usuario.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 p-6 py-2 flex-1 overflow-y-auto">

            <FieldGroup>
              <Controller
                name="name"
                control={editUserForm.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel className="gap-0.5" htmlFor="name">Nombre<span className="text-red-500">*</span></FieldLabel>
                    <Input {...field} id="name" placeholder="Nombre completo" />
                    {fieldState.error && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />

              <Controller
                name="email"
                control={editUserForm.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel className="gap-0.5" htmlFor="email">Email<span className="text-red-500">*</span></FieldLabel>
                    <Input {...field} id="email" type="email" placeholder="Ingresa un email" />
                    {fieldState.error && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <Controller
                  name="role"
                  control={editUserForm.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel className="gap-0.5" htmlFor="role">Rol<span className="text-red-500">*</span></FieldLabel>
                      <Select onValueChange={field.onChange} value={field.value as string}>
                        <SelectTrigger id="role">
                          <SelectValue placeholder="Selecciona un rol" />
                        </SelectTrigger>
                        <SelectContent>
                          {roles.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      {fieldState.error && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />

                <Controller
                  name="position"
                  control={editUserForm.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel className="gap-0.5" htmlFor="position">Puesto<span className="text-red-500">*</span></FieldLabel>
                      <Select onValueChange={field.onChange} value={field.value as string}>
                        <SelectTrigger id="position">
                          <SelectValue placeholder="Puesto" />
                        </SelectTrigger>
                        <SelectContent>
                          {positions.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      {fieldState.error && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
              </div>

              <Controller
                name="password"
                control={editUserForm.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel className="gap-0.5" htmlFor="password">
                      Nueva contraseña (Opcional)
                    </FieldLabel>
                    <PasswordInput
                      {...field}
                      id="password"
                      placeholder="Dejar en blanco para mantener"
                    />
                    <FieldDescription className="text-xs">
                      Mínimo 8 caracteres y un caracter especial
                    </FieldDescription>
                    {fieldState.error && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />

              <Controller
                name="confirmPassword"
                control={editUserForm.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel className="gap-0.5" htmlFor="confirmPassword">
                      Confirmar contraseña
                    </FieldLabel>
                    <PasswordInput
                      {...field}
                      id="confirmPassword"
                      placeholder="Dejar en blanco para mantener"
                    />
                    {fieldState.error && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
            </FieldGroup>
          </div>
          <DialogFooter className="p-6 pt-2">
            <Button variant="outline" type="button" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Guardar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog >
  )
}
