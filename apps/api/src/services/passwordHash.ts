import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const SaltLengthInBytes: number = 16;
const KeyLengthInBytes: number = 64;

/**
 * Creates a salted password hash compatible with the existing customer records.
 */
export function hashPassword(password: string): string {
    const salt: string = randomBytes(SaltLengthInBytes).toString("hex");
    const passwordHash: string = scryptSync(password, salt, KeyLengthInBytes).toString("hex");

    return `${salt}:${passwordHash}`;
}

/**
 * Safely compares a plain-text password with the stored customer password hash.
 */
export function verifyPassword(password: string, storedPasswordHash: string): boolean {
    const [salt, storedDerivedKey] = storedPasswordHash.split(":");

    if (!salt || !storedDerivedKey) {
        return false;
    }

    const derivedKey: Buffer = scryptSync(password, salt, KeyLengthInBytes);
    const storedDerivedKeyBuffer: Buffer = Buffer.from(storedDerivedKey, "hex");

    if (derivedKey.length !== storedDerivedKeyBuffer.length) {
        return false;
    }

    return timingSafeEqual(derivedKey, storedDerivedKeyBuffer);
}
