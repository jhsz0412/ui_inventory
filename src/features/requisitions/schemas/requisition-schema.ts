import { z } from "zod";

export const requisitionSchema = z.object({
  fiscalYearId: z.string().uuid("Select a fiscal year."),
  departmentId: z.string().uuid("Select a department."),
  purpose: z
    .string()
    .trim()
    .min(1, "Purpose is required.")
    .max(500, "Purpose cannot exceed 500 characters."),
});

export type RequisitionFormValues = z.infer<typeof requisitionSchema>;
