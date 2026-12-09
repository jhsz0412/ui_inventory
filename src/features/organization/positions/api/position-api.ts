import { apiRequest } from "@/services/api-client";
import type { Position } from "@/features/organization/positions/types/position";

export type CreatePositionRequest = {
  code: string;
  name: string;
};

export type UpdatePositionRequest = CreatePositionRequest;

export function getPositions() {
  return apiRequest<Position[]>("/api/positions");
}

export function getPosition(id: string) {
  return apiRequest<Position>(`/api/positions/${id}`);
}

export function createPosition(request: CreatePositionRequest) {
  return apiRequest<Position>("/api/positions", {
    method: "POST",
    body: request,
  });
}

export function updatePosition(id: string, request: UpdatePositionRequest) {
  return apiRequest<Position>(`/api/positions/${id}`, {
    method: "PUT",
    body: request,
  });
}

export function updatePositionStatus(id: string, isActive: boolean) {
  return apiRequest<void>(`/api/positions/${id}/status`, {
    method: "PATCH",
    body: { isActive },
  });
}
