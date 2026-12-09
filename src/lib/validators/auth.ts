import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name.").max(100),
  email: z.string().trim().email("Enter a valid email address."),
  phone: z
    .string()
    .trim()
    .regex(/^(\+91)?[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(100),
  preferredPincode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter a 6-digit pincode.")
    .optional()
    .or(z.literal("")),
});
