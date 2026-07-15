import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
export function signAccessToken(payload) {
    const expiresIn = env.JWT_ACCESS_EXPIRES_IN;
    return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
        expiresIn
    });
}
export function signRefreshToken(payload) {
    const expiresIn = env.JWT_REFRESH_EXPIRES_IN;
    return jwt.sign(payload, env.JWT_REFRESH_SECRET, {
        expiresIn
    });
}
export function verifyAccessToken(token) {
    return jwt.verify(token, env.JWT_ACCESS_SECRET);
}
export function verifyRefreshToken(token) {
    return jwt.verify(token, env.JWT_REFRESH_SECRET);
}
const DURATION_UNIT_MS = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000
};
/** Converts a jsonwebtoken-style duration ("30d", "15m") to milliseconds, for cookie maxAge. */
export function expiresInToMs(duration) {
    const match = /^(\d+)([smhd])$/.exec(duration);
    if (!match)
        return 30 * DURATION_UNIT_MS.d;
    return Number(match[1]) * DURATION_UNIT_MS[match[2]];
}
