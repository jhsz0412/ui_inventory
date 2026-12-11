import { z } from "zod";

export const receiveStockSchema = z.object({
  quantity: z
    .number({ error: "Enter a quantity." })
    .positive("Quantity must be greater than zero."),
});

export type ReceiveStockFormValues = z.infer<typeof receiveStockSchema>;

export function createIssueStockSchema(available: number) {
  return z.object({
    quantity: z
      .number({ error: "Enter a quantity." })
      .positive("Quantity must be greater than zero.")
      .refine(
        (value) => value <= available,
        `Quantity cannot exceed the available ${available}.`,
      ),
  });
}

export type IssueStockFormValues = z.infer<
  ReturnType<typeof createIssueStockSchema>
>;

export function createAdjustStockSchema(currentQuantity: number) {
  return z.object({
    newQuantity: z
      .number({ error: "Enter the new quantity." })
      .min(0, "Quantity cannot be negative.")
      .refine(
        (value) => value !== currentQuantity,
        "The new quantity must differ from the current quantity.",
      ),
    remarks: z
      .string()
      .trim()
      .min(1, "Remarks are required for stock adjustments.")
      .max(500, "Remarks cannot exceed 500 characters."),
  });
}

export type AdjustStockFormValues = z.infer<
  ReturnType<typeof createAdjustStockSchema>
>;
