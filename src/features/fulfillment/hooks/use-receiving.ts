import { useQuery } from "@tanstack/react-query";

import { useAuth } from "@/features/auth/hooks/use-auth";
import { getReceivingDeliveries, getReceivingDelivery, getReceivingEmployees } from "@/features/fulfillment/api/receiving-api";
import { ApiError } from "@/services/api-error";

export const receivingQueryKey = ["receiving"] as const;

export function useReceivingDeliveries() {
  const { user } = useAuth();
  return useQuery({
    queryKey: [...receivingQueryKey, user?.id],
    queryFn: getReceivingDeliveries,
    staleTime: 0,
    retry: (count, error) => count < 1 && !(error instanceof ApiError && error.status === 403),
  });
}

export function useReceivingDelivery(id: string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: [...receivingQueryKey, user?.id, "delivery", id],
    queryFn: () => getReceivingDelivery(id),
    staleTime: 0,
  });
}

export function useReceivingEmployees(enabled: boolean) {
  const { user } = useAuth();
  return useQuery({
    queryKey: [...receivingQueryKey, user?.id, "receivers"],
    queryFn: getReceivingEmployees,
    enabled,
  });
}
