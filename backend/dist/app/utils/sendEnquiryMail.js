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
exports.sendEnquiryMail = void 0;
const nodemailer_1 = __importDefault(require("nodemailer"));
const transporter = nodemailer_1.default.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 465),
    secure: Number(process.env.SMTP_PORT || 465) === 465,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
});
// user input goes into HTML, so escape it
const escapeHtml = (value) => String(value !== null && value !== void 0 ? value : "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const sendEnquiryMail = (subject, fields, replyTo) => __awaiter(void 0, void 0, void 0, function* () {
    const rows = Object.entries(fields)
        .map(([label, value]) => `<tr><td><b>${escapeHtml(label)}</b></td><td>${escapeHtml(value || "-")}</td></tr>`)
        .join("");
    try {
        yield transporter.sendMail({
            from: `"Website Enquiry" <${process.env.SMTP_USER}>`,
            to: process.env.NOTIFY_EMAIL,
            replyTo,
            subject,
            html: `<h3>${escapeHtml(subject)}</h3><table cellpadding="6" border="1" style="border-collapse:collapse">${rows}</table>`,
        });
    }
    catch (error) {
        // the enquiry is already saved, so a mail failure must not fail the request
        console.error("Enquiry mail failed:", error);
    }
});
exports.sendEnquiryMail = sendEnquiryMail;
