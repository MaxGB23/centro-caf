"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { Button } from "@/core/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/core/ui/field";
import { Input } from "@/core/ui/input";
import { PasswordInput } from "@/core/ui/password-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/ui/select";
import { LoadingButton } from "@/shared/components/ui/loading-button";
import { updateUser } from "../../actions/update-user";
import {
  type UpdateUserFormValues,
  type UserData,
  updateUserFormSchema,
} from "../../schemas";

const roles = ["Admin", "Editor", "Viewer"];
const positions = ["Fisioterapeuta", "Secretaria", "Secretario", "Otro"];

interface EditUserDialogProps {
  user: UserData;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditUserDialog({
  user,
  open,
  onOpenChange: setOpen,
}: EditUserDialogProps) {
  const [isPending, startTransition] = useTransition();

  const form = useForm<UpdateUserFormValues>({
    resolver: zodResolver(updateUserFormSchema),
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

  function onSubmit(values: UpdateUserFormValues) {
    startTransition(async () => {
      const result = await updateUser(values);

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      if ("warning" in result && result.warning) {
        // Éxito parcial: datos actualizados pero contraseña falló
        const warningMessage = getErrorMessage(result.warning);
        toast.warning(
          `Usuario actualizado, pero ${warningMessage.toLowerCase()}`,
        );
      } else {
        // Éxito total
        toast.success("Usuario actualizado");
      }
      setOpen(false);
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(newOpen) => {
        if (!newOpen && isPending) return;
        setOpen(newOpen);
      }}
    >
      <DialogContent scrollable>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col h-full overflow-hidden"
        >
          <DialogHeader className="p-6 pb-2">
            <DialogTitle>Editar Usuario</DialogTitle>
            <DialogDescription>
              Modifica los detalles del usuario.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 p-6 py-2 flex-1 overflow-y-auto">
            <fieldset disabled={isPending}>
              <FieldGroup>
                <Controller
                  name="name"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel className="gap-0.5" htmlFor="name">
                        Nombre<span className="text-red-500">*</span>
                      </FieldLabel>
                      <Input
                        {...field}
                        id="name"
                        placeholder="Nombre completo"
                      />
                      {fieldState.error && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />

                <Controller
                  name="email"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel className="gap-0.5" htmlFor="email">
                        Email<span className="text-red-500">*</span>
                      </FieldLabel>
                      <Input
                        {...field}
                        id="email"
                        type="email"
                        placeholder="Ingresa un email"
                      />
                      {fieldState.error && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <Controller
                    name="role"
                    control={form.control}
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel className="gap-0.5" htmlFor="role">
                          Rol<span className="text-red-500">*</span>
                        </FieldLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value as string}
                          disabled={isPending}
                        >
                          <SelectTrigger id="role">
                            <SelectValue placeholder="Selecciona un rol" />
                          </SelectTrigger>
                          <SelectContent>
                            {roles.map((r) => (
                              <SelectItem key={r} value={r}>
                                {r}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {fieldState.error && (
                          <FieldError errors={[fieldState.error]} />
                        )}
                      </Field>
                    )}
                  />

                  <Controller
                    name="position"
                    control={form.control}
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel className="gap-0.5" htmlFor="position">
                          Puesto<span className="text-red-500">*</span>
                        </FieldLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value as string}
                          disabled={isPending}
                        >
                          <SelectTrigger id="position">
                            <SelectValue placeholder="Puesto" />
                          </SelectTrigger>
                          <SelectContent>
                            {positions.map((p) => (
                              <SelectItem key={p} value={p}>
                                {p}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {fieldState.error && (
                          <FieldError errors={[fieldState.error]} />
                        )}
                      </Field>
                    )}
                  />
                </div>

                <Controller
                  name="password"
                  control={form.control}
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
                      {fieldState.error && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />

                <Controller
                  name="confirmPassword"
                  control={form.control}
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
                      {fieldState.error && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />
              </FieldGroup>
            </fieldset>
          </div>
          <DialogFooter className="p-6 pt-2">
            <Button
              variant="outline"
              type="button"
              onClick={() => setOpen(false)}
              disabled={isPending}
            >
              Cancelar
            </Button>
            <LoadingButton
              type="submit"
              loading={isPending}
              loadingText="Guardando..."
            >
              Guardar cambios
            </LoadingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
