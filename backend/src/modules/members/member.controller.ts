
import type { Request, Response } from "express";
import { UserStatus } from "../../generated/prisma/client.js";
import { getAllMembers } from "./member.service.js";

// GET /api/members
export async function getAllMembersController(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const { search, status, page, limit } = req.query;

    // Validate search.
    if (
      search !== undefined &&
      (typeof search !== "string" || search.length > 100)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid search parameter.",
      });
      return;
    }

    // Validate status.
    let memberStatus: UserStatus | "ALL" = "ALL";

    if (status !== undefined) {
      if (typeof status !== "string") {
        res.status(400).json({
          success: false,
          message: "Invalid member status.",
        });
        return;
      }

      switch (status) {
        case "ACTIVE":
          memberStatus = UserStatus.ACTIVE;
          break;

        case "SUSPENDED":
          memberStatus = UserStatus.SUSPENDED;
          break;

        case "ALL":
          memberStatus = "ALL";
          break;

        default:
          res.status(400).json({
            success: false,
            message: "Status must be ACTIVE, SUSPENDED, or ALL.",
          });
          return;
      }
    }

    // Validate pagination.
    const parsedPage = page === undefined ? 1 : Number(page);
    const parsedLimit = limit === undefined ? 20 : Number(limit);

    if (
      typeof page !== "undefined" &&
      (typeof page !== "string" ||
        !Number.isInteger(parsedPage) ||
        parsedPage < 1)
    ) {
      res.status(400).json({
        success: false,
        message: "Page must be a positive integer.",
      });
      return;
    }

    if (
      typeof limit !== "undefined" &&
      (typeof limit !== "string" ||
        !Number.isInteger(parsedLimit) ||
        parsedLimit < 1 ||
        parsedLimit > 100)
    ) {
      res.status(400).json({
        success: false,
        message: "Limit must be between 1 and 100.",
      });
      return;
    }

    const result = await getAllMembers({
      search,
      status: memberStatus,
      page: parsedPage,
      limit: parsedLimit,
    });

    res.status(200).json({
      success: true,
      message: "Members fetched successfully.",
      ...result,
    });
  } catch (error) {
    console.error("Failed to fetch members:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch members.",
    });
  }
}
