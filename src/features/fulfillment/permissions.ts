/**
 * Permission codes verified against the Fulfillment controller policies and
 * `IdentitySeeder`. Processing actions also require membership in the
 * designated processing department; the backend enforces both.
 */
export const FULFILLMENT_PERMISSIONS = {
  read: "fulfillment.read",
  accept: "fulfillment.accept",
  prepare: "fulfillment.prepare",
  verify: "fulfillment.verify",
  issue: "fulfillment.issue",
  receive: "fulfillment.receive",
} as const;
