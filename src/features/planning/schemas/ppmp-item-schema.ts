import { z } from "zod";

export const addPpmpItemSchema = z.object({
  inventoryItemId: z.string().uuid("Select an inventory item."),
  plannedQuantity: z
    .number({ message: "Enter a valid planned quantity." })
    .finite("Enter a valid planned quantity.")
    .gt(0, "Planned quantity must be greater than zero."),
  estimatedUnitCost: z
    .number({ message: "Enter a valid estimated unit cost." })
    .finite("Enter a valid estimated unit cost.")
    .min(0, "Estimated unit cost cannot be negative."),
});

export type AddPpmpItemFormValues = z.infer<typeof addPpmpItemSchema>;

export const updatePpmpItemSchema = addPpmpItemSchema.omit({
  inventoryItemId: true,
});

export type UpdatePpmpItemFormValues = z.infer<typeof updatePpmpItemSchema>;
