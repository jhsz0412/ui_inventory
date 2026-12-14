/**
 * Permission codes verified against the Delivery controller policies and
 * `IdentitySeeder`. Note that cancellation uses `deliver.cancel`, not
 * `deliveries.cancel`.
 */
export const DELIVERY_PERMISSIONS = {
  read: "deliveries.read",
  create: "deliveries.create",
  update: "deliveries.update",
  dispatch: "deliveries.dispatch",
  cancel: "deliver.cancel",
} as const;
