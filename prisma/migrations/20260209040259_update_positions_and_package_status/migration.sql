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

-- AlterEnum
ALTER TYPE "PaymentType" ADD VALUE 'Transferencia';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "Position" ADD VALUE 'Propietario';
ALTER TYPE "Position" ADD VALUE 'Asistente';
ALTER TYPE "Position" ADD VALUE 'Doctor';
ALTER TYPE "Position" ADD VALUE 'Doctora';
ALTER TYPE "Position" ADD VALUE 'Desarrollador';
ALTER TYPE "Position" ADD VALUE 'Invitado';
