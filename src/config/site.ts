export type SupportedCurrency = "INR" | "USD";

/**
 * Edit this file to personalize your chai jar page.
 * All names, handles, links, pricing, and limits live here.
 */
export const siteConfig = {
  name: "Chai for Dev",
  // Replace with your own name
  creatorName: "Aarav Sharma",
  // Replace with your public handle
  handle: "@yourhandle",
  role: "Indie Developer & Open-Source Maintainer",
  // Keep wording framed as voluntary creator support / tips (not donations)
  bio: "Building small, thoughtful open-source tools and writing late-night engineering notes. If my work saved you a few hours, you can send a quick tip for a cup of chai.",
  location: "Bengaluru, India",
  // Replace with your contact email
  email: "hello@example.com",
  unit: {
    singular: "chai",
    plural: "chais",
    emoji: "☕",
    prices: {
      INR: 50,
      USD: 3,
    },
  },
  presetUnits: [1, 3, 5] as const,
  // Limits in major currency units (rupees / dollars)
  limits: {
    INR: { min: 10, max: 50000 },
    USD: { min: 1, max: 500 },
  },
  // Replace with your own social profile URLs
  socials: {
    github: "https://github.com/yourhandle",
    x: "https://x.com/yourhandle",
    website: "https://example.com",
  },
} as const;

/**
 * Returns true only when international USD charging is explicitly enabled
 * on the merchant's Razorpay account via RAZORPAY_ENABLE_USD=true.
 */
export function isUsdEnabled(): boolean {
  return process.env.RAZORPAY_ENABLE_USD === "true";
}

/**
 * Conversion rate used when USD is displayed but charged in INR.
 * Defaults to 85 INR per USD if USD_TO_INR_RATE is unset or invalid.
 */
export function getUsdToInrRate(): number {
  const parsed = Number(process.env.USD_TO_INR_RATE);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 85;
}
