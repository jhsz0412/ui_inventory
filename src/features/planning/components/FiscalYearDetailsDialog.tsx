import type { ReactNode } from "react";
import { LoaderCircle } from "lucide-react";

import FiscalYearStatusBadge from "@/features/planning/components/FiscalYearStatusBadge";
import StatusBadge from "@/features/organization/shared/components/StatusBadge";
import { useFiscalYear } from "@/features/planning/hooks/use-fiscal-years";
import { formatDateOnly } from "@/features/planning/shared/utils/format";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

type FiscalYearDetailsDialogProps = {
  fiscalYearId: string;
  onClose: () => void;
};

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0 rounded-lg border border-border bg-muted/20 p-3">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 break-words text-sm font-medium">{value}</dd>
    </div>
  );
}

export default function FiscalYearDetailsDialog({
  fiscalYearId,
  onClose,
}: FiscalYearDetailsDialogProps) {
  const fiscalYearQuery = useFiscalYear(fiscalYearId);

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent className="max-w-2xl">
        <SheetHeader>
          <SheetTitle>Fiscal year details</SheetTitle>
          <SheetDescription>
            Review the fiscal year period and its current status.
          </SheetDescription>
        </SheetHeader>

        <SheetBody>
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
              <Button
                type="button"
                variant="outline"
                onClick={() => void fiscalYearQuery.refetch()}
                className="h-10 px-4"
              >
                Try again
              </Button>
            </div>
          ) : fiscalYearQuery.data ? (
            <div>
              <dl className="grid gap-3 sm:grid-cols-2">
                <DetailRow label="Code" value={fiscalYearQuery.data.code} />
                <DetailRow label="Name" value={fiscalYearQuery.data.name} />
                <DetailRow
                  label="Start date"
                  value={formatDateOnly(fiscalYearQuery.data.startDate)}
                />
                <DetailRow
                  label="End date"
                  value={formatDateOnly(fiscalYearQuery.data.endDate)}
                />
                <DetailRow
                  label="Status"
                  value={
                    <FiscalYearStatusBadge
                      status={fiscalYearQuery.data.status}
                    />
                  }
                />
                <DetailRow
                  label="Active"
                  value={<StatusBadge isActive={fiscalYearQuery.data.isActive} />}
                />
                <DetailRow
                  label="Created date"
                  value={formatDateTime(fiscalYearQuery.data.createdAtUtc)}
                />
                <DetailRow
                  label="Last updated"
                  value={formatDateTime(fiscalYearQuery.data.updatedAtUtc)}
                />
              </dl>

              {fiscalYearQuery.data.status === "Closed" && (
                <p className="mt-4 rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-400">
                  This fiscal year is closed. Reopen it to allow new PPMPs and
                  PPMP submissions.
                </p>
              )}
            </div>
          ) : null}
        </SheetBody>

        <SheetFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-10 px-4"
          >
            Close
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
