import { z } from "zod";

export const stages = ["Discovery", "Qualified", "Proposal", "Negotiation", "Won", "Lost"] as const;
export const roles = ["admin", "member", "viewer"] as const;

export const loginSchema = z.object({
  email: z.string().email().transform((value) => value.toLowerCase()),
  password: z.string().min(8),
});

export const registerSchema = loginSchema.extend({
  name: z.string().min(2).max(80),
});

export const dealSchema = z.object({
  company: z.string().min(2).max(90),
  contact: z.string().min(2).max(90),
  value: z.coerce.number().int().min(0).max(10_000_000),
  stage: z.enum(stages),
  probability: z.coerce.number().int().min(0).max(100),
  closeDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  nextStep: z.string().min(2).max(160),
  ownerId: z.string().min(1),
});

export const dealQuerySchema = z.object({
  q: z.string().optional().default(""),
  stage: z.enum(stages).or(z.literal("All")).optional().default("All"),
  sort: z.enum(["company", "value", "stage", "closeDate", "updatedAt"]).optional().default("updatedAt"),
  dir: z.enum(["asc", "desc"]).optional().default("desc"),
  page: z.coerce.number().int().min(1).optional().default(1),
});

export type Stage = (typeof stages)[number];
export type Role = (typeof roles)[number];
export type DealInput = z.infer<typeof dealSchema>;
export type DealQuery = z.infer<typeof dealQuerySchema>;
