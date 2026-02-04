import { type PackageStatus, type PackageType } from "@/modules/packages/schemas";

export type PackageRow = {
  id: string;
  type: PackageType;
  cost: number;
  paid: number;
  debt: number;
  sessionsCompleted: number;
  sessionsTotal: number;
  startDate: Date;
  status: PackageStatus;
};
