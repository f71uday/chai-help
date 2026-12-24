import { z } from "zod";
import { siteConfig } from "@/config/site";

export const currencySchema = z.enum(["INR", "USD"]);

export const createOrderSchema = z
  .object({
    currency: currencySchema,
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

    // Reject sub-paise / sub-cent precision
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

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type VerifyPaymentInput = z.infer<typeof verifyPaymentSchema>;
export type AdminLoginInput = z.infer<typeof adminLoginSchema>;
export type AdminTipPatchInput = z.infer<typeof adminTipPatchSchema>;
