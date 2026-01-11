"use client";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { useState, useTransition } from "react"
import { Plus, Loader2, Edit } from "lucide-react"

import { Button } from "@/core/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/core/ui/dialog"
import {
  Field,
  FieldLabel,
  FieldDescription,
  FieldError,
  FieldGroup,
} from "@/core/ui/field"
import { Input } from "@/core/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/ui/select"

import { createUser, updateUser } from "../actions";
import { createUserSchema, updateUserSchema, CreateUserInput, UpdateUserInput } from "../schema";
import { mapAuthError } from "@/core/auth/auth-errors";

const roles = ["Admin", "Editor", "Viewer"];
const positions = ["Fisioterapeuta", "Asistente", "Secretaria", "Secretario", "Otro"];

interface UserDialogProps {
  user?: {
    id: string;
    name: string;
    email: string;
    role: string;
    position: string;
  };
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function UserDialog({ user, open: controlledOpen, onOpenChange: setControlledOpen }: UserDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = isControlled ? setControlledOpen! : setInternalOpen;

  const [isPending, startTransition] = useTransition();

  const isEdit = !!user;

  const form = useForm<CreateUserInput | UpdateUserInput>({
    resolver: zodResolver(isEdit ? updateUserSchema : createUserSchema) as any,
    defaultValues: isEdit ? {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role as any,
      position: user.position as any,
      password: "",
      confirmPassword: "",
    } : {
      name: "",
      email: "",
      role: "Viewer" as any,
      position: "Otro" as any,
      password: "",
      confirmPassword: "",
    },
  });

  function onSubmit(values: any) {
    startTransition(async () => {

      try {
        let result;
        if (isEdit && user) {
          result = await updateUser(values as UpdateUserInput);
        } else {
          result = await createUser(values as CreateUserInput);
        }

        if (result.success) {
          toast.success(isEdit ? "Usuario actualizado" : "Usuario creado");
          setOpen(false);
          if (!isEdit) form.reset();
        } else {
          const message = mapAuthError(result.error);
          toast.error(message);
        }
      } catch (error) {
        toast.error("Error al guardar usuario");
        console.error(error);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!isControlled && (
        <DialogTrigger asChild>
          {isEdit ? (
            <Button variant="ghost" size="icon">
              <Edit className="h-4 w-4" />
            </Button>
          ) : (
            <Button className="w-full md:w-auto">
              <Plus className="mr-2 h-4 w-4 " /> Nuevo Usuario
            </Button>
          )}
        </DialogTrigger>
      )}
      <DialogContent scrollable >
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col h-full overflow-hidden">
          <DialogHeader className="p-6 pb-2">
            <DialogTitle>{isEdit ? "Editar Usuario" : "Crear Usuario"}</DialogTitle>
            <DialogDescription>
              {isEdit ? "Modifica los detalles del usuario." : "Agrega un nuevo usuario al sistema"}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 p-6 py-2 flex-1 overflow-y-auto">

            <FieldGroup>
              <Controller
                name="name"
                control={form.control}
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
                control={form.control}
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
                  control={form.control}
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
                  control={form.control}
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
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel className="gap-0.5" htmlFor="password">
                      {isEdit ? "Nueva contraseña (Opcional)" : "Contraseña"}
                      {isEdit ? "" : <span className="text-red-500">*</span>}
                    </FieldLabel>
                    <Input
                      {...field}
                      id="password"
                      type="password"
                      placeholder={isEdit ? "Dejar en blanco para mantener" : "Ingresa una contraseña"}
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
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel className="gap-0.5" htmlFor="confirmPassword">
                      Confirmar contraseña
                      {!isEdit && <span className="text-red-500">*</span>}
                    </FieldLabel>
                    <Input
                      {...field}
                      id="confirmPassword"
                      type="password"
                      placeholder={isEdit ? "Dejar en blanco para mantener" : "Confirma la contraseña"}
                    />
                    {fieldState.error && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
            </FieldGroup>
          </div>
          <DialogFooter className="p-6 pt-2">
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
