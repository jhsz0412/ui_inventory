import { z } from "zod";

export const groupSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, "Group code is required.")
    .max(30, "Group code cannot exceed 30 characters."),
  name: z
    .string()
    .trim()
    .min(1, "Group name is required.")
    .max(150, "Group name cannot exceed 150 characters."),
});

export type GroupFormValues = z.infer<typeof groupSchema>;
