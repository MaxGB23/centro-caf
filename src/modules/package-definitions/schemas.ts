import { z } from "zod";

export const packageDefSchema = z.object({
  id: z.string(),
  name: z.string(),
  sessions: z.number(),
  price: z.number(),
  status: z.enum(["Activo", "Inactivo"]),
});

export type PackageDef = z.infer<typeof packageDefSchema>;
