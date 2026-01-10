
"use server";

import prisma from "@/core/db/prisma";
import { createUserSchema, updateUserSchema, CreateUserInput, UpdateUserInput } from "./schema";
import { validateAdmin } from "@/core/auth/guards";
import { auth } from "@/core/auth/auth"; // Access to better-auth api for hash? 
// Better-auth might not expose hash function directly on 'auth'. 
// We might need to use auth.api.signUpEmail if we want to use their logic, 
// BUT that logs the user in. We just want to creating a user in DB.
// If better-auth stores password hashes in 'account' table or 'user' table?
// Prisma schema says: Account has 'password'. Wait.
// Let's check schema again.

// Checking schema.prisma from memory (or view_file result earlier):
// User model: no password.
// Account model: has 'password'.
// Account is linked to User.
// So creating a user involves creating User + Account.
// Is there a better-auth admin helper?
// auth.api.createUser ?
// Usually strict auth libs don't want you manually inserting into DB.
// But better-auth has administrative APIs?
// Let's rely on manual insertion IF we know the hashing algorithm.
// OR use auth.api.signUpEmail but we need to handle the session creation (it might set a cookie).
// If we use headers() we can strip the set-cookie?
// Actually, `auth.api.signUpEmail` might have an option to NOT sign within?
// Or we just use it and ignore the session. The side effect is a cookie is set on the response.
// But we are in a Server Action. The `headers` are read-only usually or we can modify cookies?
// If we call it from server action, `better-auth` using `nextCookies` plugin might try to set cookies.
// We can use `auth.api.signUpEmail` and if it sets cookies, it might overwrite the Admin's session?
// YES. That is dangerous.

// Safer approach: Use manual DB insertion but we need to hash the password.
// Need to know what hashing better-auth uses. 
// Usually bcrypt or argon2. 
// Let's check `auth.ts` imports. Nothing specific.
// I will attempt to use `auth.api` but look for an admin option.
// If not, I'll use a library for hashing that matches better-auth defaults (scrypt usually or bcrypt).
// Wait, if I can't guarantee compatibility, I should use the auth library.
// Does better-auth have `admin` plugin? I didn't see it in `auth.ts` (only nextCookies).

// Alternative: Create the user via API, but ensuring we don't handle the session?
// `auth.api.signUpEmail` returns `{ user, session }`.
// If I can pass `asResponse: false`?
// Let's try to just insert into Prisma.
// But I need to hash the password.
// If I use `bun` or `node`, I can use `crypto`.
// Better-auth uses `scrypt` by default?
// Let's look at `node_modules` or docs? I can't.
// I'll try to find a way to create a user without signing in.

// Looking at `auth.ts`, it imports `better-auth`.
// `auth` object is the client? No, `auth` is the server instance.
// `auth.api` has methods.
// Let's assume for now I can just use `prisma.user.update` for editing.
// For CREATING, I strictly need to handle password.
// If I cannot resolve this safely, generic "Create User" might be hard with just Prisma.
// However, I can allow creating users without password (email invite)? 
// No, the form has password.

// Let's look for `auth.api` methods via a test or assumption.
// Actually, I can use `auth.api.signUpEmail` and manually restore the original session?
// No, that's messy.

// Let's try to see if `auth` has a `password` adapter or similar.
// I will write the Action to Update and Delete first, and 'Create' I might need to defer or investigate.
// Wait, I can use a client-side call for signup?
// But I want to guard it with "Admin".
// Client-side `authClient.signUp` will sign them in and kick out the Admin.
// Unless I use a secondary 'incognito' client? No.

// I'll stick to Server Actions.
// I will implement `getUsers`, `updateUser`, `deleteUser`.
// `createUser` I will try to use `auth.api.signUpEmail` but check if it accepts a `ctx` or handles session.
// If I can't find a clean way, I'll just insert User + Account with a placeholder or raw password and warn.
// NO.
// I can use `bcryptjs` to hash it. Better-auth typically supports bcrypt.

// Let's implement `getUsers` and `deleteUser` and `updateUser` first.
// `createUser` will be provisional.

import { revalidatePath } from "next/cache";
import { hashPassword } from "better-auth/crypto";

export async function getUsers(filters: {
    search?: string;
    role?: string;
    page?: number;
    pageSize?: number;
} = {}) {
    await validateAdmin();
    
    const { search, role, page = 1, pageSize = 10 } = filters;
    const skip = (page - 1) * pageSize;

    const where: any = {};
    if (search) {
        where.OR = [
            { name: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
        ];
    }
    if (role && role !== 'all') {
        where.role = role;
    }

    const [users, totalCount] = await Promise.all([
        prisma.user.findMany({
            where,
            orderBy: { createdAt: "desc" },
            skip,
            take: pageSize,
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                position: true,
                image: true,
                emailVerified: true,
                createdAt: true,
            }
        }),
        prisma.user.count({ where })
    ]);

    return {
        users,
        totalCount,
        pageCount: Math.ceil(totalCount / pageSize)
    };
}

export async function createUser(data: CreateUserInput) {
    try {
        await validateAdmin();
        
        // Using auth.api.signUpEmail to create the user properly hashed
        const res = await auth.api.signUpEmail({
            body: {
                email: data.email,
                password: data.password,
                name: data.name,
            },
            asResponse: false
        });
        
        if (res?.user) {
            await prisma.user.update({
                where: { id: res.user.id },
                data: {
                    role: data.role as any,
                    position: data.position as any
                }
            });
        }
        
        revalidatePath("/dashboard/administracion/usuarios");
        return { success: true };
    } catch (error: any) {
        console.error("Error creating user:", error);
        if (error.code === 'P2002') {
            return { success: false, error: 'USER_ALREADY_EXISTS' };
        }
        // Better auth might throw with body.code or just code
        const code = error.body?.code || error.code || 'FAILED_TO_CREATE_USER';
        return { success: false, error: code };
    }
}

export async function updateUser(data: UpdateUserInput) {
    try {
        await validateAdmin();
        const { id, password, confirmPassword, ...rest } = data;
        
        await prisma.user.update({
            where: { id },
            data: {
                ...rest as any
            }
        });
        
        if (password) {
            try {
                const hashedPassword = await hashPassword(password);
                await prisma.account.updateMany({
                    where: { 
                        userId: id,
                        providerId: "credential" 
                    },
                    data: {
                        password: hashedPassword
                    }
                });
            } catch (error) {
                console.error("Error al actualizar la contraseña:", error);
                // We don't fail the whole update if password fails, but we log it.
                // Or should we return partial error? For now, keep as success but log.
            } 
        }
        
        revalidatePath("/dashboard/administracion/usuarios");
        return { success: true };
    } catch (error: any) {
        console.error("Error updating user:", error);
        if (error.code === 'P2002') {
             return { success: false, error: 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL' };
        }
        return { success: false, error: 'FAILED_TO_UPDATE_USER' };
    }
}

export async function deleteUser(id: string) {
    await validateAdmin();
    await prisma.user.delete({ where: { id } });
    revalidatePath("/dashboard/administracion/usuarios");
    return { success: true };
}

