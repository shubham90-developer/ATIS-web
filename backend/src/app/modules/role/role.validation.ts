import { z } from "zod";

const password = z.string().min(8, "Password must be at least 8 characters");
const email = z.string().trim().toLowerCase().email("Enter a valid email");
const otp = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "Enter the 6-digit code");
const otpId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid request");

export const createRoleSchema = z.object({
  role: z.string().trim().min(1, "Role is required"),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Username must be at least 3 characters"),
  email,
  password,
  status: z.boolean().default(true),
  permissions: z.array(z.string()).min(1, "Select at least one permission"),
});

export const updateRoleSchema = z.object({
  role: z.string().trim().min(1).optional(),
  username: z.string().trim().toLowerCase().min(3).optional(),
  email: email.optional(),
  // blank password on edit = keep the old one
  password: z.union([password, z.literal("")]).optional(),
  status: z.boolean().optional(),
  permissions: z
    .array(z.string())
    .min(1, "Select at least one permission")
    .optional(),
});

export const loginSchema = z.object({
  username: z.string().trim().toLowerCase().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

export const verifyOtpSchema = z.object({ otpId, otp });

export const resendOtpSchema = z.object({ otpId });

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z.object({
  resetToken: z.string().min(1, "Invalid request"),
  newPassword: password,
});
