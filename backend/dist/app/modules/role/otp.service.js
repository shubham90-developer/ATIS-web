"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.clearOtps = exports.findLoginOtpUser = exports.consumeResetToken = exports.exchangeResetOtp = exports.consumeLoginOtp = exports.issueOtp = exports.fakeOtpId = void 0;
const crypto_1 = __importDefault(require("crypto"));
const otp_model_1 = require("./otp.model");
const sendOtpMail_1 = require("../../utils/sendOtpMail");
const OTP_TTL = 5 * 60 * 1000; // code is valid for 5 minutes
const COOLDOWN = 60 * 1000; // gap between two mails
const WINDOW = 15 * 60 * 1000;
const MAX_SENDS = 5; // mails per account per window
const MAX_ATTEMPTS = 5; // wrong tries per code
const RESET_TTL = 10 * 60 * 1000;
const hash = (value) => crypto_1.default
    .createHmac("sha256", process.env.JWT_SECRET)
    .update(value)
    .digest("hex");
const safeEqual = (a, b) => a.length === b.length &&
    crypto_1.default.timingSafeEqual(Buffer.from(a), Buffer.from(b));
// same email always gives the same fake id, so unknown emails look like real ones
const fakeOtpId = (email) => hash(`fake:${email}`).slice(0, 24);
exports.fakeOtpId = fakeOtpId;
const issueOtp = (user_1, purpose_1, ...args_1) => __awaiter(void 0, [user_1, purpose_1, ...args_1], void 0, function* (user, purpose, { waitForMail = true } = {}) {
    const now = Date.now();
    const doc = yield otp_model_1.Otp.findOne({ userId: user._id, purpose });
    if (doc && now - doc.lastSentAt.getTime() < COOLDOWN) {
        const usable = doc.otpHash &&
            doc.expiresAt.getTime() > now &&
            doc.attempts < MAX_ATTEMPTS;
        if (usable)
            return { status: "already-sent", otpId: doc.id };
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
    const code = crypto_1.default.randomInt(0, 1000000).toString().padStart(6, "0");
    const saved = yield otp_model_1.Otp.findOneAndUpdate({ userId: user._id, purpose }, {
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
    }, { upsert: true, new: true });
    const mail = (0, sendOtpMail_1.sendOtpMail)(user.email, code, purpose);
    if (waitForMail && !(yield mail)) {
        // let the user retry immediately
        yield otp_model_1.Otp.updateOne({ _id: saved._id }, { $unset: { otpHash: 1 }, $set: { lastSentAt: new Date(0) } });
        return { status: "mail-failed" };
    }
    return { status: "sent", otpId: saved.id };
});
exports.issueOtp = issueOtp;
// counts the attempt first, so parallel requests cannot get extra guesses
const checkCode = (otpId, purpose, code) => __awaiter(void 0, void 0, void 0, function* () {
    const doc = yield otp_model_1.Otp.findOneAndUpdate({
        _id: otpId,
        purpose,
        otpHash: { $exists: true },
        expiresAt: { $gt: new Date() },
        attempts: { $lt: MAX_ATTEMPTS },
    }, { $inc: { attempts: 1 } }, { new: true });
    return (doc === null || doc === void 0 ? void 0 : doc.otpHash) && safeEqual(doc.otpHash, hash(code)) ? doc : null;
});
// returns the user id when the login code is correct (works only once)
const consumeLoginOtp = (otpId, code) => __awaiter(void 0, void 0, void 0, function* () {
    const doc = yield checkCode(otpId, "login", code);
    if (!doc)
        return null;
    const { deletedCount } = yield otp_model_1.Otp.deleteOne({
        _id: doc._id,
        otpHash: doc.otpHash,
    });
    return deletedCount ? doc.userId : null;
});
exports.consumeLoginOtp = consumeLoginOtp;
// swaps a correct reset code for a one-time reset token
const exchangeResetOtp = (otpId, code) => __awaiter(void 0, void 0, void 0, function* () {
    const doc = yield checkCode(otpId, "reset", code);
    if (!doc)
        return null;
    const resetToken = crypto_1.default.randomBytes(32).toString("hex");
    const resetExpiresAt = new Date(Date.now() + RESET_TTL);
    const { modifiedCount } = yield otp_model_1.Otp.updateOne({ _id: doc._id, otpHash: doc.otpHash }, {
        $set: {
            resetTokenHash: hash(resetToken),
            resetExpiresAt,
            purgeAt: new Date(Date.now() + WINDOW),
        },
        $unset: { otpHash: 1 },
    });
    return modifiedCount ? resetToken : null;
});
exports.exchangeResetOtp = exchangeResetOtp;
const consumeResetToken = (resetToken) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    const doc = yield otp_model_1.Otp.findOneAndDelete({
        purpose: "reset",
        resetTokenHash: hash(resetToken),
        resetExpiresAt: { $gt: new Date() },
    });
    return (_a = doc === null || doc === void 0 ? void 0 : doc.userId) !== null && _a !== void 0 ? _a : null;
});
exports.consumeResetToken = consumeResetToken;
const findLoginOtpUser = (otpId) => __awaiter(void 0, void 0, void 0, function* () { var _a, _b; return (_b = (_a = (yield otp_model_1.Otp.findOne({ _id: otpId, purpose: "login" }))) === null || _a === void 0 ? void 0 : _a.userId) !== null && _b !== void 0 ? _b : null; });
exports.findLoginOtpUser = findLoginOtpUser;
const clearOtps = (userId) => otp_model_1.Otp.deleteMany({ userId });
exports.clearOtps = clearOtps;
