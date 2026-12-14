import { useQuery } from "@tanstack/react-query";

import {
  getDelivery,
  getDeliveries,
} from "@/features/deliveries/api/delivery-api";

export const deliveriesQueryKey = ["deliveries"] as const;

export function useDeliveries(enabled = true) {
  return useQuery({
    queryKey: deliveriesQueryKey,
    queryFn: getDeliveries,
    enabled,
    staleTime: 0,
  });
}

export function useDelivery(id: string | null, enabled = true) {
  return useQuery({
    queryKey: [...deliveriesQueryKey, id ?? "none"],
    queryFn: () => getDelivery(id as string),
    enabled: Boolean(id) && enabled,
    staleTime: 0,
  });
}
