import { type PackageType } from "@/modules/packages/schemas";
import { type PaymentMethod } from "@/modules/payments/schemas";

export type PaymentRow = {
  id: string;
  date: Date;
  amount: number;
  method: PaymentMethod;
  packageId: string;
  packageType: PackageType;
  notes: string | null;
};
