"use server";

import prisma from "@/core/db/prisma";
import { getCachedPackageDefinitions } from "@/modules/package-definitions/queries/get-cached-package-definitions";
import { calculateUsedSlots } from "@/shared/utils/package-utils";

export type CheckPackageResult =
  | { hasPackage: true; packageId: string; packageName: string }
  | { hasPackage: false; reason: "NO_PACKAGE" | "PACKAGE_FULL" };

/**
 * Checks if a client has at least one active package with available sessions.
 * Returns detailed reason when no package is available, for contextual UI routing.
 */
export async function checkClientHasActivePackage(clientId: string): Promise<CheckPackageResult> {
  try {
    const activePackages = await prisma.clientPackage.findMany({
      where: {
        clientId,
        status: "Activo",
      },
      include: {
        sessions: {
          select: { status: true },
        },
      },
    });

    if (activePackages.length === 0) return { hasPackage: false, reason: "NO_PACKAGE" };

    const definitions = await getCachedPackageDefinitions();

    // Check if any of the active packages has remaining sessions
    for (const pkg of activePackages) {
      const pkgDef = definitions.find((d) => d.id === pkg.packageType);
      const maxSessions = pkgDef ? pkgDef.sessions : 0;
      const currentUsedSlots = calculateUsedSlots(pkg.sessions as any);

      if (currentUsedSlots < maxSessions) {
        return {
          hasPackage: true,
          packageId: pkg.id,
          packageName: pkgDef?.name || pkg.packageType,
        };
      }
    }

    // Has active packages but all are full
    return { hasPackage: false, reason: "PACKAGE_FULL" };
  } catch (error) {
    console.error("[checkClientHasActivePackage] Error:", error);
    // Conservative fallback — treat as no package so we don't expose bad state
    return { hasPackage: false, reason: "NO_PACKAGE" };
  }
}
