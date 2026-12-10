import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";

import {
  closeFiscalYear,
  deleteFiscalYear,
  openFiscalYear,
} from "@/features/planning/api/fiscal-year-api";
import { fiscalYearsQueryKey } from "@/features/planning/hooks/use-fiscal-years";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import type { FiscalYear } from "@/features/planning/types/fiscal-year";
import { formatDateOnly } from "@/features/planning/shared/utils/format";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export type FiscalYearAction = "open" | "close" | "delete";

type FiscalYearActionDialogProps = {
  fiscalYear: FiscalYear;
  action: FiscalYearAction;
  onClose: () => void;
  onSuccess: (action: FiscalYearAction) => void;
};

const actionContent: Record<
  FiscalYearAction,
  { title: string; description: string; confirmLabel: string }
> = {
  open: {
    title: "Open fiscal year?",
    description:
      "The fiscal year will be marked Open and active. PPMPs can be created and submitted while it is open.",
    confirmLabel: "Open fiscal year",
  },
  close: {
    title: "Close fiscal year?",
    description:
      "The fiscal year will be marked Closed and inactive. New PPMPs and PPMP submissions will be blocked until it is reopened.",
    confirmLabel: "Close fiscal year",
  },
  delete: {
    title: "Delete fiscal year?",
    description:
      "This permanently removes the fiscal year. Fiscal years referenced by PPMP records cannot be deleted.",
    confirmLabel: "Delete fiscal year",
  },
};

export default function FiscalYearActionDialog({
  fiscalYear,
  action,
  onClose,
  onSuccess,
}: FiscalYearActionDialogProps) {
  const queryClient = useQueryClient();
  const content = actionContent[action];

  const actionMutation = useMutation({
    mutationFn: async () => {
      switch (action) {
        case "open":
          await openFiscalYear(fiscalYear.id);
          return;
        case "close":
          await closeFiscalYear(fiscalYear.id);
          return;
        case "delete":
          await deleteFiscalYear(fiscalYear.id);
          return;
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: fiscalYearsQueryKey,
      });

      onSuccess(action);
    },
  });

  return (
    <Dialog
      open
      disablePointerDismissal={actionMutation.isPending}
      onOpenChange={(open) => {
        if (!open && !actionMutation.isPending) {
          onClose();
        }
      }}
    >
      <DialogContent showCloseButton={!actionMutation.isPending}>
        <DialogHeader>
          <DialogTitle>{content.title}</DialogTitle>
          <DialogDescription>{content.description}</DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-4">
          <p className="font-medium">
            {fiscalYear.code} — {fiscalYear.name}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {formatDateOnly(fiscalYear.startDate)} to{" "}
            {formatDateOnly(fiscalYear.endDate)} · {fiscalYear.status}
          </p>
        </div>

        {actionMutation.isError && (
          <div
            role="alert"
            className="flex gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <CircleAlert
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>
              {getApiErrorMessage(
                actionMutation.error,
                `Unable to ${action} the fiscal year.`,
              )}
            </span>
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={actionMutation.isPending}
            className="h-10 px-4"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant={action === "delete" ? "destructive" : "default"}
            onClick={() => actionMutation.mutate()}
            disabled={actionMutation.isPending}
            className="h-10 px-4"
          >
            {actionMutation.isPending
              ? "Updating..."
              : content.confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
