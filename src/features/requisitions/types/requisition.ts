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
  stockNumber: string | null;
  itemName: string | null;
  unitOfMeasure: string | null;
  unitOfMeasureCode: string | null;
  /** Requested quantity that has not been fulfilled yet. */
  remainingQuantity: number | null;
};

export type RequisitionParty = {
  employeeId: string;
  employeeNumber: string;
  fullName: string;
};

export type RequisitionDepartment = {
  departmentId: string;
  code: string;
  name: string;
};

export type RequisitionFiscalYear = {
  fiscalYearId: string;
  code: string;
  name: string;
  status: string;
};

export type RequisitionApproval = {
  approvedByEmployeeId: string | null;
  approvedAtUtc: string | null;
  currentApproverEmployeeId: string | null;
  isCompleted: boolean;
  isRejected: boolean;
  approvedBy: RequisitionParty | null;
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
  receivedByEmployeeId: string | null;
  requestedBy: RequisitionParty | null;
  receivedBy: RequisitionParty | null;
  department: RequisitionDepartment | null;
  fiscalYear: RequisitionFiscalYear | null;
  responsibilityCenterCode: string | null;
  approval: RequisitionApproval | null;
  issuedBy: RequisitionParty | null;
};
