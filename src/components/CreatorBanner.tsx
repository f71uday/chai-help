"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { resizeImageToBlob } from "@/lib/image-resize";

const MAX_INPUT_BYTES = 10 * 1024 * 1024; // 10 MB raw input limit

interface CreatorBannerProps {
  coverUrl?: string | null;
  coverColor?: string;
  heightClass?: string;
  editable?: boolean;
  onChange?: (nextCoverUrl: string | null) => void;
}

export function CreatorBanner({
  coverUrl: initialCoverUrl,
  coverColor = "#D4A373",
  heightClass = "h-36 sm:h-48",
  editable = false,
  onChange,
}: CreatorBannerProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [coverUrl, setCoverUrl] = useState<string | null>(initialCoverUrl ?? null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<"upload" | "remove" | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setCoverUrl(initialCoverUrl ?? null);
    setFailed(false);
  }, [initialCoverUrl]);

  const showImage = Boolean(coverUrl) && !failed;

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setError(null);

    if (!/^image\/(png|jpeg|webp)$/i.test(file.type)) {
      setError("Use a PNG, JPG, or WebP image.");
      return;
    }

    if (file.size > MAX_INPUT_BYTES) {
      setError("Banner must be 10 MB or smaller.");
      return;
    }

    setBusy("upload");
    try {
      const blob = await resizeImageToBlob(file, {
        targetWidth: 1600,
        targetHeight: 400,
        quality: 0.84,
      });

      const ext = blob.type === "image/webp" ? "webp" : "jpg";
      const formData = new FormData();
      formData.append("file", new File([blob], `banner.${ext}`, { type: blob.type }));

      const res = await fetch("/api/creator/banner", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json().catch(() => ({}))) as {
        coverUrl?: string;
        error?: string;
      };

      if (!res.ok || !data.coverUrl) {
        setError(data.error || "Could not upload banner.");
        return;
      }

      setCoverUrl(data.coverUrl);
      setFailed(false);
      onChange?.(data.coverUrl);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not process banner.");
    } finally {
      setBusy(null);
    }
  }

  async function handleRemove() {
    setError(null);
    setBusy("remove");
    try {
      const res = await fetch("/api/creator/banner", { method: "DELETE" });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Could not remove banner.");
        return;
      }
      setCoverUrl(null);
      setFailed(false);
      onChange?.(null);
      router.refresh();
    } catch {
      setError("Network error while removing banner.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div
      className={`relative z-0 w-full overflow-hidden ${heightClass}`}
      style={{ backgroundColor: coverColor || "#D4A373" }}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={coverUrl!}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : null}

      {editable ? (
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="absolute bottom-3 right-4 flex flex-col items-end gap-1.5 sm:bottom-4 sm:right-6">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#14100D]/75 px-3.5 py-1.5 text-xs font-bold text-[#FFFFFF] backdrop-blur-sm transition-colors hover:bg-[#14100D]/90 disabled:opacity-60"
              >
                {busy === "upload" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {showImage ? "Change banner" : "Upload banner"}
              </button>

              {showImage ? (
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={handleRemove}
                  aria-label="Remove banner"
                  className="inline-flex items-center justify-center rounded-full bg-[#14100D]/75 p-1.5 text-[#FFFFFF] backdrop-blur-sm transition-colors hover:bg-red-600/90 disabled:opacity-60"
                >
                  {busy === "remove" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              ) : null}
            </div>

            {error ? (
              <p
                role="alert"
                className="max-w-xs rounded-xl bg-[#14100D]/85 px-3 py-1.5 text-right text-[11px] font-semibold text-red-200 backdrop-blur-sm"
              >
                {error}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
