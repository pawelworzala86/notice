import { z } from "zod";

export const categoryGroupSchema = z.object({
  _id: z.string().optional(),
  name: z.string().trim().min(1),
  options: z.array(z.string().trim().min(1)).min(1),
  icon: z.string().trim().optional().default(""),
  createdAt: z.string().optional(),
});
