import { z } from "zod";

export const categoryGroupSchema = z.object({
  _id: z.string().optional(),
  name: z.string().trim().min(1),
  options: z.array(z.string().trim().min(1)).min(1),
  createdAt: z.string().optional(),
});
