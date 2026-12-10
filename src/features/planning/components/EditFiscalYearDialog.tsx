import { LoaderCircle } from "lucide-react";

import FiscalYearForm from "@/features/planning/components/FiscalYearForm";
import { useFiscalYear } from "@/features/planning/hooks/use-fiscal-years";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type EditFiscalYearDialogProps = {
  fiscalYearId: string;
  onClose: () => void;
  onSuccess: () => void;
};

export default function EditFiscalYearDialog({
  fiscalYearId,
  onClose,
  onSuccess,
}: EditFiscalYearDialogProps) {
  const fiscalYearQuery = useFiscalYear(fiscalYearId);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit fiscal year</DialogTitle>
          <DialogDescription>
            Update the fiscal year details. Dates must not overlap another
            fiscal year.
          </DialogDescription>
        </DialogHeader>

        {fiscalYearQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading fiscal year...
          </div>
        ) : fiscalYearQuery.isError ? (
          <div className="space-y-4 py-4 text-center">
            <p className="font-medium">Unable to load the fiscal year</p>
            <p className="text-sm text-muted-foreground">
              {getApiErrorMessage(
                fiscalYearQuery.error,
                "An unexpected error occurred.",
              )}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => void fiscalYearQuery.refetch()}
                className="h-10 px-4"
              >
                Try again
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={onClose}
                className="h-10 px-4"
              >
                Close
              </Button>
            </div>
          </div>
        ) : fiscalYearQuery.data ? (
          <FiscalYearForm
            key={fiscalYearQuery.data.id}
            fiscalYear={fiscalYearQuery.data}
            onCancel={onClose}
            onSuccess={onSuccess}
          />
        ) : (
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="h-10 px-4"
            >
              Close
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
