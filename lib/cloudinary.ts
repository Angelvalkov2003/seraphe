import "server-only";

import { v2 as cloudinary } from "cloudinary";
import { env, isConfigured } from "@/lib/env";

export interface UploadSignature {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
}

function configured() {
  cloudinary.config({ secure: true }); // reads CLOUDINARY_URL
  return cloudinary;
}

/**
 * Signed direct upload: the browser sends the file straight to Cloudinary (no size limit on
 * our functions), but only with a short-lived signature for one folder. The secret never leaves.
 */
export function signUpload(folder: string): UploadSignature | null {
  if (!isConfigured.cloudinary()) return null;
  const c = configured();
  const { api_key, api_secret } = c.config();
  if (!api_key || !api_secret) return null;
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = c.utils.api_sign_request({ folder, timestamp }, api_secret);
  return { cloudName: env.cloudinaryCloudName!, apiKey: api_key, timestamp, signature, folder };
}

export async function destroyImage(publicId: string): Promise<void> {
  if (!isConfigured.cloudinary()) return;
  await configured().uploader.destroy(publicId).catch((e: unknown) => console.error("[cloudinary] destroy failed", e));
}
