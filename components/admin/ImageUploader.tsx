"use client";

import { useRef, useState, type DragEvent } from "react";
import { getUploadSignature } from "@/lib/admin/actions/uploads";
import { cn } from "@/lib/cn";

export interface UploadedImage {
  url: string;
  publicId: string;
}

const ACCEPT = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const MAX_BYTES = 15 * 1024 * 1024;

/** Drag & drop (or pick) several images; each goes straight to Cloudinary with a signed request. */
export function ImageUploader({
  kind,
  slug,
  multiple = true,
  onUploaded,
  disabled,
}: {
  kind: "product" | "category";
  slug: string;
  multiple?: boolean;
  onUploaded: (images: UploadedImage[]) => void;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function upload(files: File[]) {
    setError(null);
    const valid = files.filter((f) => ACCEPT.includes(f.type) && f.size <= MAX_BYTES);
    if (valid.length < files.length) setError("Някои файлове бяха пропуснати: само JPG, PNG, WebP или AVIF до 15 MB.");
    if (valid.length === 0) return;

    const signature = await getUploadSignature(kind, slug);
    if (!signature) {
      setError("Cloudinary не е настроен (CLOUDINARY_URL и NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME).");
      return;
    }

    setProgress({ done: 0, total: valid.length });
    const uploaded: UploadedImage[] = [];
    for (const file of valid) {
      const body = new FormData();
      body.append("file", file);
      body.append("api_key", signature.apiKey);
      body.append("timestamp", String(signature.timestamp));
      body.append("signature", signature.signature);
      body.append("folder", signature.folder);
      try {
        const res = await fetch(`https://api.cloudinary.com/v1_1/${signature.cloudName}/image/upload`, { method: "POST", body });
        const json = (await res.json()) as { secure_url?: string; public_id?: string; error?: { message: string } };
        if (!res.ok || !json.secure_url || !json.public_id) throw new Error(json.error?.message ?? "upload failed");
        uploaded.push({ url: json.secure_url, publicId: json.public_id });
      } catch {
        setError(`„${file.name}“ не можа да бъде качен.`);
      }
      setProgress((p) => (p ? { ...p, done: p.done + 1 } : p));
    }
    setProgress(null);
    if (uploaded.length) onUploaded(uploaded);
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (!disabled && !progress) void upload([...e.dataTransfer.files].slice(0, multiple ? 20 : 1));
  };

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          "flex min-h-32 flex-col items-center justify-center gap-2 border border-dashed px-6 py-8 text-center transition-colors",
          dragging ? "border-plum-800 bg-cream-100" : "border-line bg-cream-50",
        )}
      >
        {progress ? (
          <p role="status" className="text-ink-soft">
            Качване {progress.done + 1 > progress.total ? progress.total : progress.done + 1} от {progress.total}…
          </p>
        ) : (
          <>
            <p className="text-[0.9375rem] text-ink">
              Пусни {multiple ? "снимките" : "снимката"} тук или{" "}
              <button
                type="button"
                disabled={disabled}
                onClick={() => inputRef.current?.click()}
                className="text-plum-800 underline underline-offset-4 disabled:opacity-50"
              >
                избери от устройството
              </button>
            </p>
            <p className="text-[0.8125rem] text-ink-soft">JPG, PNG, WebP · до 15 MB · най-добре 1600 px и нагоре, 4:5</p>
          </>
        )}
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT.join(",")}
          multiple={multiple}
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            void upload([...(e.target.files ?? [])]);
            e.target.value = "";
          }}
        />
      </div>
      {error && <p className="mt-2 text-[0.8125rem] text-danger">{error}</p>}
    </div>
  );
}
