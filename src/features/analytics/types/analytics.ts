/**
 * Mirrors Reporting.Application DTOs for descriptive analytics.
 * All values are calculated by the backend from real records.
 */
export type AnalyticsFilters = {
  fromUtc?: string;
  toUtc?: string;
  fiscalYearId?: string;
  departmentId?: string;
  categoryId?: string;
  warehouseId?: string;
};

export type AnalyticsInsight = {
  kind: string;
  message: string;
};

export type AnalyticsSummary = {
  accessScope: string;
  fromUtc: string;
  toUtc: string;
  stockIssuedQuantity: number | null;
  stockReceivedQuantity: number | null;
  requisitionsSubmitted: number | null;
  lowStockItems: number | null;
  fulfillmentCompletionRate: number | null;
  completedFulfillments: number | null;
  acceptedFulfillments: number | null;
  insights: AnalyticsInsight[];
};

export type AnalyticsStatusCount = {
  label: string;
  count: number;
};

export type AnalyticsSeriesPoint = {
  periodStartUtc: string;
  label: string;
  primaryQuantity: number;
  secondaryQuantity: number;
};

export type InventoryAnalytics = {
  accessScope: string;
  fromUtc: string;
  toUtc: string;
  grouping: string;
  totalRegisteredItems: number;
  totalAvailableQuantity: number;
  lowStockItems: number;
  outOfStockItems: number;
  stockReceivedQuantity: number;
  stockIssuedQuantity: number;
  stockAdjustedQuantity: number;
  stockReturnedQuantity: number;
  inventoryTurnover: number | null;
  movementTrend: AnalyticsSeriesPoint[];
  categoryDistribution: {
    categoryId: string;
    categoryName: string;
    itemCount: number;
  }[];
  topIssuedItems: {
    inventoryItemId: string;
    itemCode: string;
    stockNumber: string;
    itemName: string;
    unitOfMeasure: string;
    quantityIssued: number;
  }[];
  stockHealth: AnalyticsStatusCount[];
  warehouseDistribution: {
    warehouseId: string;
    warehouseCode: string;
    warehouseName: string;
    quantityOnHand: number;
  }[];
  quantityByUnit: {
    unitOfMeasure: string;
    stockReceivedQuantity: number;
    stockIssuedQuantity: number;
  }[];
};

export type RequisitionAnalytics = {
  accessScope: string;
  fromUtc: string;
  toUtc: string;
  grouping: string;
  totalSubmitted: number;
  approved: number;
  rejected: number;
  pending: number;
  cancelled: number;
  approvalRate: number | null;
  averageApprovalHours: number | null;
  approvalSampleCount: number;
  departmentComparisonAvailable: boolean;
  volumeTrend: AnalyticsSeriesPoint[];
  statusDistribution: AnalyticsStatusCount[];
  departmentComparison: {
    departmentId: string;
    departmentCode: string;
    departmentName: string;
    count: number;
  }[];
  topRequestedItems: {
    inventoryItemId: string;
    itemCode: string;
    stockNumber: string;
    itemName: string;
    unitOfMeasure: string;
    quantityRequested: number;
  }[];
};

export type FulfillmentAnalytics = {
  accessScope: string;
  fromUtc: string;
  toUtc: string;
  grouping: string;
  acceptedRecords: number;
  completedRecords: number;
  completionRate: number | null;
  averageProcessingHours: number | null;
  durationSampleCount: number;
  completionTrend: AnalyticsSeriesPoint[];
  statusDistribution: AnalyticsStatusCount[];
  durationByMonth: {
    periodStartUtc: string;
    label: string;
    averageHours: number | null;
    sampleCount: number;
  }[];
};

export type DeliveryAnalytics = {
  accessScope: string;
  fromUtc: string;
  toUtc: string;
  grouping: string;
  dispatchedDeliveries: number;
  fullyReceivedDeliveries: number;
  partiallyReceivedDeliveries: number;
  outstandingDeliveries: number;
  totalReceivingExceptions: number;
  openExceptions: number;
  underReviewExceptions: number;
  resolvedExceptions: number;
  trend: AnalyticsSeriesPoint[];
  exceptionDistribution: AnalyticsStatusCount[];
};

export type PpmpAnalytics = {
  accessScope: string;
  fromUtc: string;
  toUtc: string;
  approvedPpmps: number;
  plannedQuantity: number;
  utilizedQuantity: number;
  remainingQuantity: number;
  utilizationPercentage: number | null;
  departmentComparisonAvailable: boolean;
  byFiscalYear: {
    fiscalYearId: string;
    fiscalYearCode: string;
    fiscalYearName: string;
    plannedQuantity: number;
    utilizedQuantity: number;
    utilizationPercentage: number | null;
  }[];
  byDepartment: {
    departmentId: string;
    departmentCode: string;
    departmentName: string;
    plannedQuantity: number;
    utilizedQuantity: number;
    utilizationPercentage: number | null;
  }[];
  topItems: {
    inventoryItemId: string;
    itemCode: string;
    stockNumber: string;
    itemName: string;
    unitOfMeasure: string;
    approvedQuantity: number;
    utilizedQuantity: number;
    utilizationPercentage: number | null;
  }[];
  utilizationStatus: AnalyticsStatusCount[];
};
