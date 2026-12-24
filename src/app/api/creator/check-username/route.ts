import { NextResponse } from "next/server";
import { RESERVED_USERNAMES } from "@/config/site";
import { isDatabaseConfigured } from "@/db";
import { getCurrentCreator } from "@/lib/creator-auth";
import { isUsernameAvailable } from "@/lib/creators-service";
import { usernameSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const raw = searchParams.get("u") ?? "";
  const normalized = raw.trim().toLowerCase();

  const parsed = usernameSchema.safeParse(normalized);
  if (!parsed.success) {
    const message =
      parsed.error.issues[0]?.message ||
      (RESERVED_USERNAMES.has(normalized)
        ? "That username is reserved."
        : "Invalid username");
    return NextResponse.json({
      available: false,
      username: normalized,
      reason: message,
    });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({
      available: true,
      username: parsed.data,
      note: "Database not connected yet; availability will be confirmed when you save.",
    });
  }

  try {
    const current = await getCurrentCreator();
    const available = await isUsernameAvailable(parsed.data, current?.id);
    return NextResponse.json({
      available,
      username: parsed.data,
      reason: available ? undefined : "Already taken. Try another one!",
    });
  } catch (error) {
    console.error("[check-username] Error:", error);
    return NextResponse.json(
      { error: "Unable to check username availability." },
      { status: 500 }
    );
  }
}
