import { NextResponse } from "next/server";
import { getPublicCreatorByUsername } from "@/lib/creators-service";
import { getPublicTipsAndStats } from "@/lib/tips-service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const username = searchParams.get("username")?.trim().toLowerCase();

  try {
    if (username) {
      const creator = await getPublicCreatorByUsername(username);
      if (!creator) {
        return NextResponse.json({ error: "Creator not found." }, { status: 404 });
      }
      const data = await getPublicTipsAndStats(50, creator.id);
      return NextResponse.json(data, {
        headers: { "Cache-Control": "no-store" },
      });
    }

    const data = await getPublicTipsAndStats();
    return NextResponse.json(data, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("[api/tips] Failed to load public tips:", error);
    return NextResponse.json(
      { error: "Unable to load supporter wall right now." },
      { status: 500 }
    );
  }
}
