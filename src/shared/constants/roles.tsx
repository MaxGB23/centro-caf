export const roleNames = {
  Admin: "Admin",
  Editor: "Editor",
  Viewer: "Invitado",
} as const;

export type RoleType = keyof typeof roleNames;

export const roleStyles = {
  Admin: "text-blue-500 dark:text-yellow-300",
  Editor: "text-green-500 dark:text-cyan-400",
  Viewer: "text-red-500 dark:text-pink-500",
} as const;

/* Fallback for undefined roles */
export const defaultRoleStyle = "text-gray-500";

import { IconCircleCheckFilled, IconCarambolaFilled, IconEyeFilled, IconUserFilled } from "@tabler/icons-react";

export const roleIcons = {
  Admin: IconCarambolaFilled,
  Editor: IconCircleCheckFilled,
  Viewer: IconUserFilled,
} as const;
