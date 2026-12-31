"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.rateLimit = void 0;
// small in-memory limiter per IP (enough for a single PM2 instance)
const rateLimit = (max, windowMs) => {
    const hits = new Map();
    setInterval(() => {
        const now = Date.now();
        hits.forEach((v, k) => v.resetAt <= now && hits.delete(k));
    }, windowMs).unref();
    return (req, res, next) => {
        // behind Nginx the client IP comes in X-Real-IP
        const ip = String(req.headers["x-real-ip"] || req.socket.remoteAddress);
        const now = Date.now();
        const entry = hits.get(ip);
        if (!entry || entry.resetAt <= now) {
            hits.set(ip, { count: 1, resetAt: now + windowMs });
            return next();
        }
        if (++entry.count > max) {
            res.status(429).json({
                success: false,
                statusCode: 429,
                message: "Too many requests. Please try again later.",
            });
            return;
        }
        next();
    };
};
exports.rateLimit = rateLimit;
