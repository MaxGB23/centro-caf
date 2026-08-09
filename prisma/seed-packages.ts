import "dotenv/config"
import prisma from "@/core/db/prisma"
const PACKAGE_CONFIG = {
  S1: { label: "1 sesión", sessions: 1, cost: 350 },
  S5: { label: "5 sesiones", sessions: 5, cost: 1400 },
  S10: { label: "10 sesiones", sessions: 10, cost: 2800 },
  S15: { label: "15 sesiones", sessions: 15, cost: 4200 },
  S20: { label: "20 sesiones", sessions: 20, cost: 5600 },
} as const;

async function main() {
  console.log("Seeding package definitions...")

  for (const [key, config] of Object.entries(PACKAGE_CONFIG)) {
    const id = key
    const { label, sessions, cost } = config

    await prisma.packageDefinition.upsert({
      where: { id },
      update: {
        name: label,
        sessions,
        price: cost,
      },
      create: {
        id,  
        name: label,
        sessions,
        price: cost,
        status: "Activo",
        description: null
      },
    })
    console.log(`Upserted package: ${id}`)
    console.log(`Upserted package: ${id}`)
  }
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
