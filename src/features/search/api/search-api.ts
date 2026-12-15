import { apiRequest } from "@/services/api-client";
import type { SearchResponse } from "@/features/search/types/search";

export const SEARCH_MIN_QUERY_LENGTH = 2;
export const SEARCH_DEBOUNCE_MS = 300;
export const SEARCH_RESULT_LIMIT = 10;

/**
 * Calls the central read-only search endpoint. The endpoint filters results
 * by the authenticated user's permissions and data scope.
 */
export function searchAll(
  query: string,
  limit: number = SEARCH_RESULT_LIMIT,
  signal?: AbortSignal,
) {
  const params = new URLSearchParams({
    q: query,
    limit: String(limit),
  });

  return apiRequest<SearchResponse>(`/api/search?${params.toString()}`, {
    signal,
  });
}
