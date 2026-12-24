/**
 * Lightweight Supabase Storage REST client (zero extra SDK dependencies).
 * Uses SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY server-side only.
 */

export const MEDIA_BUCKET = "creator-media";
const ALLOWED_MIME_EXT: Record<string, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
};

let ensuredBucket = false;

function getSupabaseConfig(): { url: string; serviceKey: string } | null {
  const url =
    process.env.SUPABASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
    "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
  if (!url || !serviceKey) return null;
  return { url: url.replace(/\/+$/, ""), serviceKey };
}

export function isSupabaseStorageConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

export function getExtensionForMime(mime: string): string | null {
  return ALLOWED_MIME_EXT[mime.toLowerCase()] ?? null;
}

async function ensurePublicBucket(url: string, serviceKey: string): Promise<void> {
  if (ensuredBucket) return;

  const checkRes = await fetch(`${url}/storage/v1/bucket/${MEDIA_BUCKET}`, {
    headers: {
      Authorization: `Bearer ${serviceKey}`,
      apikey: serviceKey,
    },
  });

  if (checkRes.ok) {
    ensuredBucket = true;
    return;
  }

  // Create public bucket if it does not exist yet
  const createRes = await fetch(`${url}/storage/v1/bucket`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${serviceKey}`,
      apikey: serviceKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      id: MEDIA_BUCKET,
      name: MEDIA_BUCKET,
      public: true,
      file_size_limit: 10 * 1024 * 1024,
      allowed_mime_types: Object.keys(ALLOWED_MIME_EXT),
    }),
  });

  if (!createRes.ok) {
    const body = await createRes.text().catch(() => "");
    // Ignore "already exists" race conditions
    if (!body.toLowerCase().includes("already exists") && createRes.status !== 409) {
      throw new Error(
        `Could not create Supabase Storage bucket "${MEDIA_BUCKET}" (${createRes.status}): ${body.slice(0, 200)}`
      );
    }
  }

  ensuredBucket = true;
}

/**
 * Extracts the bucket-relative object path from one of our public Supabase Storage URLs.
 * Returns null for external URLs (like Google/GitHub avatars) so we never try to delete them.
 */
export function extractStoragePathFromPublicUrl(
  publicUrl: string | null | undefined
): string | null {
  if (!publicUrl) return null;
  const marker = `/storage/v1/object/public/${MEDIA_BUCKET}/`;
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  return publicUrl.slice(idx + marker.length).split("?")[0] || null;
}

export async function uploadCreatorMedia(input: {
  folder: "avatars" | "banners";
  creatorId: string;
  buffer: Buffer;
  contentType: string;
}): Promise<string> {
  const cfg = getSupabaseConfig();
  if (!cfg) {
    throw new Error(
      "Supabase Storage is not configured. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to .env."
    );
  }

  const ext = getExtensionForMime(input.contentType);
  if (!ext) {
    throw new Error("Only PNG, JPG, and WebP images are supported.");
  }

  await ensurePublicBucket(cfg.url, cfg.serviceKey);

  const objectPath = `${input.folder}/${input.creatorId}/${Date.now()}.${ext}`;
  const uploadRes = await fetch(
    `${cfg.url}/storage/v1/object/${MEDIA_BUCKET}/${objectPath}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.serviceKey}`,
        apikey: cfg.serviceKey,
        "Content-Type": input.contentType,
        "x-upsert": "true",
        "cache-control": "public, max-age=31536000, immutable",
      },
      body: new Uint8Array(input.buffer),
    }
  );

  if (!uploadRes.ok) {
    const body = await uploadRes.text().catch(() => "");
    throw new Error(
      `Upload to Supabase Storage failed (${uploadRes.status}): ${body.slice(0, 200)}`
    );
  }

  return `${cfg.url}/storage/v1/object/public/${MEDIA_BUCKET}/${objectPath}`;
}

/**
 * Best-effort deletion of a previous Supabase Storage object.
 */
export async function deleteCreatorMediaByUrl(
  publicUrl: string | null | undefined
): Promise<void> {
  const cfg = getSupabaseConfig();
  const objectPath = extractStoragePathFromPublicUrl(publicUrl);
  if (!cfg || !objectPath) return;

  try {
    await fetch(`${cfg.url}/storage/v1/object/${MEDIA_BUCKET}/${objectPath}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${cfg.serviceKey}`,
        apikey: cfg.serviceKey,
      },
    });
  } catch (error) {
    console.warn("[supabase-storage] Failed to delete old object:", error);
  }
}
