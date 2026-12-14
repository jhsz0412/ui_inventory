import { useQuery } from "@tanstack/react-query";

import {
  getIssuanceCorrections,
  getIssuanceReturns,
  getRequisition,
  getRequisitionIssuance,
  getRequisitionIssuances,
  getRequisitions,
} from "@/features/requisitions/api/requisition-api";

export const requisitionsQueryKey = ["requisitions"] as const;

export const requisitionIssuancesQueryKey = [
  ...requisitionsQueryKey,
  "issuances",
] as const;

export function useRequisitions() {
  return useQuery({
    queryKey: requisitionsQueryKey,
    queryFn: getRequisitions,
    staleTime: 30_000,
  });
}

export function useRequisition(id: string | null) {
  return useQuery({
    queryKey: [...requisitionsQueryKey, id],
    queryFn: () => getRequisition(id as string),
    enabled: Boolean(id),
    staleTime: 0,
  });
}

/**
 * Issuance documents for a requisition. The backend requires
 * `requisitions.issuances.read`, so callers pass `enabled` from that permission
 * to avoid a guaranteed 403.
 */
export function useRequisitionIssuances(
  requisitionId: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: [
      ...requisitionIssuancesQueryKey,
      requisitionId ?? "none",
    ],
    queryFn: () => getRequisitionIssuances(requisitionId as string),
    enabled: Boolean(requisitionId) && enabled,
    staleTime: 0,
  });
}

/** One issuance document with its signatories and issued line labels. */
export function useRequisitionIssuance(issuanceId: string | null) {
  return useQuery({
    queryKey: [
      ...requisitionIssuancesQueryKey,
      "detail",
      issuanceId ?? "none",
    ],
    queryFn: () => getRequisitionIssuance(issuanceId as string),
    enabled: Boolean(issuanceId),
    staleTime: 0,
  });
}

/** Returns recorded against one issuance document. */
export function useIssuanceReturns(issuanceId: string | null, enabled = true) {
  return useQuery({
    queryKey: [
      ...requisitionIssuancesQueryKey,
      issuanceId ?? "none",
      "returns",
    ],
    queryFn: () => getIssuanceReturns(issuanceId as string),
    enabled: Boolean(issuanceId) && enabled,
    staleTime: 0,
  });
}

/** Corrections recorded against one issuance document. */
export function useIssuanceCorrections(
  issuanceId: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: [
      ...requisitionIssuancesQueryKey,
      issuanceId ?? "none",
      "corrections",
    ],
    queryFn: () => getIssuanceCorrections(issuanceId as string),
    enabled: Boolean(issuanceId) && enabled,
    staleTime: 0,
  });
}
