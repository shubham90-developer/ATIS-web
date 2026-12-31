import { Schema, model } from "mongoose";
import { IRole } from "./role.interface";

const roleSchema = new Schema<IRole>(
  {
    role: { type: String, required: true, trim: true },
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    // sparse: old accounts without an email stay valid
    email: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      lowercase: true,
    },
    password: { type: String, required: true, select: false },
    passwordChangedAt: Date,
    status: { type: Boolean, default: true },
    permissions: { type: [String], default: [] },
    isSuperAdmin: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const Role = model<IRole>("Role", roleSchema);
