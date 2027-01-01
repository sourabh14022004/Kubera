
import { UserStatus } from "../../generated/prisma/client.js";
import { prisma } from "../../config/database.js";

export interface GetAllMembersInput {
  search?: string;
  status?: UserStatus | "ALL";
  page: number;
  limit: number;
}

// GET /api/members
export async function getAllMembers(input: GetAllMembersInput) {
  const now = new Date();
  const search = input.search?.trim();

  const where = {
    ...(input.status && input.status !== "ALL"
      ? { status: input.status }
      : {}),

    ...(search
      ? {
          OR: [
            {
              name: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
            {
              email: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
          ],
        }
      : {}),
  };

  const skip = (input.page - 1) * input.limit;

  const [members, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      skip,
      take: input.limit,
      orderBy: {
        name: "asc",
      },
      select: {
        id: true,
        name: true,
        email: true,
        profileImage: true,
        status: true,
        authType: true,
        createdAt: true,

        roleAssignments: {
          where: {
            revokedAt: null,
            OR: [
              { expiresAt: null },
              { expiresAt: { gt: now } },
            ],
          },
          select: {
            role: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    }),

    prisma.user.count({ where }),
  ]);

  const data = members.map(({ roleAssignments, ...member }) => ({
    ...member,
    roles: roleAssignments.map(({ role }) => role.name),
  }));

  return {
    data,
    pagination: {
      page: input.page,
      limit: input.limit,
      total,
      totalPages: Math.ceil(total / input.limit),
    },
  };
}
