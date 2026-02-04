import { validateSession } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";
import { type PackageType } from "@/modules/packages/schemas";
import { type PaymentMethod } from "@/modules/payments/schemas";

export async function getClientPayments(
  clientId: string,
  options?: {
    limit?: number;
    offset?: number;
  },
) {
  await validateSession();
  const payments = await prisma.payment.findMany({
    where: {
      clientPackage: {
        clientId,
      },
    },
    include: {
      clientPackage: {
        select: {
          id: true,
          packageType: true,
        },
      },
    },
    orderBy: {
      paymentDate: "desc",
    },
    take: options?.limit,
    skip: options?.offset,
  });

  return payments.map((p) => ({
    id: p.id,
    date: p.paymentDate,
    amount: p.amount,
    method: p.type as PaymentMethod,
    packageId: p.clientPackage.id,
    packageType: p.clientPackage.packageType as PackageType,
    notes: p.notes,
  }));
}
