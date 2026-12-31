import { NextFunction, Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { isValidObjectId } from "mongoose";
import { Role } from "./role.model";
import {
  createRoleSchema,
  forgotPasswordSchema,
  loginSchema,
  resendOtpSchema,
  resetPasswordSchema,
  updateRoleSchema,
  verifyOtpSchema,
} from "./role.validation";
import {
  clearOtps,
  consumeLoginOtp,
  consumeResetToken,
  exchangeResetOtp,
  fakeOtpId,
  findLoginOtpUser,
  issueOtp,
} from "./otp.service";

const getSecret = () => {
  if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is missing");
  return process.env.JWT_SECRET;
};

const send = (
  res: Response,
  statusCode: number,
  message: string,
  data?: unknown,
) =>
  res
    .status(statusCode)
    .json({ success: statusCode < 400, statusCode, message, data });

// common error handling
const handle =
  (fn: (req: Request, res: Response) => Promise<unknown>) =>
  async (req: Request, res: Response) => {
    try {
      await fn(req, res);
    } catch (error: any) {
      if (error?.code === 11000)
        return send(
          res,
          409,
          error.keyPattern?.email
            ? "Email already exists"
            : "Username already exists",
        );
      console.error(error);
      send(res, 500, "Something went wrong");
    }
  };

const toUser = (user: any) => ({
  _id: user._id,
  role: user.role,
  username: user.username,
  email: user.email,
  status: user.status,
  permissions: user.permissions,
  isSuperAdmin: user.isSuperAdmin,
});

// ---------- middleware ----------

export const protect = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const token = req.headers.authorization?.replace("Bearer ", "");
    if (!token) return send(res, 401, "Please login");

    const { id, iat } = jwt.verify(token, getSecret()) as {
      id: string;
      iat: number;
    };
    // read from DB so permission/status changes apply immediately
    const user = await Role.findById(id);
    if (!user || !user.status) return send(res, 401, "Account not active");
    // tokens issued before a password reset stop working
    const changedAt = user.passwordChangedAt?.getTime();
    if (changedAt && iat < Math.floor(changedAt / 1000))
      return send(res, 401, "Please login again");

    res.locals.user = user;
    next();
  } catch {
    send(res, 401, "Invalid or expired token");
  }
};

export const authorize =
  (permission: string) =>
  (_req: Request, res: Response, next: NextFunction) => {
    const { user } = res.locals;
    if (user.isSuperAdmin || user.permissions.includes(permission))
      return next();
    send(res, 403, "You do not have access");
  };

export const superAdminOnly = (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (res.locals.user.isSuperAdmin) return next();
  send(res, 403, "Only super admin can do this");
};

// ---------- auth ----------

export const login = handle(async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return send(res, 400, parsed.error.issues[0].message);

  const user = await Role.findOne({ username: parsed.data.username }).select(
    "+password",
  );

  const valid =
    user && (await bcrypt.compare(parsed.data.password, user.password));
  if (!user || !valid) return send(res, 401, "Invalid username or password");
  if (!user.status) return send(res, 403, "Account is inactive");
  if (!user.email)
    return send(
      res,
      403,
      "No email is set for this account. Ask the super admin to add one.",
    );

  // step 1 only sends the code. The token is given by verifyOtp
  const result = await issueOtp({ _id: user._id, email: user.email }, "login");

  if (result.status === "mail-failed")
    return send(res, 502, "Could not send the code. Please try again.");
  if (result.status === "wait")
    return send(res, 429, `Please wait ${result.wait} seconds and try again`);

  send(res, 200, "Verification code sent to your email", {
    otpId: result.otpId,
    email: maskEmail(user.email),
  });
});

const maskEmail = (email: string) =>
  email.replace(/^(.{2}).*(@.*)$/, "$1***$2");

export const verifyOtp = handle(async (req, res) => {
  const parsed = verifyOtpSchema.safeParse(req.body);
  if (!parsed.success) return send(res, 400, parsed.error.issues[0].message);

  const userId = await consumeLoginOtp(parsed.data.otpId, parsed.data.otp);
  if (!userId) return send(res, 400, "Invalid or expired code");

  const user = await Role.findById(userId);
  if (!user || !user.status) return send(res, 403, "Account is inactive");

  const token = jwt.sign({ id: user.id }, getSecret(), { expiresIn: "1d" });
  send(res, 200, "Login successful", { token, user: toUser(user) });
});

export const resendOtp = handle(async (req, res) => {
  const parsed = resendOtpSchema.safeParse(req.body);
  if (!parsed.success) return send(res, 400, parsed.error.issues[0].message);

  const userId = await findLoginOtpUser(parsed.data.otpId);
  const user = userId && (await Role.findById(userId));
  if (!user || !user.status || !user.email)
    return send(res, 400, "Session expired. Please sign in again.");

  const result = await issueOtp({ _id: user._id, email: user.email }, "login");

  if (result.status === "mail-failed")
    return send(res, 502, "Could not send the code. Please try again.");
  if (result.status === "wait")
    return send(res, 429, `Please wait ${result.wait} seconds and try again`);
  if (result.status === "already-sent")
    return send(res, 429, "Please wait a minute before asking for a new code");

  send(res, 200, "A new code has been sent");
});

// ---------- forgot password ----------

export const forgotPassword = handle(async (req, res) => {
  const parsed = forgotPasswordSchema.safeParse(req.body);
  if (!parsed.success) return send(res, 400, parsed.error.issues[0].message);

  const { email } = parsed.data;
  const user = await Role.findOne({ email, status: true });
  let otpId = fakeOtpId(email);

  if (user) {
    // mail is not awaited, so response time does not reveal the account
    const result = await issueOtp({ _id: user._id, email }, "reset", {
      waitForMail: false,
    });
    if ("otpId" in result) otpId = result.otpId;
  }

  send(res, 200, "If this email is registered, a code has been sent", {
    otpId,
  });
});

export const verifyResetOtp = handle(async (req, res) => {
  const parsed = verifyOtpSchema.safeParse(req.body);
  if (!parsed.success) return send(res, 400, parsed.error.issues[0].message);

  const resetToken = await exchangeResetOtp(parsed.data.otpId, parsed.data.otp);
  if (!resetToken) return send(res, 400, "Invalid or expired code");

  send(res, 200, "Code verified", { resetToken });
});

export const resetPassword = handle(async (req, res) => {
  const parsed = resetPasswordSchema.safeParse(req.body);
  if (!parsed.success) return send(res, 400, parsed.error.issues[0].message);

  const userId = await consumeResetToken(parsed.data.resetToken);
  if (!userId) return send(res, 400, "Session expired. Please start again.");

  await Role.updateOne(
    { _id: userId },
    {
      password: await bcrypt.hash(parsed.data.newPassword, 10),
      passwordChangedAt: new Date(),
    },
  );
  await clearOtps(userId);

  send(res, 200, "Password changed. Please sign in.");
});

export const getMe = handle(async (_req, res) =>
  send(res, 200, "Profile", toUser(res.locals.user)),
);

// ---------- CRUD ----------

export const createRole = handle(async (req, res) => {
  const parsed = createRoleSchema.safeParse(req.body);
  if (!parsed.success) return send(res, 400, parsed.error.issues[0].message);

  const password = await bcrypt.hash(parsed.data.password, 10);
  const user = await Role.create({ ...parsed.data, password });
  send(res, 201, "Role created", toUser(user));
});

export const getRoles = handle(async (_req, res) => {
  const users = await Role.find({ isSuperAdmin: false }).sort({
    createdAt: -1,
  });
  send(res, 200, "Roles fetched", users);
});

export const updateRole = handle(async (req, res) => {
  const id = String(req.params.id);
  if (!isValidObjectId(id)) return send(res, 400, "Invalid id");

  const parsed = updateRoleSchema.safeParse(req.body);
  if (!parsed.success) return send(res, 400, parsed.error.issues[0].message);

  const { password, ...data } = parsed.data;
  const update = password
    ? { ...data, password: await bcrypt.hash(password, 10) }
    : data;

  const user = await Role.findOneAndUpdate(
    { _id: id, isSuperAdmin: false },
    update,
    { new: true, runValidators: true },
  );
  if (!user) return send(res, 404, "Role not found");
  send(res, 200, "Role updated", toUser(user));
});

export const deleteRole = handle(async (req, res) => {
  const id = String(req.params.id);
  if (!isValidObjectId(id)) return send(res, 400, "Invalid id");

  const user = await Role.findOneAndDelete({ _id: id, isSuperAdmin: false });
  if (!user) return send(res, 404, "Role not found");
  send(res, 200, "Role deleted");
});

// creates the first super admin from .env, and adds the email to an old one
export const seedSuperAdmin = async () => {
  const { SUPERADMIN_USERNAME, SUPERADMIN_PASSWORD } = process.env;
  const email = process.env.SUPERADMIN_EMAIL?.trim().toLowerCase();

  const existing = await Role.findOne({ isSuperAdmin: true });

  if (existing) {
    if (existing.email) return;
    if (!email) {
      console.warn("Super admin has no email. Set SUPERADMIN_EMAIL in .env");
      return;
    }
    try {
      await Role.updateOne({ _id: existing._id }, { email });
      console.log("Super admin email added");
    } catch (error) {
      console.error("Could not add super admin email:", error);
    }
    return;
  }

  if (!SUPERADMIN_USERNAME || !SUPERADMIN_PASSWORD) return;

  await Role.create({
    role: "superadmin",
    username: SUPERADMIN_USERNAME,
    email: email || undefined,
    password: await bcrypt.hash(SUPERADMIN_PASSWORD, 10),
    isSuperAdmin: true,
  });
};

export const changeCredentials = handle(async (req, res) => {
  const { currentPassword, newUsername, newEmail, newPassword } =
    req.body ?? {};
  const username =
    typeof newUsername === "string" ? newUsername.trim().toLowerCase() : "";

  if (typeof currentPassword !== "string" || !currentPassword)
    return send(res, 400, "Current password is required");
  const email =
    typeof newEmail === "string" ? newEmail.trim().toLowerCase() : "";

  if (!username && !email && !newPassword)
    return send(res, 400, "Nothing to update");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return send(res, 400, "Enter a valid email");
  if (username && username.length < 3)
    return send(res, 400, "Username must be at least 3 characters");
  if (
    newPassword &&
    (typeof newPassword !== "string" || newPassword.length < 8)
  )
    return send(res, 400, "Password must be at least 8 characters");

  const user = await Role.findById(res.locals.user._id).select("+password");
  if (!user) return send(res, 404, "User not found");
  if (!(await bcrypt.compare(currentPassword, user.password)))
    return send(res, 400, "Current password is incorrect");

  if (username) user.username = username;
  if (email) user.email = email;
  if (newPassword) user.password = await bcrypt.hash(newPassword, 10);
  await user.save();

  send(res, 200, "Credentials updated", toUser(user));
});
