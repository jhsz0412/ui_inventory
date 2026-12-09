import { z } from "zod";

const baseMenuItemFields = {
  name: z
    .string()
    .trim()
    .min(1, "Name is required.")
    .max(100, "Name must not exceed 100 characters."),

  label: z
    .string()
    .trim()
    .min(1, "Label is required.")
    .max(100, "Label must not exceed 100 characters."),

  route: z.string().trim().max(300, "Route must not exceed 300 characters."),

  icon: z.string().trim().max(100, "Icon name must not exceed 100 characters."),

  parentMenuItemId: z.string(),

  sortOrder: z
    .number()
    .int("Sort order must be a whole number.")
    .min(0, "Sort order cannot be negative."),
};

export const createMenuItemSchema = z.object({
  ...baseMenuItemFields,
  groupId: z.string().min(1, "Please select an access group."),
  isActive: z.boolean(),
});

export const updateMenuItemSchema = z.object({
  ...baseMenuItemFields,
  groupId: z.string(),
  isActive: z.boolean(),
});

export type MenuItemFormValues = z.infer<typeof createMenuItemSchema>;
