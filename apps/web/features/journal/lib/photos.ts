/**
 * Photo helpers: sized delivery URLs from Cloudinary, and shrinking big
 * camera files in the browser before they're uploaded.
 */

const UPLOAD = "/upload/";

/**
 * A Cloudinary URL resized on the fly (and served as WebP/AVIF where the
 * browser takes it). Other URLs come back unchanged.
 */
export function photoUrl(
  secureUrl: string,
  size: { w: number; h?: number; crop?: "fill" | "limit" },
): string {
  const at = secureUrl.indexOf(UPLOAD);
  if (at === -1 || !secureUrl.includes("res.cloudinary.com")) return secureUrl;

  const crop = size.crop ?? (size.h ? "fill" : "limit");
  const parts = [
    `c_${crop}`,
    `w_${size.w}`,
    size.h ? `h_${size.h}` : null,
    crop === "fill" ? "g_auto" : null,
    "q_auto",
    "f_auto",
  ].filter(Boolean);

  return `${secureUrl.slice(0, at + UPLOAD.length)}${parts.join(",")}/${secureUrl.slice(at + UPLOAD.length)}`;
}

const MAX_EDGE = 2560;

/**
 * Re-encodes a large photo at most 2560px on its long edge, so uploads from
 * a phone are a couple of MB rather than 10. Files the browser can't decode
 * (HEIC in most browsers) or that are already small go up as they are.
 */
export async function shrinkPhoto(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/") || file.size < 1_500_000) return file;

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));

    if (scale === 1 && file.size < 4_000_000) {
      bitmap.close();
      return file;
    }

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.86),
    );

    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file;
  }
}

/** Photos and phone videos the API accepts. */
export const ACCEPT = "image/jpeg,image/png,image/webp,image/heic,image/heif,video/mp4,video/quicktime";

export const isAccepted = (file: File) =>
  /^(image\/(jpeg|png|webp|heic|heif)|video\/(mp4|quicktime))$/.test(file.type) ||
  /\.(heic|heif)$/i.test(file.name);
