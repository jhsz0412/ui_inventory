import { apiRequest } from "@/services/api-client";
import type { FiscalYear } from "@/features/planning/types/fiscal-year";

export type CreateFiscalYearRequest = {
  code: string;
  name: string;
  startDate: string;
  endDate: string;
};

export type UpdateFiscalYearRequest = CreateFiscalYearRequest;

export function getFiscalYears() {
  return apiRequest<FiscalYear[]>("/api/planning/fiscal-years");
}

export function getFiscalYear(id: string) {
  return apiRequest<FiscalYear>(`/api/planning/fiscal-years/${id}`);
}

export function createFiscalYear(request: CreateFiscalYearRequest) {
  return apiRequest<FiscalYear>("/api/planning/fiscal-years", {
    method: "POST",
    body: request,
  });
}

export function updateFiscalYear(
  id: string,
  request: UpdateFiscalYearRequest,
) {
  return apiRequest<FiscalYear>(`/api/planning/fiscal-years/${id}`, {
    method: "PUT",
    body: request,
  });
}

export function openFiscalYear(id: string) {
  return apiRequest<void>(`/api/planning/fiscal-years/${id}/open`, {
    method: "POST",
  });
}

export function closeFiscalYear(id: string) {
  return apiRequest<void>(`/api/planning/fiscal-years/${id}/close`, {
    method: "POST",
  });
}

export function deleteFiscalYear(id: string) {
  return apiRequest<void>(`/api/planning/fiscal-years/${id}`, {
    method: "DELETE",
  });
}
