import { z } from "zod";

export const warehouseSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, "Warehouse code is required.")
    .max(30, "Warehouse code cannot exceed 30 characters."),
  name: z
    .string()
    .trim()
    .min(1, "Warehouse name is required.")
    .max(150, "Warehouse name cannot exceed 150 characters."),
  description: z
    .string()
    .trim()
    .max(500, "Description cannot exceed 500 characters."),
});

export type WarehouseFormValues = z.infer<typeof warehouseSchema>;
