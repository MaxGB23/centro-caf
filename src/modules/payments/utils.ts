import { getBrowserLocalInputValue, formatToUTCInputDate } from "@/shared/utils/date-helpers";
import type { CreatePaymentFormValues, UpdatePaymentFormValues, PaymentMethod } from "./schemas";

export function getCreatePaymentDefaults(packageId: string): CreatePaymentFormValues {
  return {
    packageId,
    amount: "" as unknown as number, // Initial empty state for number input
    paymentDate: getBrowserLocalInputValue(),
    method: "Efectivo",
    notes: "",
  };
}

export function getUpdatePaymentDefaults(payment: {
  amount: number;
  date: Date;
  method: string;
  notes: string | null;
}): UpdatePaymentFormValues {
  return {
    amount: payment.amount,
    paymentDate: formatToUTCInputDate(payment.date),
    method: payment.method as PaymentMethod,
    notes: payment.notes || "",
  };
}
