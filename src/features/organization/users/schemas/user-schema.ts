import { z } from "zod";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const baseUserFields = {
  employeeId: z
    .string()
    .min(1, "Please select an employee.")
    .uuid("Please select a valid employee."),
  userName: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters.")
    .max(100, "Username must not exceed 100 characters."),
  email: z
    .string()
    .trim()
    .min(1, "Email is required.")
    .max(256, "Email must not exceed 256 characters.")
    .refine(
      (value) => value === "" || emailPattern.test(value),
      "Enter a valid email address.",
    ),
};

export const createUserSchema = z.object({
  ...baseUserFields,
  password: z
    .string()
    .min(12, "Password must be at least 12 characters.")
    .max(128, "Password must not exceed 128 characters."),
});

export const updateUserSchema = z.object({
  ...baseUserFields,
});

export type CreateUserFormValues = z.infer<typeof createUserSchema>;
export type UpdateUserFormValues = z.infer<typeof updateUserSchema>;
