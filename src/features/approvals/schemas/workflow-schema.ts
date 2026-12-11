import { z } from "zod";

const workflowStepSchema = z.object({
  approverEmployeeId: z.string().min(1, "Select an approver for every step."),
});

export const approvalWorkflowSchema = z
  .object({
    departmentId: z.string().min(1, "Department is required."),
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
  });

export type ApprovalWorkflowFormValues = z.infer<
  typeof approvalWorkflowSchema
>;
