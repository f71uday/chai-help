import { z } from "zod";
import { RESERVED_USERNAMES, siteConfig } from "@/config/site";

export const currencySchema = z.enum(["INR", "USD"]);

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Username must be at least 3 characters")
  .max(30, "Username must be 30 characters or fewer")
  .regex(
    /^[a-z0-9](?:[a-z0-9_-]*[a-z0-9])?$/,
    "Use lowercase letters, numbers, hyphens, or underscores"
  )
  .refine(
    (val) => !RESERVED_USERNAMES.has(val),
    "That username is reserved. Please pick another one."
  );

const optionalUrlSchema = z
  .string()
  .trim()
  .max(240, "URL must be 240 characters or fewer")
  .refine(
    (val) => val === "" || /^https?:\/\/.+/i.test(val),
    "URL must start with https:// or http://"
  )
  .optional()
  .or(z.literal(""));

export const creatorSocialsSchema = z.object({
  website: optionalUrlSchema,
  instagram: optionalUrlSchema,
  youtube: optionalUrlSchema,
  x: optionalUrlSchema,
  github: optionalUrlSchema,
});

export const AVATAR_DATA_URL_MAX_LENGTH = 180_000; // ~135KB base64 (plenty for 256x256 WebP/JPEG)

export const avatarUrlSchema = z
  .union([
    z.null(),
    z.literal(""),
    z
      .string()
      .trim()
      .refine((val) => {
        if (val.startsWith("data:image/")) {
          if (val.length > AVATAR_DATA_URL_MAX_LENGTH) return false;
          return /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(val);
        }
        return val.length <= 500 && /^https?:\/\/.+/i.test(val);
      }, "Please upload a valid PNG, JPG, or WebP image (max 135 KB after resizing)."),
  ])
  .optional();

export const onboardingSchema = z.object({
  username: usernameSchema,
  displayName: z
    .string()
    .trim()
    .min(1, "Display name is required")
    .max(60, "Display name must be 60 characters or fewer"),
  bio: z
    .string()
    .trim()
    .max(280, "Bio must be 280 characters or fewer")
    .optional()
    .or(z.literal("")),
  unitPriceInr: z
    .number({ invalid_type_error: "Price must be a number" })
    .int("Price must be a whole rupee amount")
    .min(
      siteConfig.unitPriceLimitsInr.min,
      `Minimum price is ₹${siteConfig.unitPriceLimitsInr.min}`
    )
    .max(
      siteConfig.unitPriceLimitsInr.max,
      `Maximum price is ₹${siteConfig.unitPriceLimitsInr.max}`
    ),
  coverColor: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, "Please pick a valid color")
    .optional(),
  avatarUrl: avatarUrlSchema,
  socials: creatorSocialsSchema.optional(),
});

export const profileUpdateSchema = onboardingSchema.extend({
  payoutUpi: z
    .string()
    .trim()
    .max(100, "UPI ID must be 100 characters or fewer")
    .refine(
      (val) => val === "" || /^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/.test(val),
      "Enter a valid UPI ID (for example: name@upi)"
    )
    .optional()
    .or(z.literal("")),
  payoutNotes: z
    .string()
    .trim()
    .max(240, "Payout notes must be 240 characters or fewer")
    .optional()
    .or(z.literal("")),
});

export const createOrderSchema = z
  .object({
    creatorUsername: z
      .string()
      .trim()
      .toLowerCase()
      .min(1, "Creator username is required")
      .max(40),
    currency: currencySchema.default("INR"),
    amountMajor: z
      .number({ invalid_type_error: "Amount must be a number" })
      .finite("Amount must be a valid number")
      .positive("Amount must be greater than zero"),
    units: z
      .number()
      .int("Units must be a whole number")
      .positive("Units must be at least 1")
      .max(1000, "Maximum 1,000 units per tip")
      .optional()
      .nullable(),
    supporterName: z
      .string()
      .trim()
      .max(80, "Name must be 80 characters or fewer")
      .optional()
      .or(z.literal("")),
    supporterEmail: z
      .string()
      .trim()
      .max(160, "Email must be 160 characters or fewer")
      .email("Please enter a valid email address")
      .optional()
      .or(z.literal("")),
    message: z
      .string()
      .trim()
      .max(400, "Message must be 400 characters or fewer")
      .optional()
      .or(z.literal("")),
    isPrivate: z.boolean().optional().default(false),
  })
  .superRefine((data, ctx) => {
    const limits = siteConfig.limits[data.currency];
    const symbol = data.currency === "INR" ? "₹" : "$";

    if (data.amountMajor < limits.min) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["amountMajor"],
        message: `Minimum amount is ${symbol}${limits.min}`,
      });
    }

    if (data.amountMajor > limits.max) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["amountMajor"],
        message: `Maximum amount is ${symbol}${limits.max.toLocaleString("en-US")}`,
      });
    }

    const scaled = data.amountMajor * 100;
    if (Math.abs(scaled - Math.round(scaled)) > 1e-6) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["amountMajor"],
        message: "Amount can have at most 2 decimal places",
      });
    }
  });

export const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().trim().min(1, "Order ID is required"),
  razorpay_payment_id: z.string().trim().min(1, "Payment ID is required"),
  razorpay_signature: z.string().trim().min(1, "Payment signature is required"),
});

export const adminLoginSchema = z.object({
  password: z.string().min(1, "Password is required"),
});

export const adminTipPatchSchema = z
  .object({
    isHidden: z.boolean().optional(),
    isPrivate: z.boolean().optional(),
  })
  .refine(
    (data) => data.isHidden !== undefined || data.isPrivate !== undefined,
    "At least one field (isHidden or isPrivate) must be provided"
  );

export const adminPayoutCreateSchema = z.object({
  creatorId: z.string().uuid("Valid creator ID is required"),
  amountMinor: z
    .number()
    .int("Amount must be an integer in paise")
    .positive("Amount must be greater than zero")
    .optional(),
  reference: z
    .string()
    .trim()
    .max(120, "Reference must be 120 characters or fewer")
    .optional()
    .or(z.literal("")),
  note: z
    .string()
    .trim()
    .max(240, "Note must be 240 characters or fewer")
    .optional()
    .or(z.literal("")),
  markPaidImmediately: z.boolean().optional().default(true),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type VerifyPaymentInput = z.infer<typeof verifyPaymentSchema>;
export type AdminLoginInput = z.infer<typeof adminLoginSchema>;
export type AdminTipPatchInput = z.infer<typeof adminTipPatchSchema>;
export type OnboardingInput = z.infer<typeof onboardingSchema>;
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
export type AdminPayoutCreateInput = z.infer<typeof adminPayoutCreateSchema>;
