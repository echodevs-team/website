import { HttpError, adminJson, handleAdminError, requireAdminMutation } from "@/lib/admin/http";
import { MAX_UPLOAD_BYTES, MediaValidationError, processImageUpload, storeMediaAsset } from "@/lib/content/media";
import { mediaAltSchema } from "@/lib/content/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_MULTIPART_BYTES = MAX_UPLOAD_BYTES + 256 * 1024;
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

async function readMultipart(request: Request): Promise<FormData> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!/^multipart\/form-data;/iu.test(contentType)) {
    throw new HttpError(415, "unsupported_media_type", "Expected multipart form data");
  }
  const encoding = request.headers.get("content-encoding");
  if (encoding && encoding.toLowerCase() !== "identity") {
    throw new HttpError(415, "unsupported_encoding", "Content encoding not supported");
  }
  const length = request.headers.get("content-length");
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > MAX_MULTIPART_BYTES)) {
    throw new HttpError(413, "too_large", "Upload too large");
  }
  if (!request.body) throw new HttpError(400, "invalid_body", "Upload body required");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  const deadline = Date.now() + 15_000;
  try {
    while (true) {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const result = await Promise.race([
        reader.read(),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new HttpError(408, "request_timeout", "Upload timed out")), Math.max(1, deadline - Date.now()));
        }),
      ]).finally(() => clearTimeout(timer));
      if (result.done) break;
      size += result.value.byteLength;
      if (size > MAX_MULTIPART_BYTES) {
        await reader.cancel().catch(() => {});
        throw new HttpError(413, "too_large", "Upload too large");
      }
      chunks.push(result.value);
    }
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, "invalid_body", "Could not read upload");
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  try {
    return await new Response(bytes, { headers: { "content-type": contentType } }).formData();
  } catch {
    throw new HttpError(400, "invalid_form", "Malformed multipart form");
  }
}

export async function POST(request: Request) {
  try {
    await requireAdminMutation(request);
    const form = await readMultipart(request);
    const file = form.get("file");
    if (!file || typeof file === "string" || typeof file.arrayBuffer !== "function") {
      throw new HttpError(422, "invalid_input", "Image file is required");
    }
    if (file.size > MAX_UPLOAD_BYTES) throw new MediaValidationError("Image file is too large");
    if (file.type && !ALLOWED_MIME.has(file.type.toLowerCase())) {
      throw new MediaValidationError("Only JPEG, PNG and WebP images are accepted");
    }
    const field = (name: string) => {
      const value = form.get(name);
      return typeof value === "string" ? value : "";
    };
    const altParsed = mediaAltSchema.safeParse({
      fa: field("alt_fa"), en: field("alt_en"), ar: field("alt_ar"),
    });
    if (!altParsed.success) throw new HttpError(422, "invalid_input", "Invalid alt text");
    const input = Buffer.from(await file.arrayBuffer());
    const processed = await processImageUpload(input, altParsed.data);
    const asset = await storeMediaAsset(processed);
    return adminJson({ asset }, 201);
  } catch (error) {
    if (error instanceof MediaValidationError) {
      return adminJson({ error: { code: "invalid_image", message: error.message } }, 422);
    }
    return handleAdminError(error);
  }
}
