"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/core/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/core/ui/field";
import { Input } from "@/core/ui/input";
import { Label } from "@/core/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/ui/select";
import { Textarea } from "@/core/ui/textarea";
import { updatePayment } from "@/modules/payments/actions/update-payment";
import { LoadingButton } from "@/shared/components/ui/loading-button";
import {
  formatToUTCInputDate,
  getBrowserLocalInputValue,
} from "@/shared/utils/date-helpers";
import {
  type UpdatePaymentFormValues,
  updatePaymentFormSchema,
} from "../schemas";

interface EditPaymentDialogProps {
  payment: {
    id: string;
    date: Date;
    amount: number;
    method: string;
    notes: string | null;
  } | null;
  clientId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditPaymentDialog({
  payment,
  clientId,
  open,
  onOpenChange,
}: EditPaymentDialogProps) {
  const [isPending, startTransition] = useTransition();

  const form = useForm<UpdatePaymentFormValues>({
    resolver: zodResolver(updatePaymentFormSchema),
    defaultValues: {
      amount: 0,
      paymentDate: getBrowserLocalInputValue(),
      method: "Efectivo",
      notes: "",
    },
  });

  useEffect(() => {
    if (payment && open) {
      form.reset({
        amount: payment.amount,
        paymentDate: formatToUTCInputDate(payment.date),
        method: payment.method as "Efectivo" | "Otro",
        notes: payment.notes || "",
      });
    }
  }, [payment, open, form]);

  function onSubmit(data: UpdatePaymentFormValues) {
    if (!payment) {
      toast.error("Error interno: Pago no encontrado. Vuelve a intentarlo");
      return;
    }

    startTransition(async () => {
      const { amount, paymentDate, method, notes } = data;

      const result = await updatePayment({
        paymentId: payment.id,
        amount: Number(amount),
        paymentDate, // Send as string
        method: method,
        notes,
        clientId: clientId,
      });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success("Pago actualizado correctamente");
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
            <DialogTitle>Editar pago</DialogTitle>
            <DialogDescription>
              Modificar los detalles del pago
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
                      <FieldLabel htmlFor="edit-pay-amount">Monto</FieldLabel>
                      <Input
                        {...field}
                        id="edit-pay-amount"
                        type="number"
                        value={(field.value as number | string) ?? ""}
                        onChange={(e) => field.onChange(e.target.value)}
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
                      <FieldLabel htmlFor="edit-pay-date">Fecha</FieldLabel>
                      <Input {...field} id="edit-pay-date" type="date" />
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
                      <Label htmlFor="edit-pay-method">Método</Label>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                        disabled={isPending}
                      >
                        <SelectTrigger id="edit-pay-method">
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
                      <FieldLabel htmlFor="edit-pay-notes">
                        Notas (opcional)
                      </FieldLabel>
                      <Textarea {...field} id="edit-pay-notes" rows={3} />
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
              Guardar cambios
            </LoadingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
