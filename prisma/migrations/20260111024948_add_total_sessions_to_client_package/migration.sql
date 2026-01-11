/*
  Warnings:

  - The values [Adeudo,Pagado] on the enum `PackageStatus` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "PackageStatus_new" AS ENUM ('Activo', 'Terminado');
ALTER TABLE "public"."client_packages" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "client_packages" ALTER COLUMN "status" TYPE "PackageStatus_new" USING ("status"::text::"PackageStatus_new");
ALTER TYPE "PackageStatus" RENAME TO "PackageStatus_old";
ALTER TYPE "PackageStatus_new" RENAME TO "PackageStatus";
DROP TYPE "public"."PackageStatus_old";
ALTER TABLE "client_packages" ALTER COLUMN "status" SET DEFAULT 'Activo';
COMMIT;

-- AlterTable
ALTER TABLE "client_packages" ADD COLUMN     "totalSessions" INTEGER NOT NULL DEFAULT 1;
