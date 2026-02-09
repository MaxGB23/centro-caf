/*
  Warnings:

  - Changed the type of `packageType` on the `client_packages` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- AlterTable
ALTER TABLE "client_packages" ALTER COLUMN "packageType" TYPE TEXT USING "packageType"::text;

-- DropEnum
DROP TYPE "PackageType";

-- CreateTable
CREATE TABLE "package_definitions" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sessions" INTEGER NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Activo',
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "package_definitions_pkey" PRIMARY KEY ("id")
);
