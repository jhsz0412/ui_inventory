import { useQuery } from "@tanstack/react-query";
import {
  getUnitOfMeasure,
  getUnitsOfMeasure,
} from "@/features/inventory/api/inventory-api";

export const unitsOfMeasureQueryKey = [
  "inventory",
  "units-of-measure",
] as const;

type UseUnitsOfMeasureOptions = {
  enabled?: boolean;
};

export function useUnitsOfMeasure(options: UseUnitsOfMeasureOptions = {}) {
  return useQuery({
    queryKey: unitsOfMeasureQueryKey,
    queryFn: getUnitsOfMeasure,
    enabled: options.enabled ?? true,
  });
}

export function useUnitOfMeasure(id: string | null) {
  return useQuery({
    queryKey: [...unitsOfMeasureQueryKey, id],
    queryFn: () => getUnitOfMeasure(id as string),
    enabled: Boolean(id),
    staleTime: 0,
  });
}
