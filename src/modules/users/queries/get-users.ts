"use server";

import prisma from "@/core/db/prisma";
import { validateAdmin } from "@/core/auth/guards";

export async function getUsers(filters: {
    search?: string;
    role?: string;
    page?: number;
    pageSize?: number;
} = {}) {
    await validateAdmin();
    
    const { search, role, page = 1, pageSize = 6 } = filters;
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
