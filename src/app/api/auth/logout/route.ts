import { NextResponse } from "next/server";
import { clearCreatorSessionCookie } from "@/lib/creator-auth";

export const dynamic = "force-dynamic";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  clearCreatorSessionCookie(response);
  return response;
}
