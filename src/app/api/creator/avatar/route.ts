import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb, isDatabaseConfigured } from "@/db";
import { creators } from "@/db/schema";
import { getCurrentCreator } from "@/lib/creator-auth";
import {
  deleteCreatorMediaByUrl,
  getExtensionForMime,
  isSupabaseStorageConfigured,
  uploadCreatorMedia,
} from "@/lib/supabase-storage";

export const dynamic = "force-dynamic";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB safety cap

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured." },
      { status: 503 }
    );
  }

  if (!isSupabaseStorageConfigured()) {
    return NextResponse.json(
      {
        error:
          "Image uploads aren't configured yet. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to .env.",
        code: "STORAGE_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  const creator = await getCurrentCreator();
  if (!creator) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid upload request." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No image file provided." }, { status: 400 });
  }

  if (!getExtensionForMime(file.type)) {
    return NextResponse.json(
      { error: "Only PNG, JPG, and WebP images are allowed." },
      { status: 400 }
    );
  }

  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: "Profile picture must be 5 MB or smaller." },
      { status: 400 }
    );
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const publicUrl = await uploadCreatorMedia({
      folder: "avatars",
      creatorId: creator.id,
      buffer,
      contentType: file.type,
    });

    const previousUrl = creator.avatarUrl;
    const db = getDb();
    await db
      .update(creators)
      .set({
        avatarUrl: publicUrl,
        avatarSource: "upload",
        updatedAt: new Date(),
      })
      .where(eq(creators.id, creator.id));

    // Best-effort cleanup of previous uploaded avatar (ignores external OAuth URLs)
    if (previousUrl && previousUrl !== publicUrl) {
      await deleteCreatorMediaByUrl(previousUrl);
    }

    return NextResponse.json({
      ok: true,
      avatarUrl: publicUrl,
      avatarSource: "upload",
    });
  } catch (error) {
    console.error("[api/creator/avatar] Upload failed:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Could not upload profile picture.",
      },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured." },
      { status: 503 }
    );
  }

  const creator = await getCurrentCreator();
  if (!creator) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  try {
    const previousUrl = creator.avatarUrl;
    const db = getDb();
    await db
      .update(creators)
      .set({
        avatarUrl: null,
        avatarSource: "default",
        updatedAt: new Date(),
      })
      .where(eq(creators.id, creator.id));

    await deleteCreatorMediaByUrl(previousUrl);

    return NextResponse.json({
      ok: true,
      avatarUrl: null,
      avatarSource: "default",
    });
  } catch (error) {
    console.error("[api/creator/avatar] DELETE failed:", error);
    return NextResponse.json(
      { error: "Could not remove profile picture." },
      { status: 500 }
    );
  }
}
