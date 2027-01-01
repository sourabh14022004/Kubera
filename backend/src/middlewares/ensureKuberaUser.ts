
import type { Request, Response, NextFunction } from "express";
import { prisma } from "../config/database.js";

interface NeonAuthIdentity {
  id: string;
  name: string | null;
  email: string;
  emailVerified: boolean;
  image: string | null;
}

class OnboardingError extends Error {
  constructor(
    message: string,
    public statusCode: number,
  ) {
    super(message);
    this.name = "OnboardingError";
  }
}

export async function ensureKuberaUser(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const authUser = res.locals.authUser;

    if (!authUser?.id) {
      return res.status(401).json({
        success: false,
        message: "Authentication identity is missing.",
      });
    }

    // 1. Retrieve the trusted identity from Neon Auth.
    const identities = await prisma.$queryRaw<NeonAuthIdentity[]>`
      SELECT
        id,
        name,
        email,
        "emailVerified",
        image
      FROM neon_auth."user"
      WHERE id = ${authUser.id}
      LIMIT 1
    `;

    const identity = identities[0];

    if (!identity || !identity.email || !identity.emailVerified) {
      return res.status(403).json({
        success: false,
        message: "A verified Neon Auth identity is required.",
      });
    }

    const email = identity.email.trim().toLowerCase();
    const neonAuthUserId = identity.id;

    // 2. Register or link the Kubera account transactionally.
    await prisma.$transaction(async (tx) => {
      const defaultRole = await tx.role.findUnique({
        where: { name: "USER" },
      });

      if (!defaultRole) {
        throw new OnboardingError(
          "Default USER role is missing. Please seed roles first.",
          500,
        );
      }

      // Check using the trusted Neon Auth ID first.
      let user = await tx.user.findUnique({
        where: { neonAuthUserId },
      });

      if (user) {
        // Never silently link an identity to a different email.
        if (user.email.toLowerCase() !== email) {
          throw new OnboardingError(
            "Neon Auth identity does not match the registered Kubera email.",
            409,
          );
        }
      } else {
        // Check whether an existing Kubera account needs linking.
        const existingUser = await tx.user.findUnique({
          where: { email },
        });

        if (existingUser) {
          if (
            existingUser.neonAuthUserId &&
            existingUser.neonAuthUserId !== neonAuthUserId
          ) {
            throw new OnboardingError(
              "This email is already linked to another authentication identity.",
              409,
            );
          }

          if (existingUser.status === "SUSPENDED") {
            throw new OnboardingError(
              "Your Kubera account is suspended.",
              403,
            );
          }

          // Link an existing unlinked Kubera account.
          user = await tx.user.update({
            where: { id: existingUser.id },
            data: {
              neonAuthUserId,
              name: identity.name?.trim() || existingUser.name,
              profileImage: identity.image ?? existingUser.profileImage,
            },
          });
        } else {
          // Create a new active Kubera account.
          user = await tx.user.create({
            data: {
              name:
                identity.name?.trim() ||
                email.split("@")[0],
              email,
              neonAuthUserId,
              profileImage: identity.image,
              status: "ACTIVE",
            },
          });
        }
      }

      if (user.status !== "ACTIVE") {
        throw new OnboardingError(
          "Your Kubera account is suspended.",
          403,
        );
      }

      // 3. Give the default USER role only to accounts
      // that have never received a role assignment.
      const assignmentHistoryCount =
        await tx.userRoleAssignment.count({
          where: { userId: user.id },
        });

      if (assignmentHistoryCount === 0) {
        await tx.userRoleAssignment.create({
          data: {
            userId: user.id,
            roleId: defaultRole.id,
            assignedById: null, // System-assigned during onboarding.
          },
        });
      }
    });

    return next();
  } catch (error) {
    if (error instanceof OnboardingError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Kubera user onboarding failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to register or resolve your Kubera account.",
    });
  }
}
