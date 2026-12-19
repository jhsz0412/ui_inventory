import type { RequisitionStatus } from "@/features/requisitions/types/requisition";
import type { RequisitionListOption } from "@/features/requisitions/types/requisition-list";

export type HistoryFilters = {
  search: string; creatorId: string; status: string; action: string;
  fromDate: string; toDate: string; fiscalYearId: string; page: number; pageSize: number;
};
export const defaultHistoryFilters: HistoryFilters = {
  search: "", creatorId: "", status: "", action: "", fromDate: "", toDate: "", fiscalYearId: "", page: 1, pageSize: 25,
};
export type RequisitionHistorySummary = {
  id: string; requisitionNumber: string; creatorId: string; creator: string | null;
  departmentId: string; department: string | null; fiscalYearId: string; fiscalYear: string | null;
  status: RequisitionStatus; purpose: string;
};
export type RequisitionHistoryEvent = {
  id: string; requisitionId: string; requisitionNumber: string; action: string; source: string;
  occurredAtUtc: string; actorEmployeeId: string | null; actor: string | null;
  previousStatus: string | null; newStatus: string | null; remarks: string | null;
  deliveryId: string | null; deliveryNumber: string | null; issuanceId: string | null; issuanceNumber: string | null;
  exceptionId: string | null; exceptionType: string | null; exceptionStatus: string | null; relatedReference: string | null;
};
export type RequisitionHistoryResponse = {
  items: RequisitionHistoryEvent[]; requisitions: RequisitionHistorySummary[];
  totalCount: number; page: number; pageSize: number;
  creators: RequisitionListOption[]; fiscalYears: RequisitionListOption[]; actions: string[];
};
export type RequisitionHistoryDetail = { requisition: RequisitionHistorySummary; history: RequisitionHistoryResponse };
