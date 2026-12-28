import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);
const KEY_LENGTH = 64;
const SALT_LENGTH = 16;
const SCRYPT_N = 32768;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const MAX_MEMORY = 128 * SCRYPT_N * SCRYPT_R * 2;

function options(n) {
  return { N: n, r: SCRYPT_R, p: SCRYPT_P, maxmem: Math.max(MAX_MEMORY, 128 * n * SCRYPT_R * 2) };
}

/** Hash an administrator password using Node's built-in scrypt. Format is
 * compatible with the admin_users password_hash check constraint. */
export async function hashPassword(password) {
  if (typeof password !== "string" || password.length < 12 || password.length > 200) {
    throw new Error("Password must be 12-200 characters");
  }
  const salt = randomBytes(SALT_LENGTH);
  const derived = await scrypt(password, salt, KEY_LENGTH, options(SCRYPT_N));
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString("hex")}$${Buffer.from(derived).toString("hex")}`;
}

export async function verifyPassword(password, stored) {
  if (typeof password !== "string" || password.length > 200 || typeof stored !== "string") return false;
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const n = Number(parts[1]); const r = Number(parts[2]); const p = Number(parts[3]);
  if (![16384, 32768, 65536].includes(n) || r !== 8 || p !== 1) return false;
  if (!/^[0-9a-f]{32}$/.test(parts[4]) || !/^[0-9a-f]{128}$/.test(parts[5])) return false;
  const expected = Buffer.from(parts[5], "hex");
  try {
    const derived = Buffer.from(await scrypt(password, Buffer.from(parts[4], "hex"), expected.length, options(n)));
    return derived.length === expected.length && timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

/** Equalize login timing when an email address does not exist. */
export async function dummyPasswordCheck(password) {
  try {
    await scrypt(typeof password === "string" ? password : "", Buffer.alloc(SALT_LENGTH), KEY_LENGTH, options(SCRYPT_N));
  } catch {
    // Deliberately ignore: callers still return a generic authentication failure.
  }
}
