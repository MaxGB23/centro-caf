import { unstable_cache } from "next/cache";
import prisma from "@/core/db/prisma";
import { PACKAGE_CONFIG } from "@/shared/constants/packages";

export const getCachedPackageDefinitions = unstable_cache(
  async () => {
    try {
      const definitions = await prisma.packageDefinition.findMany({
        orderBy: { sessions: "asc" },
      });

      if (definitions.length > 0) {
        return definitions;
      }

      console.warn("Package definitions DB is empty, falling back to constants");
      return Object.entries(PACKAGE_CONFIG).map(([key, value]) => ({
        id: key,
        name: value.label,
        sessions: value.sessions,
        price: value.cost,
        status: "Activo",
        description: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      }));
    } catch (error) {
      console.error("Failed to fetch package definitions from DB:", error);
      return Object.entries(PACKAGE_CONFIG).map(([key, value]) => ({
        id: key,
        name: value.label,
        sessions: value.sessions,
        price: value.cost,
        status: "Activo",
        description: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      }));
    }
  },
  ["package-definitions-list"],
  { tags: ["package-definitions"] }
);
