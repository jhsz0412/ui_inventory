export type FiscalYearStatus = "Open" | "Closed";

export type FiscalYear = {
  id: string;
  code: string;
  name: string;
  startDate: string;
  endDate: string;
  status: FiscalYearStatus;
  isActive: boolean;
  createdAtUtc: string;
  updatedAtUtc: string;
};
