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
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
