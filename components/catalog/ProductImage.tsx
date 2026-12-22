"use client";

import Image, { type ImageLoaderProps, type ImageProps } from "next/image";
import { cloudinaryUrl } from "@/lib/image-widths";

const CLOUD = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;

function cloudinaryLoader(publicId: string) {
  return ({ width, quality }: ImageLoaderProps) =>
    cloudinaryUrl(CLOUD!, publicId, width, quality ?? "auto");
}

/**
 * Product photography. Cloudinary assets are resized by Cloudinary itself;
 * anything else (the old shop's images before import) goes through next/image.
 */
export function ProductImage({
  image,
  ...props
}: Omit<ImageProps, "src" | "loader" | "alt"> & {
  image: { url: string; publicId: string | null; alt: string };
}) {
  const useCloudinary = Boolean(image.publicId && CLOUD);
  return (
    <Image
      {...props}
      src={useCloudinary ? image.publicId! : image.url}
      loader={useCloudinary ? cloudinaryLoader(image.publicId!) : undefined}
      alt={image.alt}
    />
  );
}
