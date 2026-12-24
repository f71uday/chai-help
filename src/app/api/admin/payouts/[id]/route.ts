import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/db";
import { payouts } from "@/db/schema";
import { isAdminAuthenticated } from "@/lib/auth";
import { toPayoutRecord } from "@/lib/creators-service";

export const dynamic = "force-dynamic";

const uuidSchema = z.string().uuid();
const patchSchema = z.object({
  status: z.enum(["pending", "paid"]),
  reference: z.string().trim().max(120).optional(),
  note: z.string().trim().max(240).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured." },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid payout ID." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payout update payload." },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const [updated] = await db
      .update(payouts)
      .set({
        status: parsed.data.status,
        paidAt: parsed.data.status === "paid" ? new Date() : null,
        ...(parsed.data.reference !== undefined
          ? { reference: parsed.data.reference || null }
          : {}),
        ...(parsed.data.note !== undefined ? { note: parsed.data.note || null } : {}),
      })
      .where(eq(payouts.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Payout not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true, payout: toPayoutRecord(updated) });
  } catch (error) {
    console.error("[api/admin/payouts/[id]] PATCH failed:", error);
    return NextResponse.json(
      { error: "Could not update payout." },
      { status: 500 }
    );
  }
}
