"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Role = void 0;
const mongoose_1 = require("mongoose");
const roleSchema = new mongoose_1.Schema({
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
}, { timestamps: true });
exports.Role = (0, mongoose_1.model)("Role", roleSchema);
