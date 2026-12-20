import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

export const registerSchema = loginSchema.extend({
  password: z.string().min(8),
  phone: z.string().trim().optional(),
  phoneVisible: z.boolean().optional(),
});
