export type PpmpStatus =
  | "Draft"
  | "Submitted"
  | "ReturnedForRevision"
  | "Approved"
  | "Rejected";

export type PpmpApprovalAction =
  | "Created"
  | "Updated"
  | "ItemAdded"
  | "ItemUpdated"
  | "ItemRemoved"
  | "Submitted"
  | "ReturnedForRevision"
  | "Approved"
  | "Rejected";

export type PpmpItem = {
  id: string;
  ppmpId: string;
  inventoryItemId: string;
  itemCode: string | null;
  itemName: string | null;
  unitOfMeasureCode: string | null;
  plannedQuantity: number;
  estimatedUnitCost: number;
  estimatedTotalCost: number;
  approvedQuantity: number | null;
  approvedUnitCost: number | null;
  approvedTotalCost: number | null;
  createdAtUtc: string;
  updatedAtUtc: string;
};

export type PpmpApprovalHistoryEntry = {
  id: string;
  action: PpmpApprovalAction;
  actorEmployeeId: string | null;
  actorEmployeeName: string | null;
  previousStatus: string | null;
  newStatus: string | null;
  comments: string | null;
  occurredAtUtc: string;
};

export type Ppmp = {
  id: string;
  fiscalYearId: string;
  departmentId: string;
  code: string;
  description: string | null;
  status: PpmpStatus;
  totalEstimatedBudget: number;
  createdByEmployeeId?: string | null;
  submittedAtUtc: string | null;
  approvedAtUtc: string | null;
  createdAtUtc: string;
  updatedAtUtc: string;
  items: PpmpItem[];
  approvalHistory: PpmpApprovalHistoryEntry[];
};

export type PpmpItemUtilization = {
  ppmpItemId: string;
  inventoryItemId: string;
  itemCode: string | null;
  itemName: string | null;
  unitOfMeasureCode: string | null;
  approvedQuantity: number;
  reservedQuantity: number;
  fulfilledQuantity: number;
  remainingQuantity: number;
  estimatedUnitCost: number;
  approvedBudget: number;
  reservedBudget: number;
  fulfilledBudget: number;
  remainingBudget: number;
};

export type PpmpUtilization = {
  ppmpId: string;
  fiscalYearId: string;
  departmentId: string;
  code: string;
  status: PpmpStatus;
  approvedBudget: number;
  reservedBudget: number;
  fulfilledBudget: number;
  remainingBudget: number;
  items: PpmpItemUtilization[];
};
