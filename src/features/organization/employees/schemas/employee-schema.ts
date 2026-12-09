import { z } from "zod";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const employeeSchema = z.object({
  employeeNumber: z
    .string()
    .trim()
    .min(1, "Employee number is required.")
    .max(50, "Employee number must not exceed 50 characters."),
  firstName: z
    .string()
    .trim()
    .min(1, "First name is required.")
    .max(100, "First name must not exceed 100 characters."),
  middleName: z
    .string()
    .trim()
    .max(100, "Middle name must not exceed 100 characters."),
  lastName: z
    .string()
    .trim()
    .min(1, "Last name is required.")
    .max(100, "Last name must not exceed 100 characters."),
  departmentId: z
    .string()
    .min(1, "Please select a department.")
    .uuid("Please select a valid department."),
  positionId: z.union([
    z.literal(""),
    z.string().uuid("Please select a valid position."),
  ]),
  workEmail: z
    .string()
    .trim()
    .max(256, "Work email must not exceed 256 characters.")
    .refine(
      (value) => value === "" || emailPattern.test(value),
      "Enter a valid work email address.",
    ),
  contactNumber: z
    .string()
    .trim()
    .max(30, "Contact number must not exceed 30 characters."),
});

export type EmployeeFormValues = z.infer<typeof employeeSchema>;
