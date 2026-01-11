-- AlterTable
ALTER TABLE "client_packages" ALTER COLUMN "packageType" TYPE TEXT USING "packageType"::text;

-- DropEnum
-- Opcional: Eliminar el enum antiguo ya que no se usa
DROP TYPE IF EXISTS "PackageType";
