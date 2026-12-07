import { z } from "zod";
import { isValidUSPhone } from "@/lib/utils/phone";
import { isValidZipFormat, lookupZip } from "@/lib/utils/zip-lookup";

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(3, "Enter your email address or phone number"),
  code: z
    .string()
    .trim()
    .min(4, "Enter your password or demo code (e.g. DEMO2026)"),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(80, "Full name must be under 80 characters"),
  phone: z
    .string()
    .trim()
    .refine(isValidUSPhone, "Enter a valid 10-digit US phone number"),
  email: z
    .string()
    .trim()
    .email("Enter a valid email address")
    .or(z.literal("")),
  zipCode: z
    .string()
    .trim()
    .refine(isValidZipFormat, "ZIP code must be exactly 5 digits")
    .refine(
      (zip) => lookupZip(zip) !== null,
      "ZIP code not found in US community directory (try 77056, 77478, 75201, 78701, 60611)"
    ),
  city: z.string().trim().min(1, "City is required"),
  state: z.string().trim().min(1, "State is required"),
  occupation: z.string().trim().max(60, "Occupation must be under 60 characters"),
});

export type ContactFormValues = z.infer<typeof contactSchema>;

export const userSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(80, "Full name must be under 80 characters"),
  email: z.string().trim().email("Enter a valid email address"),
  phone: z
    .string()
    .trim()
    .refine(isValidUSPhone, "Enter a valid 10-digit US phone number"),
  genderGroup: z.enum(["Male", "Female"]),
  role: z.enum([
    "country_nigran",
    "state_nigran",
    "city_nigran",
    "zip_nigran",
    "system_admin",
  ]),
  state: z.string().optional(),
  city: z.string().optional(),
  assignedZipCodes: z.array(z.string()),
  status: z.enum(["Active", "Inactive"]),
});

export type UserFormValues = z.infer<typeof userSchema>;
