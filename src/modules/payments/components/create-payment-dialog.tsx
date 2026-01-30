"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/core/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, } from "@/core/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/core/ui/field";
import { Input } from "@/core/ui/input";
import { Label } from "@/core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, } from "@/core/ui/select";
import { Textarea } from "@/core/ui/textarea";
import { createPayment } from "@/modules/payments/actions/create-payment";
import { LoadingButton } from "@/shared/components/ui/loading-button";
import { getBrowserLocalInputValue } from "@/shared/utils/date-helpers";
import { type CreatePaymentFormValues, createPaymentFormSchema, } from "../schemas";

interface CreatePaymentDialogProps {
  packageId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreatePaymentDialog({
  packageId,
  open,
  onOpenChange,
}: CreatePaymentDialogProps) {
  const [isPending, startTransition] = useTransition();

  const defaultValues = getPaymentDefaults(packageId);

  const form = useForm<CreatePaymentFormValues>({
    resolver: zodResolver(createPaymentFormSchema),
    defaultValues,
  });

  useEffect(() => {
    if (packageId) {
      form.reset(getPaymentDefaults(packageId));
    }
  }, [packageId, form]);

  function onSubmit(data: CreatePaymentFormValues) {
    if (!packageId) {
      toast.error("Error interno: Paquete relacionado no encontrado. Vuelve a intentarlo");
      return;
    }

    startTransition(async () => {
      const { amount, paymentDate, method, notes } = data;

      const result = await createPayment({
        packageId,
        amount: Number(amount),
        paymentDate,
        method,
        notes,
      });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success("Pago registrado correctamente");
      // Reseteamos usando el helper, garantizando consistencia
      form.reset(getPaymentDefaults(packageId));
      onOpenChange(false);
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(newOpen) => {
        if (!newOpen && isPending) return;
        onOpenChange(newOpen);
      }}
    >
      <DialogContent scrollable>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col h-full overflow-hidden"
        >
          <DialogHeader className="p-6 pb-2">
            <DialogTitle>Agregar pago</DialogTitle>
            <DialogDescription>
              Registrar un nuevo pago para el cliente
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 p-6 py-2 flex-1 overflow-y-auto">
            <fieldset disabled={isPending}>
              <FieldGroup>
                <Controller
                  control={form.control}
                  name="amount"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="pay-amount">Monto</FieldLabel>
                      <Input
                        {...field}
                        id="pay-amount"
                        type="number"
                        value={(field.value as number | string) ?? ""}
                        onChange={(e) => field.onChange(e.target.value)}
                        placeholder="$0.00"
                      />
                      {fieldState.error && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />
                <Controller
                  control={form.control}
                  name="paymentDate"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="pay-date">Fecha</FieldLabel>
                      <Input {...field} id="pay-date" type="date" />
                      {fieldState.error && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />
                <Controller
                  control={form.control}
                  name="method"
                  render={({ field }) => (
                    <div className="grid gap-2">
                      <Label htmlFor="pay-method">Método</Label>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        disabled={isPending}
                      >
                        <SelectTrigger id="pay-method">
                          <SelectValue placeholder="Selecciona el método" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Efectivo">Efectivo</SelectItem>
                          <SelectItem value="Otro">Otro</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                />
                <Controller
                  control={form.control}
                  name="notes"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="pay-notes">
                        Notas (opcional)
                      </FieldLabel>
                      <Textarea {...field} id="pay-notes" rows={3} />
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
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Cancelar
            </Button>
            <LoadingButton
              type="submit"
              loading={isPending}
              loadingText="Guardando..."
            >
              Guardar pago
            </LoadingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function getPaymentDefaults(packageId: string | null): CreatePaymentFormValues {
  return {
    packageId: packageId ?? "",
    amount: "" as unknown as number,
    paymentDate: getBrowserLocalInputValue(),
    method: "Efectivo",
    notes: "",
  };
}
