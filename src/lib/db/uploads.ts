// Direct-to-R2 image uploads. The server only hands out a short-lived signed URL (admin guarded);
// the browser downscales the image and sends bytes straight to R2, so photos never travel inside a
// save request. Supabase still stores the resulting public URL.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/** Legacy Supabase bucket, retained only to clean up pre-R2 listing photos. */
export const MEDIA_BUCKET = "media";
export const PHOTO_MAX_BYTES = 8 * 1024 * 1024;
export const LOGO_MAX_BYTES = 2 * 1024 * 1024;
export const MAX_IMAGE_SIDE = 1600;
export const IMAGE_QUALITY = 0.85;
/** Safety net: a `data:` URL longer than this is refused by the save functions (use direct upload instead). */
export const MAX_DATA_URL_CHARS = 200_000;

/** Supported images are JPEG, PNG, WebP and GIF. SVG can carry script, so it is never allowed. */
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
export const IMAGE_ACCEPT = ALLOWED_IMAGE_TYPES.join(",");
const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};
export const extForType = (type: string) => EXT[type.toLowerCase()];

export type UploadKind = "photo" | "logo";
export type UploadTarget =
  | { kind: "listing"; listingId?: string | null | undefined }
  | { kind: "university" }
  | { kind: "landlord" };

/** Storage folder for a target: listings/<id or "draft"> or universities. */
export function uploadFolder(t: UploadTarget): string {
  if (t.kind === "university") return "universities";
  if (t.kind === "landlord") return "landlords";
  const id = (t.listingId ?? "").trim();
  return `listings/${/^[A-Za-z0-9_-]{1,100}$/.test(id) ? id : "draft"}`;
}
export const buildUploadPath = (t: UploadTarget, type: string, uuid: string) =>
  `${uploadFolder(t)}/${uuid}.${extForType(type) ?? "jpg"}`;

/** Clear error text for a file that should not be uploaded, or null when it is fine. */
export function validateImageFile(
  file: { name?: string; type: string; size: number },
  kind: UploadKind,
): string | null {
  const name = file.name ? `${file.name}: ` : "";
  const problem = validateImageUpload(file.type, file.size, kind);
  return problem ? `${name}${problem}` : null;
}

export function validateImageUpload(type: string, size: number, kind: UploadKind): string | null {
  if (!type.startsWith("image/") || !extForType(type))
    return "That is not a supported image. Use a JPG, PNG, WebP or GIF file (SVG is not allowed).";
  const max = kind === "logo" ? LOGO_MAX_BYTES : PHOTO_MAX_BYTES;
  if (size > max)
    return `This image is ${(size / 1024 / 1024).toFixed(1)} MB. The limit is ${max / 1024 / 1024} MB; use a smaller file.`;
  return null;
}

/** Size after fitting the longest side into `max`; never enlarges. */
export function targetDimensions(
  w: number,
  h: number,
  max = MAX_IMAGE_SIDE,
): { width: number; height: number } {
  if (!(w > 0) || !(h > 0)) return { width: 0, height: 0 };
  const longest = Math.max(w, h);
  if (longest <= max) return { width: Math.round(w), height: Math.round(h) };
  const s = max / longest;
  return { width: Math.max(1, Math.round(w * s)), height: Math.max(1, Math.round(h * s)) };
}
/** Animated or vector images are uploaded untouched. */
export const shouldCompress = (type: string) => /^image\/(jpeg|png|webp)$/i.test(type);

/** Safety net used by the save functions: only http(s) links and small data: URLs may be stored. */
export function assertSavableImageSrc(src: string): void {
  if (src.startsWith("data:") && src.length > MAX_DATA_URL_CHARS)
    throw new Error(
      "A photo was sent as raw image data. Upload photos first so only links are saved.",
    );
}

/* ── Server: signed upload URL (admin only) ── */
export const createSignedUploadFn = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      target: z.union([
        z.object({ kind: z.literal("listing"), listingId: z.string().max(100).nullish() }),
        z.object({ kind: z.literal("university") }),
        z.object({ kind: z.literal("landlord") }),
      ]),
      contentType: z.string().max(100),
      size: z.number().int().positive().max(PHOTO_MAX_BYTES),
      kind: z.enum(["photo", "logo"]),
    }),
  )
  .handler(async ({ data }) => {
    const problem = validateImageUpload(data.contentType, data.size, data.kind);
    if (problem) throw new Error(problem);
    if (data.kind !== (data.target.kind === "university" ? "logo" : "photo"))
      throw new Error("The image type does not match the upload destination.");
    const { adminClient } = await import("@/lib/db/service.server");
    const permission = {
      listing: "listings",
      university: "universities",
      landlord: "landlords",
    } as const;
    await adminClient(permission[data.target.kind]);
    const path = buildUploadPath(data.target, data.contentType, crypto.randomUUID());
    const { createR2UploadUrl, publicR2Url } = await import("@/lib/db/r2.server");
    const uploadUrl = await createR2UploadUrl(path, data.contentType, data.size);
    return {
      path,
      uploadUrl,
      publicUrl: publicR2Url(path),
    };
  });

/* ── Browser: compress then upload straight to R2 ── */
async function compress(file: File): Promise<{ blob: Blob; type: string }> {
  const keep = { blob: file as Blob, type: file.type };
  if (
    !shouldCompress(file.type) ||
    typeof document === "undefined" ||
    typeof createImageBitmap !== "function"
  )
    return keep;
  try {
    const bmp = await createImageBitmap(file);
    const { width, height } = targetDimensions(bmp.width, bmp.height);
    const resized = width !== bmp.width || height !== bmp.height;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return keep;
    // PNG/WebP may have transparency: WebP keeps it. JPEG sources stay JPEG.
    const wantType = file.type === "image/jpeg" ? "image/jpeg" : "image/webp";
    if (wantType === "image/jpeg") {
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, width, height);
    }
    ctx.drawImage(bmp, 0, 0, width, height);
    bmp.close?.();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, wantType, IMAGE_QUALITY));
    if (!blob || !blob.type.startsWith("image/") || (!resized && blob.size >= file.size))
      return keep;
    return { blob, type: blob.type };
  } catch {
    return keep;
  }
}

/** Validates, compresses and uploads one image; resolves to its public URL. Throws an Error with a user-readable message. */
export async function uploadImage(
  file: File,
  kind: UploadKind,
  target: UploadTarget,
): Promise<string> {
  const problem = validateImageFile(file, kind);
  if (problem) throw new Error(problem);
  const { blob, type } = await compress(file);
  const compressedProblem = validateImageUpload(type, blob.size, kind);
  if (compressedProblem) throw new Error(compressedProblem);
  const { uploadUrl, publicUrl } = await createSignedUploadFn({
    data: { target, contentType: type, size: blob.size, kind },
  });
  const response = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": type },
    body: blob,
  });
  if (!response.ok)
    throw new Error(`Upload failed: R2 returned ${response.status} ${response.statusText}.`);
  return publicUrl;
}
