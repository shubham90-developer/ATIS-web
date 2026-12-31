import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { appError } from "../errors/appError";
import { Admin } from "../modules/admin/admin.model";

// must match the role values in the Admin model and database
const ALLOWED_ROLES: string[] = ["admin", "superadmin"];

export const adminAuth = async (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return next(new appError("Authorization token missing", 401));
  }

  const token = header.split(" ")[1];
  let decoded: { id: string; role: string };

  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET!) as {
      id: string;
      role: string;
    };
  } catch {
    return next(new appError("Invalid or expired token", 401));
  }

  try {
    const admin = await Admin.findById(decoded.id);
    // remove this log after debugging
    console.log("decoded:", decoded, "found:", !!admin);

    if (!admin) return next(new appError("Admin not found", 401));
    if (admin.status !== "active")
      return next(new appError("Account is not active", 403));
    if (!ALLOWED_ROLES.includes(admin.role))
      return next(new appError("Admin access required", 403));

    (req as any).admin = admin;
    next();
  } catch (error) {
    next(error);
  }
};

// use after adminAuth
export const superAdminOnly = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  if ((req as any).admin?.role !== "superadmin") {
    return next(new appError("Only superadmin can change credentials", 403));
  }
  next();
};
