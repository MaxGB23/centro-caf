"use client";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { useState, useTransition } from "react";
import { Plus, Loader2, Edit } from "lucide-react";

import { Button } from "@/core/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/core/ui/dialog";
import {
  Field,
  FieldLabel,
  FieldError,
  FieldGroup,
} from "@/core/ui/field";
import { Input } from "@/core/ui/input";
import { Checkbox } from "@/core/ui/checkbox";
import { Label } from "@/core/ui/label";

import { createPackageDefinition, updatePackageDefinition } from "../actions";
import {
  createPackageDefinitionSchema,
  updatePackageDefinitionSchema,
  CreatePackageDefinitionInput,
  UpdatePackageDefinitionInput,
} from "../schema";

interface PackageDefinitionDialogProps {
  packageDef?: {
    id: string;
    name: string;
    price: number;
    sessions: number;
    isActive: boolean;
  };
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function PackageDefinitionDialog({
  packageDef,
  open: controlledOpen,
  onOpenChange: setControlledOpen,
}: PackageDefinitionDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = isControlled ? setControlledOpen! : setInternalOpen;

  const [isPending, startTransition] = useTransition();

  const isEdit = !!packageDef;

  const form = useForm<CreatePackageDefinitionInput | UpdatePackageDefinitionInput>({
    resolver: zodResolver(isEdit ? updatePackageDefinitionSchema : createPackageDefinitionSchema) as any,
    defaultValues: isEdit
      ? {
        id: packageDef.id,
        name: packageDef.name,
        price: packageDef.price,
        sessions: packageDef.sessions,
        isActive: packageDef.isActive,
      }
      : {
        id: "",
        name: "",
        price: 0,
        sessions: 1,
        isActive: true,
      },
  });

  function onSubmit(values: any) {
    startTransition(async () => {
      try {
        let result;
        if (isEdit && packageDef) {
          result = await updatePackageDefinition(values as UpdatePackageDefinitionInput);
        } else {
          result = await createPackageDefinition(values as CreatePackageDefinitionInput);
        }

        if (result.success) {
          toast.success(isEdit ? "Paquete actualizado" : "Paquete creado");
          setOpen(false);
          if (!isEdit) form.reset();
        } else {
          const message =
            result.error === "PACKAGE_ID_ALREADY_EXISTS"
              ? "El ID del paquete ya existe"
              : "Error al guardar el paquete";
          toast.error(message);
        }
      } catch (error) {
        toast.error("Error al guardar el paquete");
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
              <Plus className="mr-2 h-4 w-4" /> Nuevo Paquete
            </Button>
          )}
        </DialogTrigger>
      )}
      <DialogContent scrollable>
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col h-full overflow-hidden">
          <DialogHeader className="p-6 pb-2">
            <DialogTitle>{isEdit ? "Editar Paquete" : "Crear Paquete"}</DialogTitle>
            <DialogDescription>
              {isEdit ? "Modifica los detalles del paquete." : "Agrega un nuevo tipo de paquete al sistema"}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 p-6 py-2 flex-1 overflow-y-auto">
            <FieldGroup>
              <Controller
                name="id"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel className="gap-0.5" htmlFor="id">
                      ID (Código)<span className="text-red-500">*</span>
                    </FieldLabel>
                    <Input
                      {...field}
                      id="id"
                      placeholder="Ej. S30"
                      disabled={isEdit}
                    />
                    {fieldState.error && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />

              <Controller
                name="name"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel className="gap-0.5" htmlFor="name">
                      Nombre<span className="text-red-500">*</span>
                    </FieldLabel>
                    <Input {...field} id="name" placeholder="Ej. 30 sesiones" />
                    {fieldState.error && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />

              <Controller
                name="price"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel className="gap-0.5" htmlFor="price">
                      Precio<span className="text-red-500">*</span>
                    </FieldLabel>
                    <Input
                      {...field}
                      id="price"
                      type="number"
                      placeholder="0"
                      // onChange={(e) => field.onChange(Number(e.target.value))}
                      value={(field.value as number | string) ?? ""}
                      onChange={e => field.onChange(e.target.value)}
                    />
                    {fieldState.error && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />

              <Controller
                name="sessions"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel className="gap-0.5" htmlFor="sessions">
                      Número de sesiones<span className="text-red-500">*</span>
                    </FieldLabel>
                    <Input
                      {...field}
                      id="sessions"
                      type="number"
                      placeholder="1"
                      value={(field.value as number | string) ?? ""}
                      onChange={e => field.onChange(e.target.value)}
                    />
                    {fieldState.error && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />

              <Controller
                name="isActive"
                control={form.control}
                render={({ field }) => (
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="isActive"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                    <Label htmlFor="isActive" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                      Paquete activo
                    </Label>
                  </div>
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
    </Dialog>
  );
}
