/**
 * Creates the super admin, or updates the existing one, from .env
 *   SUPERADMIN_USERNAME, SUPERADMIN_PASSWORD, SUPERADMIN_EMAIL, DATABASE_URL
 *
 * Run:  npm run build && node dist/app/seeders/superAdmin.seeder.js
 */
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import config from "../config";
import { Role } from "../modules/role/role.model";

async function seed() {
  const username = process.env.SUPERADMIN_USERNAME?.trim().toLowerCase();
  const email = process.env.SUPERADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SUPERADMIN_PASSWORD;

  if (!username || !email || !password) {
    throw new Error(
      "Set SUPERADMIN_USERNAME, SUPERADMIN_EMAIL and SUPERADMIN_PASSWORD in .env",
    );
  }
  if (password.length < 8) {
    throw new Error("SUPERADMIN_PASSWORD must be at least 8 characters");
  }
  if (!config.database_url) throw new Error("DATABASE_URL is missing");

  await mongoose.connect(config.database_url);

  const data = {
    role: "superadmin",
    username,
    email,
    password: await bcrypt.hash(password, 10),
    status: true,
    isSuperAdmin: true,
  };

  const existing = await Role.findOne({ isSuperAdmin: true });

  if (existing) {
    // passwordChangedAt signs out older sessions
    await Role.updateOne(
      { _id: existing._id },
      { ...data, passwordChangedAt: new Date() },
    );
    console.log(`Super admin updated: ${username} (${email})`);
  } else {
    await Role.create(data);
    console.log(`Super admin created: ${username} (${email})`);
  }
}

seed()
  .catch((error) => {
    console.error("Seeder failed:", error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
