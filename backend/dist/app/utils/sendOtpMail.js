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
exports.sendOtpMail = void 0;
const nodemailer_1 = __importDefault(require("nodemailer"));
const sendOtpMail = (to, code, purpose) => __awaiter(void 0, void 0, void 0, function* () {
    const action = purpose === "login" ? "sign in" : "reset your password";
    try {
        // created here (not at import time) so that .env is already loaded
        const port = Number(process.env.SMTP_PORT || 465);
        const transporter = nodemailer_1.default.createTransport({
            host: process.env.SMTP_HOST,
            port,
            secure: port === 465,
            auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
            connectionTimeout: 10000,
            greetingTimeout: 10000,
            socketTimeout: 15000,
        });
        yield transporter.sendMail({
            from: `"ATIS" <${process.env.SMTP_USER}>`,
            to,
            subject: purpose === "login"
                ? "ATIS - Your sign-in code"
                : "ATIS - Your password reset code",
            text: `Your ATIS code to ${action} is ${code}. It expires in 5 minutes. If you did not request it, ignore this email.`,
            html: `
        <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #eee;border-radius:8px">
          <h2 style="margin:0 0 16px">ATIS</h2>
          <p>Use this code to ${action}:</p>
          <p style="font-size:32px;font-weight:bold;letter-spacing:8px">${code}</p>
          <p style="color:#666">It expires in 5 minutes. If you did not request it, ignore this email.</p>
        </div>`,
        });
        return true;
    }
    catch (error) {
        console.error("OTP mail failed:", error);
        return false;
    }
});
exports.sendOtpMail = sendOtpMail;
