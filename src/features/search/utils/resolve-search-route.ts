import type { SearchResultItem } from "@/features/search/types/search";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isInternalRoute(route: string): boolean {
  const value = route.trim();

  if (!value.startsWith("/") || value.startsWith("//")) return false;
  if (value.includes("://") || value.includes("\\")) return false;
  if (/\s/.test(value)) return false;

  return true;
}

/**
 * Resolves a search result to an existing application route.
 *
 * Page results use the route from the backend-managed menu after validating
 * that it is an internal path. Record results use the existing route patterns
 * instead of trusting an arbitrary route from the response.
 */
export function resolveSearchRoute(item: SearchResultItem): string | null {
  switch (item.type) {
    case "page": {
      if (!item.route || !isInternalRoute(item.route)) return null;

      const normalized = item.route.trim();
      return normalized.length > 1 ? normalized.replace(/\/+$/, "") : normalized;
    }
    case "inventory-item":
      return "/inventory/items";
    case "requisition":
      return UUID_PATTERN.test(item.id)
        ? `/requisitions/${item.id}`
        : null;
    case "delivery":
      return "/deliveries";
    case "employee":
      return UUID_PATTERN.test(item.id)
        ? `/organization/employees?employeeId=${item.id}`
        : null;
    case "department":
      return "/organization/departments";
    case "ppmp":
      return UUID_PATTERN.test(item.id) ? `/planning/ppmps/${item.id}` : null;
    default:
      return null;
  }
}
