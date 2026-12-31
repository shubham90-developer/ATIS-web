import { Schema, model, Types } from "mongoose";

export type OtpPurpose = "login" | "reset";

export interface IOtp {
  userId: Types.ObjectId;
  purpose: OtpPurpose;
  otpHash?: string;
  expiresAt: Date;
  attempts: number;
  sends: number;
  windowStart: Date;
  lastSentAt: Date;
  resetTokenHash?: string;
  resetExpiresAt?: Date;
  purgeAt: Date;
}

const otpSchema = new Schema<IOtp>({
  userId: { type: Schema.Types.ObjectId, ref: "Role", required: true },
  purpose: { type: String, enum: ["login", "reset"], required: true },
  otpHash: String,
  expiresAt: { type: Date, required: true },
  attempts: { type: Number, default: 0 },
  sends: { type: Number, default: 0 },
  windowStart: { type: Date, required: true },
  lastSentAt: { type: Date, required: true },
  resetTokenHash: String,
  resetExpiresAt: Date,
  // MongoDB deletes the document automatically after this time
  purgeAt: { type: Date, required: true, expires: 0 },
});

otpSchema.index({ userId: 1, purpose: 1 }, { unique: true });

export const Otp = model<IOtp>("Otp", otpSchema);
