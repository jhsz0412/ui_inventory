import { apiRequest } from "@/services/api-client";
import type { RequisitionStatus } from "@/features/requisitions/types/requisition";

export type RequisitionOverview = {
  accessScope: "Global" | "ProcessingDepartment" | "Department";
  total: number;
  counts: Record<string, number>;
  recentRequisitions: {
    id: string;
    requisitionNumber: string;
    departmentId: string;
    requestedAtUtc: string;
    status: RequisitionStatus;
    fulfillmentId: string | null;
  }[];
};

export function getRequisitionOverview() {
  return apiRequest<RequisitionOverview>("/api/requisitions/overview");
}
