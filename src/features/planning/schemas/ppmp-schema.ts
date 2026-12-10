import { z } from "zod";

export const ppmpSchema = z.object({
  fiscalYearId: z.string().uuid("Select a fiscal year."),
  departmentId: z.string().uuid("Select a department."),
  code: z
    .string()
    .trim()
    .min(1, "PPMP code is required.")
    .max(50, "PPMP code cannot exceed 50 characters."),
  description: z
    .string()
    .trim()
    .max(1000, "Description cannot exceed 1000 characters."),
});

export type PpmpFormValues = z.infer<typeof ppmpSchema>;

export const ppmpDetailsSchema = ppmpSchema.pick({
  code: true,
  description: true,
});

export type PpmpDetailsFormValues = z.infer<typeof ppmpDetailsSchema>;
