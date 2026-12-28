import "server-only";
import { NextResponse } from "next/server";
import type { z } from "zod";
import { getAdminPool } from "../db/client";
import { ContentConflictError, ContentReferenceError } from "../content/admin-repository";
import { csrfMatches, getAdminSessionFromCookieHeader, type AdminSession } from "./auth";
import { adminOrigin, isAllowedAdminOrigin } from "./config";

export class HttpError extends Error {
  constructor(public status: number, public code: string, message?: string, public fields?: unknown) {
    super(message ?? code);
  }
}

function harden(response: NextResponse) {
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}

export function adminJson(data: unknown, status = 200) {
  return harden(NextResponse.json(data, { status }));
}

export function adminError(status: number, code: string, message?: string, fields?: unknown) {
  const error: { code: string; message: string; fields?: unknown } = {
    code, message: message ?? "Request failed",
  };
  if (fields !== undefined) error.fields = fields;
  return harden(NextResponse.json({ error }, { status }));
}

export function requireConfiguredOrigin() {
  try {
    return adminOrigin();
  } catch {
    throw new HttpError(503, "admin_unavailable", "Admin is not configured");
  }
}

export function requireAdminOrigin(request: Request) {
  const origin = requireConfiguredOrigin();
  if (!isAllowedAdminOrigin(request, origin)) throw new HttpError(403, "forbidden_origin", "Origin not allowed");
  return origin;
}

export async function requireAdminSession(request: Request): Promise<AdminSession> {
  const session = await getAdminSessionFromCookieHeader(
    getAdminPool(), request.headers.get("cookie"),
  );
  if (!session) throw new HttpError(401, "unauthenticated", "Authentication required");
  return session;
}

export async function requireAdminMutation(request: Request): Promise<AdminSession> {
  requireAdminOrigin(request);
  const session = await requireAdminSession(request);
  if (!csrfMatches(session, request.headers.get("x-csrf-token"))) {
    throw new HttpError(403, "invalid_csrf", "CSRF check failed");
  }
  return session;
}

export async function requireAdminRead(request: Request): Promise<AdminSession> {
  return requireAdminSession(request);
}

const MAX_JSON_BYTES = 128 * 1024;

export async function readJson(request: Request): Promise<unknown> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!/^application\/json(?:\s*;|$)/iu.test(contentType)) {
    throw new HttpError(415, "unsupported_media_type", "Expected JSON");
  }
  const encoding = request.headers.get("content-encoding");
  if (encoding && encoding.toLowerCase() !== "identity") throw new HttpError(415, "unsupported_encoding", "Content encoding not supported");
  const length = request.headers.get("content-length");
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > MAX_JSON_BYTES)) {
    throw new HttpError(413, "too_large", "Request body too large");
  }
  if (!request.body) throw new HttpError(400, "invalid_json", "Request body required");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  const deadline = Date.now() + 5000;
  try {
    while (true) {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const result = await Promise.race([
        reader.read(),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new HttpError(408, "request_timeout", "Request timed out")), Math.max(1, deadline - Date.now()));
        }),
      ]).finally(() => clearTimeout(timer));
      if (result.done) break;
      size += result.value.byteLength;
      if (size > MAX_JSON_BYTES) {
        await reader.cancel().catch(() => {});
        throw new HttpError(413, "too_large", "Request body too large");
      }
      chunks.push(result.value);
    }
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, "invalid_body", "Could not read request body");
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    throw new HttpError(400, "invalid_json", "Malformed JSON");
  }
}

export async function parseJsonWithSchema<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  const raw = await readJson(request);
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const fields = parsed.error.issues.map((issue) => ({
      path: issue.path.join("."), message: issue.message,
    }));
    throw new HttpError(422, "invalid_input", "Validation failed", fields);
  }
  return parsed.data;
}

export function handleAdminError(error: unknown) {
  if (error instanceof HttpError) return adminError(error.status, error.code, error.message, error.fields);
  if (error instanceof ContentConflictError) return adminError(409, "conflict", error.message);
  if (error instanceof ContentReferenceError) return adminError(422, "invalid_reference", error.message);
  if ((error as { code?: string })?.code === "28P01" || (error as { code?: string })?.code === "3D000"
    || (error as { code?: string })?.code === "57P01" || (error as { code?: string })?.code === "ECONNREFUSED") {
    return adminError(503, "unavailable", "Storage unavailable");
  }
  return adminError(500, "server_error", "Unexpected server error");
}

export const ADMIN_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;

export function parseAdminId(value: string) {
  if (!ADMIN_ID_PATTERN.test(value)) throw new HttpError(400, "invalid_id", "Invalid identifier");
  return value;
}
