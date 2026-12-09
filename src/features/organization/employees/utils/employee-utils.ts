import type { Employee } from "@/features/organization/employees/types/employee";

export function getEmployeeDisplayName(
  employee: Pick<Employee, "firstName" | "middleName" | "lastName">,
) {
  return [employee.firstName, employee.middleName, employee.lastName]
    .filter(Boolean)
    .join(" ");
}

export function getEmployeeListName(
  employee: Pick<Employee, "firstName" | "middleName" | "lastName">,
) {
  const middleName = employee.middleName ? ` ${employee.middleName}` : "";

  return `${employee.lastName}, ${employee.firstName}${middleName}`;
}

export function getEmployeeInitials(
  employee: Pick<Employee, "firstName" | "lastName">,
) {
  return `${employee.firstName.charAt(0)}${employee.lastName.charAt(0)}`
    .toUpperCase()
    .trim();
}
