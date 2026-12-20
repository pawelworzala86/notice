import { z } from "zod";

export const accountSettingsSchema = z.object({
  phone: z.string().trim().optional(),
  phoneVisible: z.boolean(),
});
