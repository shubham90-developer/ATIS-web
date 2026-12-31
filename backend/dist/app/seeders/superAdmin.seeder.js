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
/**
 * Creates the super admin, or updates the existing one, from .env
 *   SUPERADMIN_USERNAME, SUPERADMIN_PASSWORD, SUPERADMIN_EMAIL, DATABASE_URL
 *
 * Run:  npm run build && node dist/app/seeders/superAdmin.seeder.js
 */
const mongoose_1 = __importDefault(require("mongoose"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const config_1 = __importDefault(require("../config"));
const role_model_1 = require("../modules/role/role.model");
function seed() {
    return __awaiter(this, void 0, void 0, function* () {
        var _a, _b;
        const username = (_a = process.env.SUPERADMIN_USERNAME) === null || _a === void 0 ? void 0 : _a.trim().toLowerCase();
        const email = (_b = process.env.SUPERADMIN_EMAIL) === null || _b === void 0 ? void 0 : _b.trim().toLowerCase();
        const password = process.env.SUPERADMIN_PASSWORD;
        if (!username || !email || !password) {
            throw new Error("Set SUPERADMIN_USERNAME, SUPERADMIN_EMAIL and SUPERADMIN_PASSWORD in .env");
        }
        if (password.length < 8) {
            throw new Error("SUPERADMIN_PASSWORD must be at least 8 characters");
        }
        if (!config_1.default.database_url)
            throw new Error("DATABASE_URL is missing");
        yield mongoose_1.default.connect(config_1.default.database_url);
        const data = {
            role: "superadmin",
            username,
            email,
            password: yield bcryptjs_1.default.hash(password, 10),
            status: true,
            isSuperAdmin: true,
        };
        const existing = yield role_model_1.Role.findOne({ isSuperAdmin: true });
        if (existing) {
            // passwordChangedAt signs out older sessions
            yield role_model_1.Role.updateOne({ _id: existing._id }, Object.assign(Object.assign({}, data), { passwordChangedAt: new Date() }));
            console.log(`Super admin updated: ${username} (${email})`);
        }
        else {
            yield role_model_1.Role.create(data);
            console.log(`Super admin created: ${username} (${email})`);
        }
    });
}
seed()
    .catch((error) => {
    console.error("Seeder failed:", error.message);
    process.exitCode = 1;
})
    .finally(() => mongoose_1.default.disconnect());
