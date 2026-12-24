"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2, Upload } from "lucide-react";
import { resizeImageToBlob } from "@/lib/image-resize";

const MAX_INPUT_BYTES = 10 * 1024 * 1024; // 10 MB raw input limit

interface BannerUploaderProps {
  coverUrl: string | null;
  coverColor: string;
  onChange: (nextCoverUrl: string | null) => void;
}

export function BannerUploader({
  coverUrl,
  coverColor,
  onChange,
}: BannerUploaderProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<"upload" | "remove" | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setFailed(false);
  }, [coverUrl]);

  const showImage = Boolean(coverUrl) && !failed;

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setError(null);

    if (!/^image\/(png|jpeg|webp)$/i.test(file.type)) {
      setError("Please select a PNG, JPG, or WebP image.");
      return;
    }

    if (file.size > MAX_INPUT_BYTES) {
      setError("Banner image must be 10 MB or smaller.");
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
        setError(data.error || "Could not upload banner image.");
        return;
      }

      onChange(data.coverUrl);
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
        setError(data.error || "Could not remove banner image.");
        return;
      }
      onChange(null);
      router.refresh();
    } catch {
      setError("Network error while removing banner.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-2.5">
      <div
        className="relative h-24 w-full overflow-hidden rounded-2xl border border-[#EDE0CE] dark:border-[#332920]"
        style={{ backgroundColor: coverColor || "#D4A373" }}
      >
        {showImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverUrl!}
            alt="Page banner preview"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />

        <button
          type="button"
          disabled={busy !== null}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#FBF5EC] px-3.5 py-2 text-xs font-bold text-[#222222] ring-1 ring-inset ring-[#EDE0CE] transition-colors hover:bg-[#F3E8D8] disabled:opacity-60 dark:bg-[#14100D] dark:text-[#F5F4F0] dark:ring-[#332920]"
        >
          {busy === "upload" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {showImage ? "Change banner" : "Upload banner"}
        </button>

        {showImage ? (
          <button
            type="button"
            disabled={busy !== null}
            onClick={handleRemove}
            className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-semibold text-[#666666] transition-colors hover:bg-[#FEF2F2] hover:text-[#991B1B] disabled:opacity-60 dark:text-[#A9A69E] dark:hover:bg-[#2A1515] dark:hover:text-[#FCA5A5]"
          >
            {busy === "remove" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Remove banner
          </button>
        ) : null}
      </div>

      <p className="text-[11px] text-[#888888] dark:text-[#7D7A72]">
        Recommended 1600×400 px (4:1). JPG, PNG, or WebP up to 10 MB.
      </p>

      {error ? (
        <p role="alert" className="text-xs font-semibold text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : null}
    </div>
  );
}
