import prisma from "@/core/db/prisma";
import { hashPassword } from "better-auth/crypto";


async function main() {
  const adminEmail = "admin@centrocaf.com";
  const adminPassword = "adminpassword123";

  // Check if admin exists
  const existingUser = await prisma.user.findUnique({
    where: { email: adminEmail },
  });

  if (existingUser) {
    console.log("Admin user already exists.");
    return;
  }

  console.log("Creating admin user...");

  // Generate a random ID for the user (Better Auth style)
  const userId = Math.random().toString(36).substring(2, 15);

  const user = await prisma.user.create({
    data: {
      id: userId,
      name: "Administrador",
      email: adminEmail,
      emailVerified: true,
      role: "Admin",
      position: "Otro",
    },
  });

  const hashedPassword = await hashPassword(adminPassword);

  await prisma.account.create({
    data: {
      id: Math.random().toString(36).substring(2, 15),
      userId: user.id,
      accountId: user.id,
      providerId: "email",
      password: hashedPassword,
    },
  });

  console.log("Admin user created successfully!");
  console.log("Email: " + adminEmail);
  console.log("Password: " + adminPassword);

  // Seed package definitions
  console.log("Seeding package definitions...");
  
  const packageDefinitions = [
    { id: "S1", name: "1 sesión", price: 350 },
    { id: "S5", name: "5 sesiones", price: 1250 },
    { id: "S10", name: "10 sesiones", price: 2500 },
    { id: "S15", name: "15 sesiones", price: 3900 },
    { id: "S20", name: "20 sesiones", price: 5200 },
  ];

  for (const pkg of packageDefinitions) {
    const existing = await prisma.packageDefinition.findUnique({
      where: { id: pkg.id },
    });

    if (!existing) {
      await prisma.packageDefinition.create({
        data: {
          ...pkg,
          isActive: true,
        },
      });
      console.log(`Created package definition: ${pkg.id}`);
    } else {
      console.log(`Package definition ${pkg.id} already exists.`);
    }
  }

  console.log("Package definitions seeded successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
