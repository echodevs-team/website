import { getPublishedMedia } from "@/lib/content/repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const media = await getPublishedMedia(id);
    if (!media) {
      return new Response("Not found", {
        status: 404,
        headers: { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8", "X-Content-Type-Options": "nosniff" },
      });
    }
    const etag = `"${media.sha256}"`;
    const headers = new Headers({
      "Content-Type": media.mimeType,
      "Cache-Control": "public, max-age=0, must-revalidate",
      "ETag": etag,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cross-Origin-Resource-Policy": "same-origin",
    });
    if (request.headers.get("if-none-match") === etag) {
      return new Response(null, { status: 304, headers });
    }
    headers.set("Content-Length", String(media.data.length));
    return new Response(new Uint8Array(media.data), { status: 200, headers });
  } catch {
    return new Response("Unavailable", {
      status: 503,
      headers: { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8", "X-Content-Type-Options": "nosniff" },
    });
  }
}
