import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";

import { addRequisitionItems, getRequisition, type AddRequisitionItemRequest } from "@/features/requisitions/api/requisition-api";
import { requisitionsQueryKey } from "@/features/requisitions/hooks/use-requisitions";
import type { Requisition } from "@/features/requisitions/types/requisition";
import { ppmpsQueryKey, usePpmps, usePpmpUtilization } from "@/features/planning/hooks/use-ppmps";
import { formatAmount, formatQuantity } from "@/features/planning/shared/utils/format";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import type { PpmpItemUtilization } from "@/features/planning/types/ppmp";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/services/api-error";

type Props = {
  requisition: Requisition;
  onClose: () => void;
  onSuccess: (addedCount: number) => void;
};

type ItemDraft = {
  item: PpmpItemUtilization;
  quantity: string;
  notes: string;
};

const quantityPattern = /^(?:\d{1,14}(?:\.\d{0,4})?|\.\d{1,4})$/;

function isOnRequisition(requisition: Requisition, item: PpmpItemUtilization) {
  return requisition.items.some((line) =>
    line.inventoryItemId === item.inventoryItemId || line.ppmpItemId === item.ppmpItemId);
}

function defaultDraft(item: PpmpItemUtilization): ItemDraft {
  return { item, quantity: String(Math.min(1, item.remainingQuantity)), notes: "" };
}

function matchesSavedLine(request: AddRequisitionItemRequest, requisition: Requisition) {
  return requisition.items.some((line) =>
    line.ppmpItemId === request.ppmpItemId && line.inventoryItemId === request.inventoryItemId &&
    line.quantityRequested === request.quantityRequested && line.notes === request.notes);
}

export default function AddRequisitionItemDialog({ requisition, onClose, onSuccess }: Props) {
  const queryClient = useQueryClient();
  const approvedPpmpsQuery = usePpmps({
    fiscalYearId: requisition.fiscalYearId,
    departmentId: requisition.departmentId,
    status: "Approved",
  });
  const approvedPpmp = approvedPpmpsQuery.data?.[0];
  const utilizationQuery = usePpmpUtilization(approvedPpmp?.id ?? null, Boolean(approvedPpmp));

  const [search, setSearch] = useState("");
  const [drafts, setDrafts] = useState<Record<string, ItemDraft>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState("");
  const selectAllRef = useRef<HTMLInputElement>(null);

  const utilizationItems = utilizationQuery.data?.items ?? [];
  const currentItems = new Map(utilizationItems.map((item) => [item.ppmpItemId, item]));
  const selected = Object.values(drafts);
  const availableItems = [
    ...utilizationItems.filter((item) => drafts[item.ppmpItemId] ||
      (item.remainingQuantity > 0 && !isOnRequisition(requisition, item))),
    ...selected.map(({ item }) => item).filter((item) => !currentItems.has(item.ppmpItemId)),
  ];
  const term = search.trim().toLowerCase();
  const visibleItems = availableItems.filter((item) =>
    drafts[item.ppmpItemId] || !term || [item.itemCode, item.itemName].some((value) => value?.toLowerCase().includes(term) ?? false));
  const allVisibleSelected = visibleItems.length > 0 &&
    visibleItems.every((item) => Boolean(drafts[item.ppmpItemId]));
  const someVisibleSelected = visibleItems.some((item) => Boolean(drafts[item.ppmpItemId]));

  useEffect(() => {
    if (selectAllRef.current)
      selectAllRef.current.indeterminate = someVisibleSelected && !allVisibleSelected;
  }, [someVisibleSelected, allVisibleSelected]);

  const addMutation = useMutation({
    retry: false,
    mutationFn: async (requests: AddRequisitionItemRequest[]) => {
      try {
        return await addRequisitionItems(requisition.id, { items: requests });
      } catch (error) {
        // The server saves the whole batch in one transaction. If the response
        // was lost after commit, confirm by reading the requisition before
        // reporting a failure.
        try {
          const latest = await getRequisition(requisition.id);
          if (requests.every((request) => matchesSavedLine(request, latest)))
            return latest;
        } catch {
          // Keep the original error when the requisition cannot be reloaded.
        }
        throw error;
      }
    },
    onSuccess: async (latest, requests) => {
      const detailKey = [...requisitionsQueryKey, requisition.id];
      await queryClient.cancelQueries({ queryKey: detailKey, exact: true });
      await queryClient.invalidateQueries({ queryKey: requisitionsQueryKey, refetchType: "none" });
      queryClient.setQueryData(detailKey, latest);
      await queryClient.invalidateQueries({ queryKey: ppmpsQueryKey });
      onSuccess(requests.length);
    },
    onError: (error) => {
      setSubmitError(getApiErrorMessage(error, "Could not add the selected items. Nothing was saved."));
    },
  });
  const isBusy = addMutation.isPending;

  function clearError(id: string) {
    setErrors((previous) => Object.fromEntries(Object.entries(previous).filter(([key]) => key !== id)));
    setSubmitError("");
  }

  function toggleItem(item: PpmpItemUtilization, checked: boolean) {
    const id = item.ppmpItemId;
    setDrafts((previous) => checked
      ? { ...previous, [id]: defaultDraft(item) }
      : Object.fromEntries(Object.entries(previous).filter(([key]) => key !== id)));
    clearError(id);
  }

  function toggleVisibleItems(checked: boolean) {
    setDrafts((previous) => {
      if (!checked) {
        const visibleSelectedIds = new Set(visibleItems
          .filter((item) => Boolean(previous[item.ppmpItemId]))
          .map((item) => item.ppmpItemId));
        return Object.fromEntries(Object.entries(previous)
          .filter(([id]) => !visibleSelectedIds.has(id)));
      }

      const next = { ...previous };
      for (const item of visibleItems) {
        if (!next[item.ppmpItemId])
          next[item.ppmpItemId] = defaultDraft(item);
      }
      return next;
    });
    setErrors({});
    setSubmitError("");
  }

  function editDraft(id: string, field: "quantity" | "notes", value: string) {
    setDrafts((previous) => ({ ...previous, [id]: { ...previous[id], [field]: value } }));
    clearError(id);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isBusy || selected.length === 0) return;

    const problems: Record<string, string> = {};
    const requests: AddRequisitionItemRequest[] = [];
    const inventoryIds = new Set<string>();
    for (const draft of selected) {
      const id = draft.item.ppmpItemId;
      const item = currentItems.get(id);
      const quantity = Number(draft.quantity);
      if (isOnRequisition(requisition, draft.item)) {
        problems[id] = "This item is already on the requisition. Edit the existing line to change its quantity.";
      } else if (!item || item.remainingQuantity <= 0) {
        problems[id] = "This item has no remaining allocation. Uncheck it to continue.";
      } else if (!quantityPattern.test(draft.quantity.trim()) || !Number.isFinite(quantity) || quantity <= 0) {
        problems[id] = "Enter a quantity greater than zero with up to four decimal places.";
      } else if (quantity > item.remainingQuantity) {
        problems[id] = `Only ${formatQuantity(item.remainingQuantity)} remains in the PPMP.`;
      } else if (Math.round(quantity * item.estimatedUnitCost * 10_000) / 10_000 > item.remainingBudget) {
        problems[id] = `Only ${formatAmount(item.remainingBudget)} remains in the PPMP budget.`;
      } else if (inventoryIds.has(item.inventoryItemId)) {
        problems[id] = "Select only one PPMP line for this inventory item.";
      } else {
        inventoryIds.add(item.inventoryItemId);
        requests.push({
          ppmpItemId: id,
          inventoryItemId: item.inventoryItemId,
          quantityRequested: quantity,
          notes: draft.notes.trim() || null,
        });
      }
    }

    setErrors(problems);
    setSubmitError("");
    if (Object.keys(problems).length === 0) addMutation.mutate(requests);
  }

  return (
    <Dialog open disablePointerDismissal={isBusy} onOpenChange={(open) => { if (!open && !isBusy) onClose(); }}>
      <DialogContent className="max-w-3xl" showCloseButton={!isBusy}>
        <DialogHeader>
          <DialogTitle>Add requisition items</DialogTitle>
          <DialogDescription>Select items from the approved PPMP and enter the quantity for each. All selected items are saved together.</DialogDescription>
        </DialogHeader>

        {approvedPpmpsQuery.isPending || (approvedPpmp && utilizationQuery.isPending) ? (
          <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> Loading approved PPMP items…
          </p>
        ) : (approvedPpmpsQuery.isError && !approvedPpmpsQuery.data) ||
            (approvedPpmp && utilizationQuery.isError && !utilizationQuery.data) ? (
          <p role="alert" className="text-sm text-destructive">
            {utilizationQuery.error instanceof ApiError && utilizationQuery.error.status === 403
              ? "Viewing PPMP allocations requires the planning.ppmp.utilization.read permission."
              : getApiErrorMessage(approvedPpmpsQuery.error ?? utilizationQuery.error, "Unable to load approved PPMP items.")}
          </p>
        ) : !approvedPpmp ? (
          <p className="text-sm text-muted-foreground">No approved PPMP is available for this department and fiscal year.</p>
        ) : availableItems.length === 0 ? (
          <p className="text-sm text-muted-foreground">There are no additional items with remaining allocation in {approvedPpmp.code}.</p>
        ) : (
          <form onSubmit={submit} noValidate className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <Input type="search" aria-label="Search PPMP items" placeholder="Search by item name or code"
                className="min-w-48 flex-1" value={search} disabled={isBusy}
                onChange={(event) => setSearch(event.target.value)} />
              <span className="text-sm text-muted-foreground">{approvedPpmp.code}</span>
            </div>

            {visibleItems.length === 0 ? <p className="text-sm text-muted-foreground">No PPMP items match your search.</p> : (
              <>
                <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 px-3 py-2">
                  <label className="flex items-center gap-2 text-sm font-medium">
                    <input ref={selectAllRef} type="checkbox" checked={allVisibleSelected}
                      disabled={isBusy} aria-label="Select all shown items"
                      className="size-4 accent-primary"
                      onChange={(event) => toggleVisibleItems(event.target.checked)} />
                    Select all shown items
                  </label>
                  <span className="text-xs text-muted-foreground">{visibleItems.length} shown</span>
                </div>

                <ul aria-label="PPMP items" className="max-h-[42vh] divide-y divide-border overflow-y-auto rounded-lg border border-border">
                  {visibleItems.map((item) => {
                    const id = item.ppmpItemId;
                    const name = item.itemName ?? item.itemCode ?? "PPMP item";
                    const draft = drafts[id];
                    const error = errors[id];

                    return (
                      <li key={id} className="space-y-2 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <label className="flex min-w-0 flex-1 items-start gap-3">
                            <input type="checkbox" checked={Boolean(draft)} disabled={isBusy}
                              aria-label={`Select ${name}`} className="mt-1 size-4 accent-primary"
                              onChange={(event) => toggleItem(item, event.target.checked)} />
                            <span>
                              <span className="block text-sm font-medium">{name}</span>
                              <span className="block text-xs text-muted-foreground">
                                {item.itemCode && `${item.itemCode} · `}
                                {formatQuantity(item.remainingQuantity)} {item.unitOfMeasureCode ?? ""} available
                                {item.estimatedUnitCost > 0 &&
                                  ` · ${formatAmount(item.estimatedUnitCost)} per unit · ${formatAmount(item.remainingBudget)} budget remaining`}
                              </span>
                            </span>
                          </label>
                          {draft && <label className="w-28 space-y-1 text-xs">
                            <span>Quantity</span>
                            <Input type="number" inputMode="decimal" min="0" step="any" aria-label={`Quantity for ${name}`}
                              aria-invalid={Boolean(error)} disabled={isBusy}
                              value={draft.quantity} onChange={(event) => editDraft(id, "quantity", event.target.value)} />
                          </label>}
                        </div>
                        {draft && <Input aria-label={`Notes for ${name}`} placeholder="Optional item note" maxLength={500}
                          value={draft.notes} disabled={isBusy} onChange={(event) => editDraft(id, "notes", event.target.value)} />}
                        {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
                      </li>
                    );
                  })}
                </ul>
              </>
            )}

            {submitError && <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{submitError}</p>}

            <DialogFooter className="items-center">
              <p className="mr-auto text-sm text-muted-foreground">{selected.length} selected</p>
              <Button type="button" variant="outline" disabled={isBusy} onClick={onClose}>Close</Button>
              <Button type="submit" disabled={isBusy || selected.length === 0}>
                {isBusy ? "Adding items…" : selected.length === 0 ? "Add items" : `Add ${selected.length} ${selected.length === 1 ? "item" : "items"}`}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
