import { z } from "zod";

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required."),
    newPassword: z
      .string()
      .min(12, "New password must be at least 12 characters.")
      .max(128, "New password must not exceed 128 characters."),
    confirmPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine(
    (data) => data.newPassword === data.confirmPassword,
    {
      message: "New password and confirmation do not match.",
      path: ["confirmPassword"],
    },
  )
  .refine(
    (data) => data.currentPassword !== data.newPassword,
    {
      message: "New password must be different from your current password.",
      path: ["newPassword"],
    },
  );

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;
