import "server-only";
import { createHash } from "node:crypto";
import sharp from "sharp";
import type { Metadata as SharpMetadata, OutputInfo as SharpOutputInfo } from "sharp";
import { getAdminPool } from "../db/client";
import type { AdminMediaAsset, LocalizedString } from "./types";

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
export const MAX_IMAGE_PIXELS = 16_000_000;
export const MAX_OUTPUT_DIMENSION = 4096;
export const MAX_OUTPUT_BYTES = 2 * 1024 * 1024;
const ALLOWED_INPUT_FORMATS = new Set(["jpeg", "png", "webp"]);

export class MediaValidationError extends Error {}

export type ProcessedMedia = {
  mimeType: "image/webp";
  width: number;
  height: number;
  byteSize: number;
  sha256: string;
  data: Buffer;
};

export async function processImageUpload(input: Buffer, alt: Partial<LocalizedString> = {}): Promise<ProcessedMedia & { alt: LocalizedString }> {
  if (!Buffer.isBuffer(input) || input.length === 0) throw new MediaValidationError("Image file is empty");
  if (input.length > MAX_UPLOAD_BYTES) throw new MediaValidationError("Image file is too large");
  let metadata: SharpMetadata;
  try {
    metadata = await sharp(input, { limitInputPixels: MAX_IMAGE_PIXELS, failOn: "error", sequentialRead: true }).metadata();
  } catch {
    throw new MediaValidationError("Unsupported or corrupted image");
  }
  if (!metadata.format || !ALLOWED_INPUT_FORMATS.has(metadata.format)) {
    throw new MediaValidationError("Only JPEG, PNG and WebP images are accepted");
  }
  if (!metadata.width || !metadata.height || metadata.width < 1 || metadata.height < 1
    || metadata.width * metadata.height > MAX_IMAGE_PIXELS) {
    throw new MediaValidationError("Image dimensions exceed the allowed limit");
  }
  let output: { data: Buffer; info: SharpOutputInfo } | undefined;
  for (const quality of [82, 72, 62]) {
    try {
      const candidate = await sharp(input, { limitInputPixels: MAX_IMAGE_PIXELS, failOn: "error", sequentialRead: true })
        .rotate()
        .resize({ width: MAX_OUTPUT_DIMENSION, height: MAX_OUTPUT_DIMENSION, fit: "inside", withoutEnlargement: true })
        .webp({ quality, effort: 4 })
        .toBuffer({ resolveWithObject: true });
      if (candidate.info.width < 1 || candidate.info.height < 1
        || candidate.info.width > MAX_OUTPUT_DIMENSION || candidate.info.height > MAX_OUTPUT_DIMENSION) {
        throw new MediaValidationError("Image dimensions exceed the allowed limit");
      }
      output = candidate;
      if (candidate.data.length <= MAX_OUTPUT_BYTES) break;
    } catch (error) {
      if (error instanceof MediaValidationError) throw error;
      throw new MediaValidationError("Unsupported or corrupted image");
    }
  }
  if (!output || output.data.length > MAX_OUTPUT_BYTES || output.info.format !== "webp") {
    throw new MediaValidationError("Image could not be optimized within the size limit");
  }
  const altText: LocalizedString = {
    fa: (alt.fa ?? "").trim(), en: (alt.en ?? "").trim(), ar: (alt.ar ?? "").trim(),
  };
  return {
    mimeType: "image/webp",
    width: output.info.width,
    height: output.info.height,
    byteSize: output.data.length,
    sha256: createHash("sha256").update(output.data).digest("hex"),
    data: output.data,
    alt: altText,
  };
}

export async function storeMediaAsset(media: ProcessedMedia & { alt: LocalizedString }): Promise<AdminMediaAsset> {
  const result = await getAdminPool().query(
    `INSERT INTO media_assets(mime_type, width, height, byte_size, sha256, data, alt_fa, alt_en, alt_ar)
     VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)
     RETURNING id, mime_type, width, height, byte_size, alt_fa, alt_en, alt_ar`,
    [media.mimeType, media.width, media.height, media.byteSize, media.sha256, media.data,
      media.alt.fa || null, media.alt.en || null, media.alt.ar || null],
  );
  const row = result.rows[0];
  return {
    id: String(row.id),
    mimeType: String(row.mime_type),
    width: Number(row.width),
    height: Number(row.height),
    byteSize: Number(row.byte_size),
    alt: { fa: row.alt_fa ?? "", en: row.alt_en ?? "", ar: row.alt_ar ?? "" },
  };
}

export async function getAdminMediaAsset(id: string) {
  const result = await getAdminPool().query(
    "SELECT mime_type, data FROM media_assets WHERE id=$1", [id],
  );
  if (!result.rowCount) return null;
  return { mimeType: String(result.rows[0].mime_type), data: result.rows[0].data as Buffer };
}
