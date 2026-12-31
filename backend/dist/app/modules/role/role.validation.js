"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resetPasswordSchema = exports.forgotPasswordSchema = exports.resendOtpSchema = exports.verifyOtpSchema = exports.loginSchema = exports.updateRoleSchema = exports.createRoleSchema = void 0;
const zod_1 = require("zod");
const password = zod_1.z.string().min(8, "Password must be at least 8 characters");
const email = zod_1.z.string().trim().toLowerCase().email("Enter a valid email");
const otp = zod_1.z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit code");
const otpId = zod_1.z.string().regex(/^[a-f\d]{24}$/i, "Invalid request");
exports.createRoleSchema = zod_1.z.object({
    role: zod_1.z.string().trim().min(1, "Role is required"),
    username: zod_1.z
        .string()
        .trim()
        .toLowerCase()
        .min(3, "Username must be at least 3 characters"),
    email,
    password,
    status: zod_1.z.boolean().default(true),
    permissions: zod_1.z.array(zod_1.z.string()).min(1, "Select at least one permission"),
});
exports.updateRoleSchema = zod_1.z.object({
    role: zod_1.z.string().trim().min(1).optional(),
    username: zod_1.z.string().trim().toLowerCase().min(3).optional(),
    email: email.optional(),
    // blank password on edit = keep the old one
    password: zod_1.z.union([password, zod_1.z.literal("")]).optional(),
    status: zod_1.z.boolean().optional(),
    permissions: zod_1.z
        .array(zod_1.z.string())
        .min(1, "Select at least one permission")
        .optional(),
});
exports.loginSchema = zod_1.z.object({
    username: zod_1.z.string().trim().toLowerCase().min(1, "Username is required"),
    password: zod_1.z.string().min(1, "Password is required"),
});
exports.verifyOtpSchema = zod_1.z.object({ otpId, otp });
exports.resendOtpSchema = zod_1.z.object({ otpId });
exports.forgotPasswordSchema = zod_1.z.object({ email });
exports.resetPasswordSchema = zod_1.z.object({
    resetToken: zod_1.z.string().min(1, "Invalid request"),
    newPassword: password,
});
