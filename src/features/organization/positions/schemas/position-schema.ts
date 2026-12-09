import { z } from "zod";

export const positionSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, "Position code is required.")
    .max(30, "Position code cannot exceed 30 characters."),
  name: z
    .string()
    .trim()
    .min(1, "Position name is required.")
    .max(150, "Position name cannot exceed 150 characters."),
});

export type PositionFormValues = z.infer<typeof positionSchema>;
