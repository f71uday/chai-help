import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getAdminTipsAndStats } from "@/lib/tips-service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const q = searchParams.get("q");

  try {
    const data = await getAdminTipsAndStats({ status, q });
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("[api/admin/tips] Failed to load tips:", error);
    return NextResponse.json(
      { error: "Unable to load tips right now." },
      { status: 500 }
    );
  }
}
