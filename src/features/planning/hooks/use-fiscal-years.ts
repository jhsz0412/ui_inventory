import { useQuery } from "@tanstack/react-query";

import {
  getFiscalYear,
  getFiscalYears,
} from "@/features/planning/api/fiscal-year-api";

export const fiscalYearsQueryKey = ["planning", "fiscal-years"] as const;

export function useFiscalYears() {
  return useQuery({
    queryKey: fiscalYearsQueryKey,
    queryFn: getFiscalYears,
    staleTime: 60_000,
  });
}

export function useFiscalYear(id: string | null) {
  return useQuery({
    queryKey: [...fiscalYearsQueryKey, id],
    queryFn: () => getFiscalYear(id as string),
    enabled: Boolean(id),
    staleTime: 0,
  });
}
