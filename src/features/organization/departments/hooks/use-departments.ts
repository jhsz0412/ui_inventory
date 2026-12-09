import { useQuery } from "@tanstack/react-query";

import {
  getDepartment,
  getDepartments,
} from "@/features/organization/departments/api/department-api";

export const departmentsQueryKey = ["organization", "departments"] as const;

export function useDepartments() {
  return useQuery({
    queryKey: departmentsQueryKey,
    queryFn: getDepartments,
    staleTime: 5 * 60 * 1000,
  });
}

export function useDepartment(id: string | null) {
  return useQuery({
    queryKey: [...departmentsQueryKey, id],
    queryFn: () => getDepartment(id as string),
    enabled: Boolean(id),
    staleTime: 0,
  });
}
