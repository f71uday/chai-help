import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/db";
import { tips } from "@/db/schema";
import { isAdminAuthenticated } from "@/lib/auth";
import { toAdminTip } from "@/lib/tips-service";
import { adminTipPatchSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

const uuidSchema = z.string().uuid();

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
    return NextResponse.json({ error: "Invalid tip ID." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = adminTipPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid update payload.",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const patch: { isHidden?: boolean; isPrivate?: boolean } = {};
  if (typeof parsed.data.isHidden === "boolean") {
    patch.isHidden = parsed.data.isHidden;
  }
  if (typeof parsed.data.isPrivate === "boolean") {
    patch.isPrivate = parsed.data.isPrivate;
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json(
      { error: "Provide isHidden or isPrivate to update." },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const [updated] = await db
      .update(tips)
      .set(patch)
      .where(eq(tips.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Tip not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true, tip: toAdminTip(updated) });
  } catch (error) {
    console.error("[api/admin/tips/[id]] PATCH failed:", error);
    return NextResponse.json(
      { error: "Failed to update tip." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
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
    return NextResponse.json({ error: "Invalid tip ID." }, { status: 400 });
  }

  try {
    const db = getDb();
    const [deleted] = await db
      .delete(tips)
      .where(eq(tips.id, id))
      .returning({ id: tips.id });

    if (!deleted) {
      return NextResponse.json({ error: "Tip not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true, id: deleted.id });
  } catch (error) {
    console.error("[api/admin/tips/[id]] DELETE failed:", error);
    return NextResponse.json(
      { error: "Failed to delete tip." },
      { status: 500 }
    );
  }
}
