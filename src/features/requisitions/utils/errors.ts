import { ApiError } from "@/services/api-error";

/**
 * Requisition mutations return backend validation messages in the problem
 * `message` field. 409 is used by the approval coordinator for a stale or
 * duplicate decision, so it gets its own hint.
 */
export function getRequisitionErrorMessage(
  error: unknown,
  fallback: string,
) {
  if (!(error instanceof ApiError)) {
    return fallback;
  }

  switch (error.status) {
    case 400:
      return error.message || "The backend rejected this request.";
    case 401:
      return "Your session has expired. Please sign in again.";
    case 403:
      return (
        error.message ||
        "You do not have permission to perform this action."
      );
    case 404:
      return error.message || "The record was not found.";
    case 409:
      return (
        error.message ||
        "This action conflicts with the current state. Refresh and try again."
      );
    default:
      return error.message || fallback;
  }
}
