import { z } from "zod";

export const unitOfMeasureSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, "Unit code is required.")
    .max(20, "Unit code cannot exceed 20 characters."),
  name: z
    .string()
    .trim()
    .min(1, "Unit name is required.")
    .max(100, "Unit name cannot exceed 100 characters."),
});

export type UnitOfMeasureFormValues = z.infer<typeof unitOfMeasureSchema>;
