import { useQuery } from "@tanstack/react-query";
import {
  getEmployee,
  getCurrentEmployee,
  getEmployees,
} from "@/features/organization/employees/api/employee-api";

export const employeesQueryKey = ["organization", "employees"] as const;

export function useCurrentEmployee(employeeId: string | null) {
  return useQuery({
    queryKey: [...employeesQueryKey, "current", employeeId],
    queryFn: getCurrentEmployee,
    enabled: Boolean(employeeId),
    retry: false,
  });
}

export function useEmployees() {
  return useQuery({
    queryKey: employeesQueryKey,
    queryFn: getEmployees,
  });
}

export function useEmployee(id: string | null) {
  return useQuery({
    queryKey: [...employeesQueryKey, id],
    queryFn: () => getEmployee(id as string),
    enabled: Boolean(id),
    staleTime: 0,
  });
}
