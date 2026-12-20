export type RequisitionStatus =
  | "Draft"
  | "Submitted"
  | "Returned"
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

export type SlipSigner = {
  name: string | null;
  designation: string | null;
  date: string | null;
  signature: string | null;
};

export type RequisitionSlip = {
  requisitionNumber: string;
  office: string | null;
  purpose: string;
  items: {
    stockNumber: string | null;
    unit: string | null;
    description: string | null;
    requested: number;
    available: boolean | null;
    issued: number;
    balance: number;
    remarks: string | null;
  }[];
  requestedBy: SlipSigner | null;
  approvedBy: SlipSigner | null;
  issuedBy: SlipSigner | null;
  receivedBy: SlipSigner[];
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
