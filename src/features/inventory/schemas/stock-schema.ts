import { z } from "zod";

const storageLocationId = z
  .string()
  .uuid("Select a storage location.");

const referenceNumber = z
  .string()
  .trim()
  .max(100, "Reference number cannot exceed 100 characters.");

const remarks = z
  .string()
  .trim()
  .max(500, "Remarks cannot exceed 500 characters.");

const inventoryItemId = z
  .string()
  .uuid("Select an inventory item.");

const warehouseId = z
  .string()
  .uuid("Select a warehouse.");

export const createStockSchema = z.object({
  inventoryItemId,
  warehouseId,
  storageLocationId,
  quantityOnHand: z
    .number({ error: "Enter the quantity on hand." })
    .positive("Quantity on hand must be greater than zero."),
  reorderLevel: z
    .number({ error: "Enter the reorder level." })
    .min(0, "Reorder level cannot be negative."),
  remarks,
});

export type CreateStockFormValues = z.infer<typeof createStockSchema>;

/**
 * The backend rejects a receipt without a reference number.
 */
export const receiveStockSchema = z.object({
  storageLocationId,
  quantity: z
    .number({ error: "Enter a quantity." })
    .positive("Quantity must be greater than zero."),
  referenceNumber: referenceNumber.min(
    1,
    "Reference number is required for stock receiving.",
  ),
  remarks,
});

export type ReceiveStockFormValues = z.infer<typeof receiveStockSchema>;

type AvailableQuantity = number | null | (() => number | null);

function resolveAvailable(available: AvailableQuantity): number | null {
  return typeof available === "function" ? available() : available;
}

export function createIssueStockSchema(available: AvailableQuantity) {
  return z.object({
    storageLocationId,
    quantity: z
      .number({ error: "Enter a quantity." })
      .positive("Quantity must be greater than zero.")
      .refine(
        (value) => {
          const max = resolveAvailable(available);

          return max === null || value <= max;
        },
        "Quantity cannot exceed the available quantity at this location.",
      ),
    referenceNumber,
    remarks,
  });
}

export type IssueStockFormValues = z.infer<
  ReturnType<typeof createIssueStockSchema>
>;

export function createAdjustStockSchema(
  currentQuantity: AvailableQuantity,
) {
  return z.object({
    storageLocationId,
    newQuantity: z
      .number({ error: "Enter the new quantity." })
      .min(0, "Quantity cannot be negative.")
      .refine(
        (value) => {
          const current = resolveAvailable(currentQuantity);

          return current === null || value !== current;
        },
        "The new quantity must differ from the current quantity.",
      ),
    remarks: remarks.min(
      1,
      "Remarks are required for stock adjustments.",
    ),
  });
}

export type AdjustStockFormValues = z.infer<
  ReturnType<typeof createAdjustStockSchema>
>;

export function createTransferStockSchema(
  available: AvailableQuantity,
) {
  return z
    .object({
      sourceStorageLocationId: storageLocationId,
      destinationStorageLocationId: storageLocationId,
      quantity: z
        .number({ error: "Enter a quantity." })
        .positive("Quantity must be greater than zero.")
        .refine(
          (value) => {
            const max = resolveAvailable(available);

            return max === null || value <= max;
          },
          "Quantity cannot exceed the available quantity at the source location.",
        ),
      referenceNumber: referenceNumber.min(
        1,
        "Reference number is required for stock transfer.",
      ),
      remarks,
    })
    .refine(
      (values) =>
        values.sourceStorageLocationId !==
        values.destinationStorageLocationId,
      {
        message:
          "Source and destination storage locations must be different.",
        path: ["destinationStorageLocationId"],
      },
    );
}

export type TransferStockFormValues = z.infer<
  ReturnType<typeof createTransferStockSchema>
>;
