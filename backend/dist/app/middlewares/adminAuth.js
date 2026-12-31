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
exports.superAdminOnly = exports.adminAuth = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const appError_1 = require("../errors/appError");
const admin_model_1 = require("../modules/admin/admin.model");
// must match the role values in the Admin model and database
const ALLOWED_ROLES = ["admin", "superadmin"];
const adminAuth = (req, _res, next) => __awaiter(void 0, void 0, void 0, function* () {
    const header = req.headers.authorization;
    if (!(header === null || header === void 0 ? void 0 : header.startsWith("Bearer "))) {
        return next(new appError_1.appError("Authorization token missing", 401));
    }
    const token = header.split(" ")[1];
    let decoded;
    try {
        decoded = jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET);
    }
    catch (_a) {
        return next(new appError_1.appError("Invalid or expired token", 401));
    }
    try {
        const admin = yield admin_model_1.Admin.findById(decoded.id);
        // remove this log after debugging
        console.log("decoded:", decoded, "found:", !!admin);
        if (!admin)
            return next(new appError_1.appError("Admin not found", 401));
        if (admin.status !== "active")
            return next(new appError_1.appError("Account is not active", 403));
        if (!ALLOWED_ROLES.includes(admin.role))
            return next(new appError_1.appError("Admin access required", 403));
        req.admin = admin;
        next();
    }
    catch (error) {
        next(error);
    }
});
exports.adminAuth = adminAuth;
// use after adminAuth
const superAdminOnly = (req, _res, next) => {
    var _a;
    if (((_a = req.admin) === null || _a === void 0 ? void 0 : _a.role) !== "superadmin") {
        return next(new appError_1.appError("Only superadmin can change credentials", 403));
    }
    next();
};
exports.superAdminOnly = superAdminOnly;
