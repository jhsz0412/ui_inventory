import { z } from "zod";

export const permissionSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3, "Permission code must be at least 3 characters.")
    .max(150, "Permission code must not exceed 150 characters.")
    .refine(
      (value) => !/\s/.test(value),
      "Permission code cannot contain whitespace.",
    ),
  name: z
    .string()
    .trim()
    .min(2, "Permission name must be at least 2 characters.")
    .max(150, "Permission name must not exceed 150 characters."),
  description: z
    .string()
    .trim()
    .max(500, "Description must not exceed 500 characters."),
});

export type PermissionFormValues = z.infer<typeof permissionSchema>;
