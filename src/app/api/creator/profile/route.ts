import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb, isDatabaseConfigured } from "@/db";
import { creators, type AvatarSource, type CreatorSocials } from "@/db/schema";
import { getCurrentCreator } from "@/lib/creator-auth";
import {
  getCreatorDashboardData,
  isUsernameAvailable,
} from "@/lib/creators-service";
import { profileUpdateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

function cleanSocials(input?: CreatorSocials): CreatorSocials {
  if (!input) return {};
  const result: CreatorSocials = {};
  if (input.website?.trim()) result.website = input.website.trim();
  if (input.instagram?.trim()) result.instagram = input.instagram.trim();
  if (input.youtube?.trim()) result.youtube = input.youtube.trim();
  if (input.x?.trim()) result.x = input.x.trim();
  if (input.github?.trim()) result.github = input.github.trim();
  return result;
}

export async function GET() {
  const creator = await getCurrentCreator();
  if (!creator) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  const dashboard = await getCreatorDashboardData(creator.id);
  return NextResponse.json({
    creator: {
      id: creator.id,
      email: creator.email,
      username: creator.username,
      displayName: creator.displayName,
      bio: creator.bio ?? "",
      avatarUrl: creator.avatarUrl,
      avatarSource: creator.avatarSource,
      coverUrl: creator.coverUrl,
      coverColor: creator.coverColor,
      unitPriceInr: creator.unitPriceInr,
      socials: creator.socials ?? {},
      payoutUpi: creator.payoutUpi ?? "",
      payoutNotes: creator.payoutNotes ?? "",
      isVerified: creator.isVerified,
    },
    ...dashboard,
  });
}

async function handleSaveProfile(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured yet." },
      { status: 503 }
    );
  }

  const creator = await getCurrentCreator();
  if (!creator) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue =
      parsed.error.issues[0]?.message ?? "Please check your details.";
    return NextResponse.json(
      {
        error: firstIssue,
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const available = await isUsernameAvailable(data.username, creator.id);
  if (!available) {
    return NextResponse.json(
      { error: "That username is already taken. Please pick another one." },
      { status: 409 }
    );
  }

  // Track avatar_source strictly so custom uploads & removals are never overwritten by OAuth
  let avatarUpdate:
    | { avatarUrl: string | null; avatarSource: AvatarSource }
    | undefined;
  if (data.avatarUrl !== undefined) {
    if (data.avatarUrl === null || data.avatarUrl === "") {
      avatarUpdate = { avatarUrl: null, avatarSource: "default" };
    } else if (data.avatarUrl.startsWith("data:image/")) {
      avatarUpdate = { avatarUrl: data.avatarUrl, avatarSource: "upload" };
    } else if (data.avatarUrl !== creator.avatarUrl) {
      avatarUpdate = { avatarUrl: data.avatarUrl, avatarSource: "oauth" };
    }
  }

  try {
    const db = getDb();
    const [updated] = await db
      .update(creators)
      .set({
        username: data.username,
        displayName: data.displayName,
        bio: data.bio?.trim() || null,
        unitPriceInr: data.unitPriceInr,
        coverColor: data.coverColor || creator.coverColor || "#D4A373",
        socials: cleanSocials(data.socials),
        ...(avatarUpdate ?? {}),
        ...(data.payoutUpi !== undefined
          ? { payoutUpi: data.payoutUpi.trim() || null }
          : {}),
        ...(data.payoutNotes !== undefined
          ? { payoutNotes: data.payoutNotes.trim() || null }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(creators.id, creator.id))
      .returning();

    return NextResponse.json({
      ok: true,
      creator: {
        id: updated.id,
        email: updated.email,
        username: updated.username,
        displayName: updated.displayName,
        bio: updated.bio ?? "",
        avatarUrl: updated.avatarUrl,
        avatarSource: updated.avatarSource,
        coverUrl: updated.coverUrl,
        coverColor: updated.coverColor,
        unitPriceInr: updated.unitPriceInr,
        socials: updated.socials ?? {},
        payoutUpi: updated.payoutUpi ?? "",
        payoutNotes: updated.payoutNotes ?? "",
      },
    });
  } catch (error) {
    console.error("[api/creator/profile] Failed to save profile:", error);
    return NextResponse.json(
      { error: "Could not save your profile right now." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  return handleSaveProfile(request);
}

export async function PATCH(request: Request) {
  return handleSaveProfile(request);
}
