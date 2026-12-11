import { z } from "zod";

export const storageLocationSchema = z.object({
  warehouseId: z.string().min(1, "Warehouse is required."),
  code: z
    .string()
    .trim()
    .min(1, "Storage location code is required.")
    .max(30, "Storage location code cannot exceed 30 characters."),
  name: z
    .string()
    .trim()
    .min(1, "Storage location name is required.")
    .max(150, "Storage location name cannot exceed 150 characters."),
  description: z
    .string()
    .trim()
    .max(500, "Description cannot exceed 500 characters."),
});

export type StorageLocationFormValues = z.infer<
  typeof storageLocationSchema
>;
