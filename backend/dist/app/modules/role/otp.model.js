"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Otp = void 0;
const mongoose_1 = require("mongoose");
const otpSchema = new mongoose_1.Schema({
    userId: { type: mongoose_1.Schema.Types.ObjectId, ref: "Role", required: true },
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
exports.Otp = (0, mongoose_1.model)("Otp", otpSchema);
