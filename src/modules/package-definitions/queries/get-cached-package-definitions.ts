import { unstable_cache } from "next/cache";
import prisma from "@/core/db/prisma";
const PACKAGE_CONFIG = {
  S1: { label: "1 sesión", sessions: 1, cost: 350 },
  S5: { label: "5 sesiones", sessions: 5, cost: 1400 },
  S10: { label: "10 sesiones", sessions: 10, cost: 2800 },
  S15: { label: "15 sesiones", sessions: 15, cost: 4200 },
  S20: { label: "20 sesiones", sessions: 20, cost: 5600 },
} as const;

export const getCachedPackageDefinitions = unstable_cache(
  async () => {
    try {
      const definitions = await prisma.packageDefinition.findMany({
        orderBy: [
          { price: "asc" },
          { sessions: "asc" }
        ],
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
