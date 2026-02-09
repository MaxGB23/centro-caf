import { validateSession } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";
import { type PackageType } from "@/modules/packages/schemas";
import { type PaymentMethod } from "@/modules/payments/schemas";
import { getCachedPackageDefinitions } from "@/modules/package-definitions/queries/get-cached-package-definitions";

export async function getClientPayments(
  clientId: string,
  options?: {
    limit?: number;
    offset?: number;
  },
) {
  await validateSession();

  const [payments, packageDefinitions] = await Promise.all([
    prisma.payment.findMany({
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
    }),
    getCachedPackageDefinitions(),
  ]);

  // Create lookup map
  const packageMap = new Map(packageDefinitions.map((def) => [def.id, def]));

  return payments.map((p) => ({
    id: p.id,
    date: p.paymentDate,
    amount: p.amount,
    method: p.type as PaymentMethod,
    packageId: p.clientPackage.id,
    // Return package name instead of ID, with fallback to ID for legacy packages
    packageType: (packageMap.get(p.clientPackage.packageType)?.name ?? p.clientPackage.packageType) as PackageType,
    notes: p.notes,
  }));
}
