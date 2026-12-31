import express from "express";

import {
  adminLogin,
  getAdminProfile,
  changeAdminCredentials,
} from "./adminController";
import { adminAuth } from "../../middlewares/adminAuth";

const router = express.Router();

router.post("/signin", adminLogin);
router.get("/me", adminAuth, getAdminProfile);

router.put("/change-credentials", adminAuth, changeAdminCredentials);

export const adminAuthRouter = router;
