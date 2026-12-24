import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/db";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  getAllCreatorsForAdmin,
  recordCreatorPayout,
} from "@/lib/creators-service";
import { adminPayoutCreateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const data = await getAllCreatorsForAdmin();
    return NextResponse.json(
      {
        ...data,
        databaseConfigured: isDatabaseConfigured(),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("[api/admin/payouts] GET failed:", error);
    return NextResponse.json(
      { error: "Unable to load creator ledger right now." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = adminPayoutCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || "Invalid payout request.",
      },
      { status: 400 }
    );
  }

  try {
    const payout = await recordCreatorPayout(parsed.data);
    return NextResponse.json({ ok: true, payout });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not record payout.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
