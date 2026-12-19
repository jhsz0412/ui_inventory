import { useQuery } from "@tanstack/react-query";

import {
  getDelivery,
  getDeliveries,
  getDeliveryOperationalAccess,
  getEligibleIssuances,
  getIssuanceAvailability,
} from "@/features/deliveries/api/delivery-api";
import { useAuth } from "@/features/auth/hooks/use-auth";

export const deliveriesQueryKey = ["deliveries"] as const;

export function useDeliveryOperationalAccess() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["delivery-operational-access", user?.id],
    queryFn: async () => {
      await getDeliveryOperationalAccess();
      return true;
    },
    staleTime: 0,
    retry: false,
  });
}

export function useDeliveries(enabled = true) {
  const { user } = useAuth();

  return useQuery({
    queryKey: [...deliveriesQueryKey, user?.id],
    queryFn: getDeliveries,
    enabled,
    staleTime: 0,
  });
}

export function useDelivery(id: string, enabled = true) {
  const { user } = useAuth();

  return useQuery({
    queryKey: [...deliveriesQueryKey, user?.id, "detail", id],
    queryFn: () => getDelivery(id),
    enabled,
    staleTime: 0,
  });
}

export function useEligibleIssuances(enabled = true) {
  const { user } = useAuth();

  return useQuery({
    queryKey: [...deliveriesQueryKey, user?.id, "eligible-issuances"],
    queryFn: getEligibleIssuances,
    enabled,
    staleTime: 0,
  });
}

export function useIssuanceAvailability(issuanceId: string) {
  const { user } = useAuth();

  return useQuery({
    queryKey: [...deliveriesQueryKey, user?.id, "issuance-availability", issuanceId],
    queryFn: () => getIssuanceAvailability(issuanceId),
    enabled: Boolean(issuanceId),
    staleTime: 0,
  });
}
