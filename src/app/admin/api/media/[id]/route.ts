import { getAdminMediaAsset } from "@/lib/content/media";
import { adminError, handleAdminError, parseAdminId, requireAdminRead } from "@/lib/admin/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdminRead(request);
    const id = parseAdminId((await params).id);
    const asset = await getAdminMediaAsset(id);
    if (!asset) return adminError(404, "not_found", "Media not found");
    return new Response(new Uint8Array(asset.data), {
      status: 200,
      headers: {
        "Content-Type": asset.mimeType,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Length": String(asset.data.length),
      },
    });
  } catch (error) {
    return handleAdminError(error);
  }
}
