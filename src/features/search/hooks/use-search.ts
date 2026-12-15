import { useEffect, useState } from "react";

import {
  SEARCH_DEBOUNCE_MS,
  SEARCH_MIN_QUERY_LENGTH,
  searchAll,
} from "@/features/search/api/search-api";
import type { SearchResultItem } from "@/features/search/types/search";

type SearchState = {
  queryKey: string;
  items: SearchResultItem[];
  isLoading: boolean;
  error: string | null;
};

type UseSearchState = {
  items: SearchResultItem[];
  isLoading: boolean;
  error: string | null;
};

const EMPTY_STATE: SearchState = {
  queryKey: "",
  items: [],
  isLoading: false,
  error: null,
};

/**
 * Debounced search hook. Changing the query cancels the previous request and
 * ignores its response so stale results never replace newer ones.
 */
export function useSearch(query: string, enabled: boolean): UseSearchState {
  const trimmed = query.trim();
  const activeQuery =
    enabled && trimmed.length >= SEARCH_MIN_QUERY_LENGTH ? trimmed : "";

  const [state, setState] = useState<SearchState>(EMPTY_STATE);

  useEffect(() => {
    if (!activeQuery) return;

    const controller = new AbortController();

    const timer = window.setTimeout(async () => {
      setState({
        queryKey: activeQuery,
        items: [],
        isLoading: true,
        error: null,
      });

      try {
        const response = await searchAll(
          activeQuery,
          undefined,
          controller.signal,
        );

        if (controller.signal.aborted) return;

        setState({
          queryKey: activeQuery,
          items: response.items,
          isLoading: false,
          error: null,
        });
      } catch (searchError) {
        if (controller.signal.aborted) return;

        setState({
          queryKey: activeQuery,
          items: [],
          isLoading: false,
          error:
            searchError instanceof Error
              ? searchError.message
              : "Unable to search right now.",
        });
      }
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [activeQuery]);

  if (!activeQuery) {
    return { items: [], isLoading: false, error: null };
  }

  const isCurrentQuery = state.queryKey === activeQuery;

  return {
    items: isCurrentQuery ? state.items : [],
    isLoading: !isCurrentQuery || state.isLoading,
    error: isCurrentQuery ? state.error : null,
  };
}
