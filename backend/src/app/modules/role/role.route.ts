import { Router } from "express";
import {
  changeCredentials,
  createRole,
  deleteRole,
  forgotPassword,
  getMe,
  getRoles,
  login,
  protect,
  resendOtp,
  resetPassword,
  superAdminOnly,
  updateRole,
  verifyOtp,
  verifyResetOtp,
} from "./role.controller";
import { rateLimit } from "../../utils/rateLimit";

const router = Router();

const TEN_MIN = 10 * 60 * 1000;

router.post("/login", rateLimit(20, TEN_MIN), login);
router.post("/verify-otp", rateLimit(30, TEN_MIN), verifyOtp);
router.post("/resend-otp", rateLimit(10, TEN_MIN), resendOtp);
router.post("/forgot-password", rateLimit(10, TEN_MIN), forgotPassword);
router.post("/verify-reset-otp", rateLimit(30, TEN_MIN), verifyResetOtp);
router.post("/reset-password", rateLimit(10, TEN_MIN), resetPassword);
router.get("/me", protect, getMe);

router.post("/", protect, superAdminOnly, createRole);
router.get("/", protect, superAdminOnly, getRoles);
router.patch("/:id", protect, superAdminOnly, updateRole);
router.delete("/:id", protect, superAdminOnly, deleteRole);

router.put("/change-credentials", protect, superAdminOnly, changeCredentials);

export const roleRouter = router;
