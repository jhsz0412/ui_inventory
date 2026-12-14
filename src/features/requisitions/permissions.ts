/**
 * Permission codes verified against the backend authorization policies
 * (`permission:<code>`) and `IdentitySeeder`.
 *
 * `fulfill` is kept because the backend still exposes
 * `POST /api/requisitions/{id}/fulfill`, but that endpoint always rejects the
 * request: stock now moves only through a warehouse issuance.
 */
export const REQUISITION_PERMISSIONS = {
  read: "requisitions.read",
  create: "requisitions.create",
  update: "requisitions.update",
  submit: "requisitions.submit",
  cancel: "requisitions.cancel",
  approve: "requisitions.approve",
  reject: "requisitions.reject",
  fulfill: "requisitions.fulfill",
  issue: "requisitions.issue",
  issuancesRead: "requisitions.issuances.read",
  returnsRead: "requisitions.returns.read",
  returnsCreate: "requisitions.returns.create",
  correctionsRead: "requisitions.corrections.read",
  correctionsCreate: "requisitions.corrections.create",
} as const;
