import { useAuth } from "./use-auth";
import { useEmployee } from "@/features/organization/employees/hooks/use-employees";

/**
 * The signed-in employee's department, resolved from the live employee
 * record. Returns undefined while the employee is loading or when the
 * employee has no active department.
 */
export function useCurrentDepartmentId(): string | undefined {
  const { user } = useAuth();
  const employeeQuery = useEmployee(user?.employeeId ?? null);
  return employeeQuery.data?.departmentId;
}
