/**
 * Client-side center-crop + resize helper producing a compact WebP/JPEG Blob
 * ready to upload to Supabase Storage via multipart/form-data.
 */
export async function resizeImageToBlob(
  file: File,
  options: {
    targetWidth: number;
    targetHeight: number;
    quality?: number;
  }
): Promise<Blob> {
  const { targetWidth, targetHeight, quality = 0.85 } = options;
  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not read this image file."));
      el.src = objectUrl;
    });

    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    const targetRatio = targetWidth / targetHeight;
    const srcRatio = srcW / srcH;

    // Center-crop source rectangle to match target aspect ratio
    let sx = 0;
    let sy = 0;
    let sw = srcW;
    let sh = srcH;

    if (srcRatio > targetRatio) {
      sw = Math.round(srcH * targetRatio);
      sx = Math.round((srcW - sw) / 2);
    } else if (srcRatio < targetRatio) {
      sh = Math.round(srcW / targetRatio);
      sy = Math.round((srcH - sh) / 2);
    }

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Your browser does not support image resizing.");
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetWidth, targetHeight);

    const toBlob = (mime: string, q: number) =>
      new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, q));

    // Prefer WebP for tiny file size & crisp sharpness, fall back to JPEG
    let blob = await toBlob("image/webp", quality);
    if (!blob || blob.type !== "image/webp") {
      blob = await toBlob("image/jpeg", quality);
    }
    if (!blob) {
      throw new Error("Could not compress this image.");
    }

    return blob;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
