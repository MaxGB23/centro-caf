import { validateSession } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";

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
    method: p.type,
    packageId: p.clientPackage.id,
    packageType: p.clientPackage.packageType,
    notes: p.notes,
  }));
}
