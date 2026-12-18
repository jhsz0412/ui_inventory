import type { RequisitionStatus } from "@/features/requisitions/types/requisition";

export type RequisitionListFilters = {
  search: string;
  status: string;
  approvalStatus: string;
  fiscalYearId: string;
  creatorId: string;
  fromDate: string;
  toDate: string;
  sortBy: string;
  descending: boolean;
  page: number;
  pageSize: number;
};

export const defaultRequisitionListFilters: RequisitionListFilters = {
  search: "", status: "", approvalStatus: "", fiscalYearId: "", creatorId: "",
  fromDate: "", toDate: "", sortBy: "requestedAt", descending: true, page: 1, pageSize: 25,
};

export type RequisitionListOption = { id: string; label: string };

export type RequisitionListItem = {
  id: string;
  requisitionNumber: string;
  purpose: string;
  status: RequisitionStatus;
  departmentId: string;
  departmentName: string | null;
  requestedByEmployeeId: string;
  creatorName: string | null;
  recipientName: string | null;
  fiscalYearId: string;
  fiscalYearCode: string | null;
  requestedAtUtc: string;
  approvalStatus: "NotStarted" | "InProgress" | "Approved" | "Rejected";
  itemCount: number;
  fulfillmentStatus: string | null;
  requestedQuantity: number;
  issuedQuantity: number;
  receivedQuantity: number;
};

export type RequisitionListResponse = {
  items: RequisitionListItem[];
  totalCount: number;
  page: number;
  pageSize: number;
  creators: RequisitionListOption[];
  fiscalYears: RequisitionListOption[];
};
