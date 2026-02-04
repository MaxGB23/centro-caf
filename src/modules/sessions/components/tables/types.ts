import { type PackageType } from "@/modules/packages/schemas";
import { type SessionStatus } from "@/modules/sessions/schemas";

export type SessionRow = {
  id: string;
  sessionNumber: number;
  date: Date | null;
  packageId: string;
  packageType: PackageType;
  status: SessionStatus;
};
