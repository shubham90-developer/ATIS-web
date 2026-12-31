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
var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.changeCredentials = exports.seedSuperAdmin = exports.deleteRole = exports.updateRole = exports.getRoles = exports.createRole = exports.getMe = exports.resetPassword = exports.verifyResetOtp = exports.forgotPassword = exports.resendOtp = exports.verifyOtp = exports.login = exports.superAdminOnly = exports.authorize = exports.protect = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const mongoose_1 = require("mongoose");
const role_model_1 = require("./role.model");
const role_validation_1 = require("./role.validation");
const otp_service_1 = require("./otp.service");
const getSecret = () => {
    if (!process.env.JWT_SECRET)
        throw new Error("JWT_SECRET is missing");
    return process.env.JWT_SECRET;
};
const send = (res, statusCode, message, data) => res
    .status(statusCode)
    .json({ success: statusCode < 400, statusCode, message, data });
// common error handling
const handle = (fn) => (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        yield fn(req, res);
    }
    catch (error) {
        if ((error === null || error === void 0 ? void 0 : error.code) === 11000)
            return send(res, 409, ((_a = error.keyPattern) === null || _a === void 0 ? void 0 : _a.email)
                ? "Email already exists"
                : "Username already exists");
        console.error(error);
        send(res, 500, "Something went wrong");
    }
});
const toUser = (user) => ({
    _id: user._id,
    role: user.role,
    username: user.username,
    email: user.email,
    status: user.status,
    permissions: user.permissions,
    isSuperAdmin: user.isSuperAdmin,
});
// ---------- middleware ----------
const protect = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    var _a, _b;
    try {
        const token = (_a = req.headers.authorization) === null || _a === void 0 ? void 0 : _a.replace("Bearer ", "");
        if (!token)
            return send(res, 401, "Please login");
        const { id, iat } = jsonwebtoken_1.default.verify(token, getSecret());
        // read from DB so permission/status changes apply immediately
        const user = yield role_model_1.Role.findById(id);
        if (!user || !user.status)
            return send(res, 401, "Account not active");
        // tokens issued before a password reset stop working
        const changedAt = (_b = user.passwordChangedAt) === null || _b === void 0 ? void 0 : _b.getTime();
        if (changedAt && iat < Math.floor(changedAt / 1000))
            return send(res, 401, "Please login again");
        res.locals.user = user;
        next();
    }
    catch (_c) {
        send(res, 401, "Invalid or expired token");
    }
});
exports.protect = protect;
const authorize = (permission) => (_req, res, next) => {
    const { user } = res.locals;
    if (user.isSuperAdmin || user.permissions.includes(permission))
        return next();
    send(res, 403, "You do not have access");
};
exports.authorize = authorize;
const superAdminOnly = (_req, res, next) => {
    if (res.locals.user.isSuperAdmin)
        return next();
    send(res, 403, "Only super admin can do this");
};
exports.superAdminOnly = superAdminOnly;
// ---------- auth ----------
exports.login = handle((req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const parsed = role_validation_1.loginSchema.safeParse(req.body);
    if (!parsed.success)
        return send(res, 400, parsed.error.issues[0].message);
    const user = yield role_model_1.Role.findOne({ username: parsed.data.username }).select("+password");
    const valid = user && (yield bcryptjs_1.default.compare(parsed.data.password, user.password));
    if (!user || !valid)
        return send(res, 401, "Invalid username or password");
    if (!user.status)
        return send(res, 403, "Account is inactive");
    if (!user.email)
        return send(res, 403, "No email is set for this account. Ask the super admin to add one.");
    // step 1 only sends the code. The token is given by verifyOtp
    const result = yield (0, otp_service_1.issueOtp)({ _id: user._id, email: user.email }, "login");
    if (result.status === "mail-failed")
        return send(res, 502, "Could not send the code. Please try again.");
    if (result.status === "wait")
        return send(res, 429, `Please wait ${result.wait} seconds and try again`);
    send(res, 200, "Verification code sent to your email", {
        otpId: result.otpId,
        email: maskEmail(user.email),
    });
}));
const maskEmail = (email) => email.replace(/^(.{2}).*(@.*)$/, "$1***$2");
exports.verifyOtp = handle((req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const parsed = role_validation_1.verifyOtpSchema.safeParse(req.body);
    if (!parsed.success)
        return send(res, 400, parsed.error.issues[0].message);
    const userId = yield (0, otp_service_1.consumeLoginOtp)(parsed.data.otpId, parsed.data.otp);
    if (!userId)
        return send(res, 400, "Invalid or expired code");
    const user = yield role_model_1.Role.findById(userId);
    if (!user || !user.status)
        return send(res, 403, "Account is inactive");
    const token = jsonwebtoken_1.default.sign({ id: user.id }, getSecret(), { expiresIn: "1d" });
    send(res, 200, "Login successful", { token, user: toUser(user) });
}));
exports.resendOtp = handle((req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const parsed = role_validation_1.resendOtpSchema.safeParse(req.body);
    if (!parsed.success)
        return send(res, 400, parsed.error.issues[0].message);
    const userId = yield (0, otp_service_1.findLoginOtpUser)(parsed.data.otpId);
    const user = userId && (yield role_model_1.Role.findById(userId));
    if (!user || !user.status || !user.email)
        return send(res, 400, "Session expired. Please sign in again.");
    const result = yield (0, otp_service_1.issueOtp)({ _id: user._id, email: user.email }, "login");
    if (result.status === "mail-failed")
        return send(res, 502, "Could not send the code. Please try again.");
    if (result.status === "wait")
        return send(res, 429, `Please wait ${result.wait} seconds and try again`);
    if (result.status === "already-sent")
        return send(res, 429, "Please wait a minute before asking for a new code");
    send(res, 200, "A new code has been sent");
}));
// ---------- forgot password ----------
exports.forgotPassword = handle((req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const parsed = role_validation_1.forgotPasswordSchema.safeParse(req.body);
    if (!parsed.success)
        return send(res, 400, parsed.error.issues[0].message);
    const { email } = parsed.data;
    const user = yield role_model_1.Role.findOne({ email, status: true });
    let otpId = (0, otp_service_1.fakeOtpId)(email);
    if (user) {
        // mail is not awaited, so response time does not reveal the account
        const result = yield (0, otp_service_1.issueOtp)({ _id: user._id, email }, "reset", {
            waitForMail: false,
        });
        if ("otpId" in result)
            otpId = result.otpId;
    }
    send(res, 200, "If this email is registered, a code has been sent", {
        otpId,
    });
}));
exports.verifyResetOtp = handle((req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const parsed = role_validation_1.verifyOtpSchema.safeParse(req.body);
    if (!parsed.success)
        return send(res, 400, parsed.error.issues[0].message);
    const resetToken = yield (0, otp_service_1.exchangeResetOtp)(parsed.data.otpId, parsed.data.otp);
    if (!resetToken)
        return send(res, 400, "Invalid or expired code");
    send(res, 200, "Code verified", { resetToken });
}));
exports.resetPassword = handle((req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const parsed = role_validation_1.resetPasswordSchema.safeParse(req.body);
    if (!parsed.success)
        return send(res, 400, parsed.error.issues[0].message);
    const userId = yield (0, otp_service_1.consumeResetToken)(parsed.data.resetToken);
    if (!userId)
        return send(res, 400, "Session expired. Please start again.");
    yield role_model_1.Role.updateOne({ _id: userId }, {
        password: yield bcryptjs_1.default.hash(parsed.data.newPassword, 10),
        passwordChangedAt: new Date(),
    });
    yield (0, otp_service_1.clearOtps)(userId);
    send(res, 200, "Password changed. Please sign in.");
}));
exports.getMe = handle((_req, res) => __awaiter(void 0, void 0, void 0, function* () { return send(res, 200, "Profile", toUser(res.locals.user)); }));
// ---------- CRUD ----------
exports.createRole = handle((req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const parsed = role_validation_1.createRoleSchema.safeParse(req.body);
    if (!parsed.success)
        return send(res, 400, parsed.error.issues[0].message);
    const password = yield bcryptjs_1.default.hash(parsed.data.password, 10);
    const user = yield role_model_1.Role.create(Object.assign(Object.assign({}, parsed.data), { password }));
    send(res, 201, "Role created", toUser(user));
}));
exports.getRoles = handle((_req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const users = yield role_model_1.Role.find({ isSuperAdmin: false }).sort({
        createdAt: -1,
    });
    send(res, 200, "Roles fetched", users);
}));
exports.updateRole = handle((req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const id = String(req.params.id);
    if (!(0, mongoose_1.isValidObjectId)(id))
        return send(res, 400, "Invalid id");
    const parsed = role_validation_1.updateRoleSchema.safeParse(req.body);
    if (!parsed.success)
        return send(res, 400, parsed.error.issues[0].message);
    const _a = parsed.data, { password } = _a, data = __rest(_a, ["password"]);
    const update = password
        ? Object.assign(Object.assign({}, data), { password: yield bcryptjs_1.default.hash(password, 10) }) : data;
    const user = yield role_model_1.Role.findOneAndUpdate({ _id: id, isSuperAdmin: false }, update, { new: true, runValidators: true });
    if (!user)
        return send(res, 404, "Role not found");
    send(res, 200, "Role updated", toUser(user));
}));
exports.deleteRole = handle((req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const id = String(req.params.id);
    if (!(0, mongoose_1.isValidObjectId)(id))
        return send(res, 400, "Invalid id");
    const user = yield role_model_1.Role.findOneAndDelete({ _id: id, isSuperAdmin: false });
    if (!user)
        return send(res, 404, "Role not found");
    send(res, 200, "Role deleted");
}));
// creates the first super admin from .env, and adds the email to an old one
const seedSuperAdmin = () => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    const { SUPERADMIN_USERNAME, SUPERADMIN_PASSWORD } = process.env;
    const email = (_a = process.env.SUPERADMIN_EMAIL) === null || _a === void 0 ? void 0 : _a.trim().toLowerCase();
    const existing = yield role_model_1.Role.findOne({ isSuperAdmin: true });
    if (existing) {
        if (existing.email)
            return;
        if (!email) {
            console.warn("Super admin has no email. Set SUPERADMIN_EMAIL in .env");
            return;
        }
        try {
            yield role_model_1.Role.updateOne({ _id: existing._id }, { email });
            console.log("Super admin email added");
        }
        catch (error) {
            console.error("Could not add super admin email:", error);
        }
        return;
    }
    if (!SUPERADMIN_USERNAME || !SUPERADMIN_PASSWORD)
        return;
    yield role_model_1.Role.create({
        role: "superadmin",
        username: SUPERADMIN_USERNAME,
        email: email || undefined,
        password: yield bcryptjs_1.default.hash(SUPERADMIN_PASSWORD, 10),
        isSuperAdmin: true,
    });
});
exports.seedSuperAdmin = seedSuperAdmin;
exports.changeCredentials = handle((req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    const { currentPassword, newUsername, newEmail, newPassword } = (_a = req.body) !== null && _a !== void 0 ? _a : {};
    const username = typeof newUsername === "string" ? newUsername.trim().toLowerCase() : "";
    if (typeof currentPassword !== "string" || !currentPassword)
        return send(res, 400, "Current password is required");
    const email = typeof newEmail === "string" ? newEmail.trim().toLowerCase() : "";
    if (!username && !email && !newPassword)
        return send(res, 400, "Nothing to update");
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
        return send(res, 400, "Enter a valid email");
    if (username && username.length < 3)
        return send(res, 400, "Username must be at least 3 characters");
    if (newPassword &&
        (typeof newPassword !== "string" || newPassword.length < 8))
        return send(res, 400, "Password must be at least 8 characters");
    const user = yield role_model_1.Role.findById(res.locals.user._id).select("+password");
    if (!user)
        return send(res, 404, "User not found");
    if (!(yield bcryptjs_1.default.compare(currentPassword, user.password)))
        return send(res, 400, "Current password is incorrect");
    if (username)
        user.username = username;
    if (email)
        user.email = email;
    if (newPassword)
        user.password = yield bcryptjs_1.default.hash(newPassword, 10);
    yield user.save();
    send(res, 200, "Credentials updated", toUser(user));
}));
