import { z } from "zod";

export const inventoryCategorySchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, "Category code is required.")
    .max(30, "Category code cannot exceed 30 characters."),
  name: z
    .string()
    .trim()
    .min(1, "Category name is required.")
    .max(100, "Category name cannot exceed 100 characters."),
  description: z
    .string()
    .trim()
    .max(500, "Description cannot exceed 500 characters."),
});

export type InventoryCategoryFormValues = z.infer<
  typeof inventoryCategorySchema
>;
