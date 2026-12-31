import { env } from "../../config/env.js";
import { AppError, BadRequestError } from "../../shared/errors/AppError.js";

export const ALLOWED_AVATAR_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const MAX_AVATAR_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

interface ImageBBResponse {
  success?: boolean;
  data?: {
    url?: string;
    display_url?: string;
  };
  error?: {
    message?: string;
  };
}

/**
 * Proxies avatar uploads to ImageBB so IMAGEBB_API_KEY stays strictly server-side.
 */
export async function uploadAvatarToImageBB(file: Express.Multer.File): Promise<{
  url: string;
}> {
  if (!env.IMAGEBB_API_KEY) {
    throw new AppError(
      501,
      "IMAGEBB_NOT_CONFIGURED",
      "Image upload is not configured yet. Set IMAGEBB_API_KEY on the server."
    );
  }

  if (
    !ALLOWED_AVATAR_MIME_TYPES.includes(
      file.mimetype as (typeof ALLOWED_AVATAR_MIME_TYPES)[number]
    )
  ) {
    throw new BadRequestError("Only JPEG, PNG, and WebP images are allowed.");
  }

  if (file.size > MAX_AVATAR_SIZE_BYTES) {
    throw new BadRequestError("Avatar image must be 2 MB or smaller.");
  }

  const formData = new FormData();
  formData.append("image", file.buffer.toString("base64"));

  const endpoint = `https://api.imgbb.com/1/upload?key=${encodeURIComponent(
    env.IMAGEBB_API_KEY
  )}`;

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      body: formData,
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new AppError(
      502,
      "IMAGEBB_UPLOAD_FAILED",
      "Could not reach ImageBB upload service. Please try again."
    );
  }

  const payload = (await response.json().catch(() => null)) as ImageBBResponse | null;
  const uploadedUrl = payload?.data?.display_url ?? payload?.data?.url;

  if (!response.ok || !payload?.success || !uploadedUrl) {
    throw new AppError(
      502,
      "IMAGEBB_UPLOAD_FAILED",
      payload?.error?.message ?? "ImageBB rejected the uploaded image."
    );
  }

  return { url: uploadedUrl };
}
