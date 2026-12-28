import "server-only";
import { cookies } from "next/headers";
import { getAdminPool } from "../db/client";
import { getAdminSessionFromCookieHeader } from "./auth";

export async function getAdminPageSession() {
  const store = await cookies();
  const cookieHeader = store.getAll().map(({ name, value }) => `${name}=${value}`).join("; ");
  return getAdminSessionFromCookieHeader(getAdminPool(), cookieHeader || null);
}
