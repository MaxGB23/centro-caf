import "dotenv/config"
import prisma from "@/core/db/prisma"
import { PACKAGE_CONFIG } from "@/shared/constants/packages"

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
