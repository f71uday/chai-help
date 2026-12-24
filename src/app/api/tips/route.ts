import { NextResponse } from "next/server";
import { getPublicTipsAndStats } from "@/lib/tips-service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getPublicTipsAndStats();
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("[api/tips] Failed to load public tips:", error);
    return NextResponse.json(
      { error: "Unable to load supporter wall right now." },
      { status: 500 }
    );
  }
}
