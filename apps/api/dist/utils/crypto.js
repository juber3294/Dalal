import crypto from "crypto";
import { env } from "../config/env.js";
const algorithm = "aes-256-gcm";
export function encryptSecret(value) {
    const key = crypto.createHash("sha256").update(env.JWT_REFRESH_SECRET).digest();
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv(algorithm, key, iv);
    const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
    const tag = cipher.getAuthTag();
    return `${iv.toString("hex")}:${tag.toString("hex")}:${encrypted.toString("hex")}`;
}
export function decryptSecret(value) {
    if (!value.includes(":"))
        return value;
    const key = crypto.createHash("sha256").update(env.JWT_REFRESH_SECRET).digest();
    const [ivHex, tagHex, encryptedHex] = value.split(":");
    const decipher = crypto.createDecipheriv(algorithm, key, Buffer.from(ivHex, "hex"));
    decipher.setAuthTag(Buffer.from(tagHex, "hex"));
    return Buffer.concat([decipher.update(Buffer.from(encryptedHex, "hex")), decipher.final()]).toString("utf8");
}
