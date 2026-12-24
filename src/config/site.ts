export type SupportedCurrency = "INR" | "USD";

/**
 * Central platform configuration for Buy Me a Chai.
 * Platform identity, fee settings, reserved routes, and showcase previews live here.
 */
export const siteConfig = {
  name: "Buy Me a Chai",
  shortName: "Buy Me a Chai",
  creatorName: "Buy Me a Chai",
  handle: "@buymeachai",
  role: "Creator Support Platform",
  tagline: "Support the people you love to follow.",
  bio: "A simple, friendly way for anyone — creators, writers, artists, teachers, builders, and storytellers — to accept support from their audience.",
  location: "India",
  email: process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || "hello@example.com",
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
  unitPriceLimitsInr: {
    min: 10,
    max: 1000,
  },
  coverColors: [
    { label: "Masala Chai", value: "#D4A373" },
    { label: "Warm Cream", value: "#FDE68A" },
    { label: "Peach", value: "#FED7AA" },
    { label: "Mint", value: "#BBF7D0" },
    { label: "Sky", value: "#BAE6FD" },
    { label: "Lavender", value: "#DDD6FE" },
    { label: "Rose", value: "#FECDD3" },
    { label: "Charcoal", value: "#27272A" },
  ] as const,
  socials: {
    github: "",
    x: "",
    website: "",
  },
} as const;

/**
 * Route names that cannot be claimed as creator usernames.
 */
export const RESERVED_USERNAMES = new Set([
  "admin",
  "api",
  "auth",
  "about",
  "contact",
  "dashboard",
  "explore",
  "favicon.ico",
  "login",
  "logout",
  "onboarding",
  "payouts",
  "privacy",
  "refund",
  "robots.txt",
  "settings",
  "signin",
  "signup",
  "sitemap.xml",
  "support",
  "terms",
  "_next",
]);

export interface ShowcaseCreatorPreview {
  username: string;
  displayName: string;
  category: string;
  bio: string;
  supportersCount: number;
  coverColor: string;
  unitPriceInr: number;
  initials: string;
}

/**
 * Friendly example previews shown on the landing page only when no real creators
 * exist in the database yet. Clearly labeled as examples on the UI.
 */
export const EXAMPLE_CREATORS: ShowcaseCreatorPreview[] = [
  {
    username: "ananya",
    displayName: "Ananya Verma",
    category: "Illustration",
    bio: "Drawing cozy postcards, zines, and comic strips every Sunday morning.",
    supportersCount: 142,
    coverColor: "#FED7AA",
    unitPriceInr: 50,
    initials: "AV",
  },
  {
    username: "kabir",
    displayName: "Kabir Sen",
    category: "Music & Audio",
    bio: "Recording lo-fi acoustic loops and free background music for indie videos.",
    supportersCount: 89,
    coverColor: "#BAE6FD",
    unitPriceInr: 100,
    initials: "KS",
  },
  {
    username: "meera",
    displayName: "Meera Nair",
    category: "Writing",
    bio: "Publishing a weekly newsletter on slow living, books, and mindful recipes.",
    supportersCount: 215,
    coverColor: "#BBF7D0",
    unitPriceInr: 50,
    initials: "MN",
  },
];

/**
 * Returns true only when international USD charging is explicitly enabled
 * on the platform's Razorpay account via RAZORPAY_ENABLE_USD=true.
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

/**
 * Platform fee percentage applied to creator ledger entries.
 * Defaults to 0% (creators keep 100% gross amount before payment gateway fees).
 */
export function getPlatformFeePercent(): number {
  const raw = process.env.PLATFORM_FEE_PERCENT;
  if (!raw || raw.trim() === "") return 0;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.min(30, parsed);
}
