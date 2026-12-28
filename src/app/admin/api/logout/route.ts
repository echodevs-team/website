import { NextResponse } from "next/server";
import { getAdminPool } from "@/lib/db/client";
import { deleteAdminSession } from "@/lib/admin/auth";
import { ADMIN_SESSION_COOKIE, cookieIsSecure } from "@/lib/admin/config";
import { handleAdminError, requireAdminMutation, requireConfiguredOrigin } from "@/lib/admin/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const origin = requireConfiguredOrigin();
    const session = await requireAdminMutation(request);
    await deleteAdminSession(getAdminPool(), session.tokenHash);
    const response = NextResponse.json({ ok: true });
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("X-Content-Type-Options", "nosniff");
    response.cookies.set({
      name: ADMIN_SESSION_COOKIE, value: "", httpOnly: true, sameSite: "strict",
      secure: cookieIsSecure(origin), path: "/admin", maxAge: 0,
    });
    return response;
  } catch (error) {
    return handleAdminError(error);
  }
}
