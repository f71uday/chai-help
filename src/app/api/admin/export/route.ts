import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { sanitizeCsvCell } from "@/lib/format";
import { getAllAdminTipsForExport } from "@/lib/tips-service";

export const dynamic = "force-dynamic";

const CSV_HEADERS = [
  "id",
  "creator_username",
  "status",
  "created_at",
  "paid_at",
  "supporter_name",
  "supporter_email",
  "units",
  "display_currency",
  "display_amount_major",
  "charge_currency",
  "charge_amount_major",
  "platform_fee_major",
  "net_amount_major",
  "payout_id",
  "payment_method",
  "is_private",
  "is_hidden",
  "message",
  "razorpay_order_id",
  "razorpay_payment_id",
];

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const rows = await getAllAdminTipsForExport();
    const lines: string[] = [CSV_HEADERS.map((h) => sanitizeCsvCell(h)).join(",")];

    for (const tip of rows) {
      const cells = [
        tip.id,
        tip.creatorUsername ?? "",
        tip.status,
        tip.createdAt,
        tip.paidAt ?? "",
        tip.supporterName ?? "",
        tip.supporterEmail ?? "",
        tip.units ?? "",
        tip.displayCurrency,
        (tip.displayAmount / 100).toFixed(2),
        tip.currency,
        (tip.amount / 100).toFixed(2),
        (tip.platformFeeMinor / 100).toFixed(2),
        (tip.netAmountMinor / 100).toFixed(2),
        tip.payoutId ?? "",
        tip.paymentMethod ?? "",
        tip.isPrivate ? "true" : "false",
        tip.isHidden ? "true" : "false",
        tip.message ?? "",
        tip.razorpayOrderId,
        tip.razorpayPaymentId ?? "",
      ];

      lines.push(cells.map((value) => sanitizeCsvCell(value)).join(","));
    }

    const csv = `${lines.join("\r\n")}\r\n`;

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="tips-export.csv"',
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("[api/admin/export] Failed to export CSV:", error);
    return NextResponse.json(
      { error: "Unable to export tips right now." },
      { status: 500 }
    );
  }
}
