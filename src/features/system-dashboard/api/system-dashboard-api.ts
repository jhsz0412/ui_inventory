import { apiRequest } from "@/services/api-client";
import type { SystemDashboard } from "@/features/system-dashboard/types/system-dashboard";

export function getSystemDashboard() {
  return apiRequest<SystemDashboard>("/api/system/dashboard");
}
