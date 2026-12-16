import { z } from "zod";

const workflowStepSchema = z.object({
  approverEmployeeId: z.string().min(1, "Select an approver for every step."),
});

/**
 * Select elements always produce strings, so the approval type arrives as
 * "1" or "2" and is converted to the numeric enum value when the request is
 * built.
 */
export const approvalWorkflowSchema = z
  .object({
    departmentId: z.string().min(1, "Department is required."),
    approvalType: z
      .string()
      .min(1, "Select the type of approval this workflow governs."),
    name: z
      .string()
      .trim()
      .min(1, "Workflow name is required.")
      .max(200, "Workflow name cannot exceed 200 characters."),
    steps: z
      .array(workflowStepSchema)
      .min(1, "Add at least one approver.")
      .superRefine((steps, context) => {
        const seen = new Set<string>();

        steps.forEach((step, index) => {
          if (!step.approverEmployeeId) {
            return;
          }

          if (seen.has(step.approverEmployeeId)) {
            context.addIssue({
              code: "custom",
              message:
                "An employee cannot appear more than once in a workflow.",
              path: [index, "approverEmployeeId"],
            });
          }

          seen.add(step.approverEmployeeId);
        });
      }),
  })
  .superRefine((values, context) => {
    if (values.approvalType !== "1" && values.approvalType !== "2") {
      context.addIssue({
        code: "custom",
        message: "Select the type of approval this workflow governs.",
        path: ["approvalType"],
      });
    }
  });

export type ApprovalWorkflowFormValues = z.infer<
  typeof approvalWorkflowSchema
>;
