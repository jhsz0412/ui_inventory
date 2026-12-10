export type RequisitionStatus =
  | "Draft"
  | "Submitted"
  | "Approved"
  | "Rejected"
  | "Cancelled"
  | "Fulfilled"
  | "FulfillmentInProgress";

export type RequisitionItem = {
  id: string;
  ppmpItemId: string;
  inventoryItemId: string;
  quantityRequested: number;
  fulfilledQuantity: number;
  estimatedUnitCost: number;
  notes: string | null;
};

export type Requisition = {
  id: string;
  requisitionNumber: string;
  requestedByEmployeeId: string;
  departmentId: string;
  fiscalYearId: string;
  requestedAtUtc: string;
  purpose: string;
  status: RequisitionStatus;
  items: RequisitionItem[];
};
