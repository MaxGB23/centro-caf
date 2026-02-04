import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import prisma from "@/core/db/prisma";

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),

  emailAndPassword: {
    enabled: true,
    autoSignIn: false,
  },
  // session: {
  //   expiresIn: 604800,  // 7 días
  //   updateAge: 259200,  // 3 días
  // },
  user: {
    additionalFields: {
      role: {
        type: "string",
        input: false,
      },
      position: {
        type: "string",
        input: false,
      },
    },
  },
  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
export type User = typeof auth.$Infer.Session.user;
export type { Role } from "@/modules/users/schemas";
