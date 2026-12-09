import { z } from "zod";

export const departmentSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, "Department code is required.")
    .max(30, "Department code cannot exceed 30 characters."),
  name: z
    .string()
    .trim()
    .min(1, "Department name is required.")
    .max(150, "Department name cannot exceed 150 characters."),
});

export type DepartmentFormValues = z.infer<typeof departmentSchema>;
