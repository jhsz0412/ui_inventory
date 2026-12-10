import { z } from "zod";

export const fiscalYearSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(1, "Fiscal year code is required.")
      .max(30, "Fiscal year code cannot exceed 30 characters."),
    name: z
      .string()
      .trim()
      .min(1, "Fiscal year name is required.")
      .max(100, "Fiscal year name cannot exceed 100 characters."),
    startDate: z.string().min(1, "Start date is required."),
    endDate: z.string().min(1, "End date is required."),
  })
  .refine((values) => values.endDate > values.startDate, {
    message: "End date must be later than the start date.",
    path: ["endDate"],
  });

export type FiscalYearFormValues = z.infer<typeof fiscalYearSchema>;
