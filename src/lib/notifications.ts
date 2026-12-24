import type { Tip } from "@/db/schema";
import { siteConfig } from "@/config/site";
import { formatMoney } from "@/lib/format";

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function escapeDiscordMarkdown(text: string): string {
  // Prevent @everyone/@here pings and escape basic markdown control characters
  return text
    .replaceAll("@everyone", "@\u200beveryone")
    .replaceAll("@here", "@\u200bhere")
    .replace(/([\\*_`~|>\[\]()])/g, "\\$1");
}

function escapeTelegramMarkdownV2(text: string): string {
  return text.replace(/([_*\[\]()~`>#+\-=|{}.!\\])/g, "\\$1");
}

function isValidCurrency(value: string): value is "INR" | "USD" {
  return value === "INR" || value === "USD";
}

function buildTipSummary(tip: Tip) {
  const displayCurrency: "INR" | "USD" = isValidCurrency(tip.displayCurrency)
    ? tip.displayCurrency
    : "INR";
  const chargeCurrency: "INR" | "USD" = isValidCurrency(tip.currency)
    ? tip.currency
    : "INR";

  const displayFormatted = formatMoney(tip.displayAmount, displayCurrency);
  const chargeFormatted = formatMoney(tip.amount, chargeCurrency);
  const converted = displayCurrency !== chargeCurrency;

  const amountLine = converted
    ? `${displayFormatted} (charged ${chargeFormatted})`
    : chargeFormatted;

  const unitLabel =
    tip.units && tip.units > 0
      ? tip.units === 1
        ? `1 ${siteConfig.unit.singular}`
        : `${tip.units} ${siteConfig.unit.plural}`
      : "Custom amount";

  const supporterName = tip.supporterName?.trim() || "Anonymous";
  const supporterEmail = tip.supporterEmail?.trim() || null;
  const message = tip.message?.trim() || null;
  const paymentRef = tip.razorpayPaymentId || tip.razorpayOrderId;
  const method = tip.paymentMethod ? tip.paymentMethod.toUpperCase() : "Razorpay";

  return {
    amountLine,
    unitLabel,
    supporterName,
    supporterEmail,
    message,
    paymentRef,
    method,
    isPrivate: tip.isPrivate,
  };
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 8000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function sendDiscordNotification(tip: Tip): Promise<void> {
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL?.trim();
  if (!webhookUrl) return;

  const s = buildTipSummary(tip);
  const lines = [
    `**New tip on ${escapeDiscordMarkdown(siteConfig.name)}**`,
    `**Amount:** ${escapeDiscordMarkdown(s.amountLine)} (${escapeDiscordMarkdown(s.unitLabel)})`,
    `**From:** ${escapeDiscordMarkdown(s.supporterName)}${
      s.supporterEmail ? ` \\(${escapeDiscordMarkdown(s.supporterEmail)}\\)` : ""
    }`,
    `**Method:** ${escapeDiscordMarkdown(s.method)}`,
    `**Ref:** \`${s.paymentRef.replaceAll("`", "")}\``,
  ];

  if (s.message) {
    const label = s.isPrivate ? "Private message" : "Message";
    lines.push(`**${label}:** ${escapeDiscordMarkdown(s.message)}`);
  }

  const res = await fetchWithTimeout(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      content: lines.join("\n"),
      allowed_mentions: { parse: [] },
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Discord webhook failed (${res.status}): ${body.slice(0, 200)}`);
  }
}

async function sendTelegramNotification(tip: Tip): Promise<void> {
  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  if (!botToken || !chatId) return;

  const s = buildTipSummary(tip);
  const lines = [
    `*New tip on ${escapeTelegramMarkdownV2(siteConfig.name)}*`,
    `*Amount:* ${escapeTelegramMarkdownV2(s.amountLine)} \\(${escapeTelegramMarkdownV2(s.unitLabel)}\\)`,
    `*From:* ${escapeTelegramMarkdownV2(s.supporterName)}${
      s.supporterEmail
        ? ` \\(${escapeTelegramMarkdownV2(s.supporterEmail)}\\)`
        : ""
    }`,
    `*Method:* ${escapeTelegramMarkdownV2(s.method)}`,
    `*Ref:* \`${escapeTelegramMarkdownV2(s.paymentRef)}\``,
  ];

  if (s.message) {
    const label = s.isPrivate ? "Private message" : "Message";
    lines.push(`*${label}:* ${escapeTelegramMarkdownV2(s.message)}`);
  }

  const res = await fetchWithTimeout(
    `https://api.telegram.org/bot${encodeURIComponent(botToken)}/sendMessage`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: lines.join("\n"),
        parse_mode: "MarkdownV2",
        disable_web_page_preview: true,
      }),
    }
  );

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Telegram API failed (${res.status}): ${body.slice(0, 200)}`);
  }
}

async function sendResendEmailNotification(tip: Tip): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.NOTIFICATION_FROM_EMAIL?.trim();
  const to = process.env.NOTIFICATION_TO_EMAIL?.trim();
  if (!apiKey || !from || !to) return;

  const s = buildTipSummary(tip);
  const subject = `[${siteConfig.name}] New tip: ${s.amountLine} from ${s.supporterName}`;

  const textLines = [
    `New tip received on ${siteConfig.name}`,
    "",
    `Amount: ${s.amountLine} (${s.unitLabel})`,
    `From: ${s.supporterName}${s.supporterEmail ? ` <${s.supporterEmail}>` : ""}`,
    `Method: ${s.method}`,
    `Reference: ${s.paymentRef}`,
  ];
  if (s.message) {
    textLines.push(`${s.isPrivate ? "Private message" : "Message"}: ${s.message}`);
  }

  const messageHtml = s.message
    ? `<p style="margin:12px 0 0;padding:12px;background:#faf7f2;border:1px solid #e7e0d5;border-radius:8px;white-space:pre-wrap;"><strong>${
        s.isPrivate ? "Private message:" : "Message:"
      }</strong><br/>${escapeHtml(s.message)}</p>`
    : "";

  const html = `<!doctype html>
<html>
  <body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#1c1917;line-height:1.5;max-width:560px;margin:0 auto;padding:24px;">
    <h2 style="margin:0 0 12px;font-size:18px;">New tip on ${escapeHtml(siteConfig.name)}</h2>
    <table style="width:100%;border-collapse:collapse;font-size:14px;">
      <tr><td style="padding:4px 0;color:#57534e;width:110px;">Amount</td><td style="padding:4px 0;"><strong>${escapeHtml(s.amountLine)}</strong> (${escapeHtml(s.unitLabel)})</td></tr>
      <tr><td style="padding:4px 0;color:#57534e;">From</td><td style="padding:4px 0;">${escapeHtml(s.supporterName)}${s.supporterEmail ? ` &lt;${escapeHtml(s.supporterEmail)}&gt;` : ""}</td></tr>
      <tr><td style="padding:4px 0;color:#57534e;">Method</td><td style="padding:4px 0;">${escapeHtml(s.method)}</td></tr>
      <tr><td style="padding:4px 0;color:#57534e;">Reference</td><td style="padding:4px 0;font-family:monospace;">${escapeHtml(s.paymentRef)}</td></tr>
    </table>
    ${messageHtml}
  </body>
</html>`;

  const recipients = to
    .split(",")
    .map((addr) => addr.trim())
    .filter(Boolean);

  if (recipients.length === 0) return;

  const res = await fetchWithTimeout("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: recipients,
      subject,
      text: textLines.join("\n"),
      html,
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Resend API failed (${res.status}): ${body.slice(0, 200)}`);
  }
}

export async function notifyNewTip(tip: Tip): Promise<void> {
  const results = await Promise.allSettled([
    sendDiscordNotification(tip),
    sendTelegramNotification(tip),
    sendResendEmailNotification(tip),
  ]);

  const channels = ["discord", "telegram", "resend"];
  results.forEach((result, index) => {
    if (result.status === "rejected") {
      console.error(`[notifications] ${channels[index]} failed:`, result.reason);
    }
  });
}
