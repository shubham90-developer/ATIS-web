import crypto from "crypto";
import { Otp, OtpPurpose } from "./otp.model";
import { sendOtpMail } from "../../utils/sendOtpMail";

const OTP_TTL = 5 * 60 * 1000; // code is valid for 5 minutes
const COOLDOWN = 60 * 1000; // gap between two mails
const WINDOW = 15 * 60 * 1000;
const MAX_SENDS = 5; // mails per account per window
const MAX_ATTEMPTS = 5; // wrong tries per code
const RESET_TTL = 10 * 60 * 1000;

const hash = (value: string) =>
  crypto
    .createHmac("sha256", process.env.JWT_SECRET!)
    .update(value)
    .digest("hex");

const safeEqual = (a: string, b: string) =>
  a.length === b.length &&
  crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

// same email always gives the same fake id, so unknown emails look like real ones
export const fakeOtpId = (email: string) => hash(`fake:${email}`).slice(0, 24);

export type IssueResult =
  | { status: "sent" | "already-sent"; otpId: string }
  | { status: "wait"; wait: number }
  | { status: "mail-failed" };

export const issueOtp = async (
  user: { _id: any; email: string },
  purpose: OtpPurpose,
  { waitForMail = true } = {},
): Promise<IssueResult> => {
  const now = Date.now();
  const doc = await Otp.findOne({ userId: user._id, purpose });

  if (doc && now - doc.lastSentAt.getTime() < COOLDOWN) {
    const usable =
      doc.otpHash &&
      doc.expiresAt.getTime() > now &&
      doc.attempts < MAX_ATTEMPTS;
    if (usable) return { status: "already-sent", otpId: doc.id };

    const left = COOLDOWN - (now - doc.lastSentAt.getTime());
    return { status: "wait", wait: Math.ceil(left / 1000) };
  }

  const sameWindow = doc && now - doc.windowStart.getTime() < WINDOW;
  const windowStart = sameWindow ? doc.windowStart : new Date(now);
  const sends = sameWindow ? doc.sends : 0;

  if (sends >= MAX_SENDS) {
    const left = windowStart.getTime() + WINDOW - now;
    return { status: "wait", wait: Math.ceil(left / 1000) };
  }

  const code = crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");

  const saved = await Otp.findOneAndUpdate(
    { userId: user._id, purpose },
    {
      $set: {
        otpHash: hash(code),
        expiresAt: new Date(now + OTP_TTL),
        attempts: 0,
        sends: sends + 1,
        windowStart,
        lastSentAt: new Date(now),
        purgeAt: new Date(now + WINDOW),
      },
      $unset: { resetTokenHash: 1, resetExpiresAt: 1 },
    },
    { upsert: true, new: true },
  );

  const mail = sendOtpMail(user.email, code, purpose);

  if (waitForMail && !(await mail)) {
    // let the user retry immediately
    await Otp.updateOne(
      { _id: saved!._id },
      { $unset: { otpHash: 1 }, $set: { lastSentAt: new Date(0) } },
    );
    return { status: "mail-failed" };
  }

  return { status: "sent", otpId: saved!.id };
};

// counts the attempt first, so parallel requests cannot get extra guesses
const checkCode = async (otpId: string, purpose: OtpPurpose, code: string) => {
  const doc = await Otp.findOneAndUpdate(
    {
      _id: otpId,
      purpose,
      otpHash: { $exists: true },
      expiresAt: { $gt: new Date() },
      attempts: { $lt: MAX_ATTEMPTS },
    },
    { $inc: { attempts: 1 } },
    { new: true },
  );

  return doc?.otpHash && safeEqual(doc.otpHash, hash(code)) ? doc : null;
};

// returns the user id when the login code is correct (works only once)
export const consumeLoginOtp = async (otpId: string, code: string) => {
  const doc = await checkCode(otpId, "login", code);
  if (!doc) return null;

  const { deletedCount } = await Otp.deleteOne({
    _id: doc._id,
    otpHash: doc.otpHash,
  });
  return deletedCount ? doc.userId : null;
};

// swaps a correct reset code for a one-time reset token
export const exchangeResetOtp = async (otpId: string, code: string) => {
  const doc = await checkCode(otpId, "reset", code);
  if (!doc) return null;

  const resetToken = crypto.randomBytes(32).toString("hex");
  const resetExpiresAt = new Date(Date.now() + RESET_TTL);

  const { modifiedCount } = await Otp.updateOne(
    { _id: doc._id, otpHash: doc.otpHash },
    {
      $set: {
        resetTokenHash: hash(resetToken),
        resetExpiresAt,
        purgeAt: new Date(Date.now() + WINDOW),
      },
      $unset: { otpHash: 1 },
    },
  );
  return modifiedCount ? resetToken : null;
};

export const consumeResetToken = async (resetToken: string) => {
  const doc = await Otp.findOneAndDelete({
    purpose: "reset",
    resetTokenHash: hash(resetToken),
    resetExpiresAt: { $gt: new Date() },
  });
  return doc?.userId ?? null;
};

export const findLoginOtpUser = async (otpId: string) =>
  (await Otp.findOne({ _id: otpId, purpose: "login" }))?.userId ?? null;

export const clearOtps = (userId: unknown) => Otp.deleteMany({ userId });
