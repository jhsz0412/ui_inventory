import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  recordDeliveryReceipt, recordReceivingException, recordReceivingReturn,
  resolveReceivingException, reviewReceivingException,
} from "@/features/fulfillment/api/receiving-api";
import {
  fulfillmentQueryKey, useFulfillmentStorageLocations, useFulfillmentWarehouses,
} from "@/features/fulfillment/hooks/use-fulfillment";
import { receivingQueryKey, useReceivingEmployees } from "@/features/fulfillment/hooks/use-receiving";
import { inventoryStockQueryKey } from "@/features/inventory/hooks/use-inventory-stock";
import {
  discrepancyTypes, type ReceivingDeliveryDetails, type ReceivingException, type ReceivingItem, type ReceivingReturnRequest,
} from "@/features/fulfillment/types/receiving";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import { formatQuantity } from "@/features/planning/shared/utils/format";

export type ReceivingAction = { type: "receipt" | "exception" | "return" } |
  { type: "review" | "resolve"; exception: ReceivingException };

const labels = {
  receipt: "Confirm receipt",
  exception: "Save discrepancy",
  return: "Review return",
  review: "Start review",
  resolve: "Resolve exception",
};
const selectClass = "h-9 w-full rounded-md border border-input bg-background px-3 text-sm";

function itemLabel(item: ReceivingItem) {
  return [item.itemName ?? item.inventoryItemId, item.storageLocationCode].filter(Boolean).join(" · ");
}

function amount(value: string | null) {
  const text = value?.trim() ?? "";
  return /^(?:\d{1,14}(?:\.\d{0,4})?|\.\d{1,4})$/.test(text) ? Number(text) : NaN;
}

type Props = {
  details: ReceivingDeliveryDetails;
  action: ReceivingAction;
  onCancel: () => void;
  onSaved: (message: string) => void;
  onSaving: (saving: boolean) => void;
};

export default function ReceivingActionForm({ details, action, onCancel, onSaved, onSaving }: Props) {
  const { type } = action;
  const deliveryId = details.delivery.id;
  const queryClient = useQueryClient();
  const [requestId] = useState(() => crypto.randomUUID());
  const items = type === "return" ? details.items.filter((item) => item.receivedQuantity > item.returnedQuantity) : details.items;
  const [itemId, setItemId] = useState(items[0]?.id ?? "");
  const [warehouseId, setWarehouseId] = useState("");
  const [discrepancyType, setDiscrepancyType] = useState<keyof typeof discrepancyTypes>("MissingQuantity");
  const [error, setError] = useState("");
  const [returnToConfirm, setReturnToConfirm] = useState<ReceivingReturnRequest | null>(null);
  const [confirmingReturn, setConfirmingReturn] = useState(false);
  const employees = useReceivingEmployees(type === "receipt");
  const warehouses = useFulfillmentWarehouses(type === "return");
  const locations = useFulfillmentStorageLocations(warehouseId || null, type === "return");
  const selected = items.find((item) => item.id === itemId);
  const mutation = useMutation({
    mutationFn: (run: () => Promise<ReceivingDeliveryDetails>) => run(),
    onMutate: () => onSaving(true),
    onSettled: () => onSaving(false),
    onSuccess: async () => {
      const keys: (readonly string[])[] = [receivingQueryKey, fulfillmentQueryKey];
      if (returnToConfirm?.restoreStock) keys.push(inventoryStockQueryKey);
      await Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      onSaved({
        receipt: "Receipt recorded.", exception: "Discrepancy recorded.", return: "Return recorded.",
        review: "Exception is under review.", resolve: "Exception resolved.",
      }[type]);
    },
  });

  function submit(form: HTMLFormElement) {
    setError("");
    mutation.reset();
    const data = new FormData(form);
    const read = (name: string) => String(data.get(name) ?? "").trim() || null;

    if (type === "receipt") {
      if (employees.isError) return setError("Unable to verify the receiving employee.");
      const receiver = read("receiver");
      if (!receiver) return setError("Select the actual receiving employee.");
      const lines = details.items.flatMap((item) => {
        const value = read(item.id);
        return value ? [{ deliveryItemId: item.id, quantityReceived: amount(value), allowed: item.remainingQuantity }] : [];
      });
      if (lines.some((line) => !Number.isFinite(line.quantityReceived) || line.quantityReceived > line.allowed))
        return setError("Received quantities must be within the remaining dispatched quantities and have up to four decimal places.");

      const receiptItems = lines.filter((line) => line.quantityReceived > 0)
        .map(({ deliveryItemId, quantityReceived }) => ({ deliveryItemId, quantityReceived }));
      if (!receiptItems.length) return setError("Enter at least one received quantity greater than zero.");
      mutation.mutate(() => recordDeliveryReceipt(deliveryId, {
        requestId, receivedByEmployeeId: receiver, items: receiptItems, remarks: read("remarks"),
      }));
    } else if (type === "exception") {
      const quantity = amount(read("quantity"));
      const description = read("description");
      if (!selected || !description || !Number.isFinite(quantity) || (quantity === 0 && discrepancyType !== "Other"))
        return setError("Select an item and enter its discrepancy quantity and description.");

      mutation.mutate(() => recordReceivingException(deliveryId, {
        requestId, deliveryItemId: selected.id, type: discrepancyType, quantity, description,
      }));
    } else if (type === "return") {
      const quantity = amount(read("quantity"));
      const reason = read("reason");
      const storageLocationId = read("location");
      const restoreStock = data.has("restore");
      if (!selected || !reason || !Number.isFinite(quantity) || quantity <= 0 ||
        quantity > selected.receivedQuantity - selected.returnedQuantity) {
        return setError("Enter a return reason and a quantity within the received balance.");
      }
      if (restoreStock && !storageLocationId) return setError("Select a storage location to restore stock.");
      setReturnToConfirm({ requestId, deliveryItemId: selected.id, quantity, reason, storageLocationId, restoreStock });
      setConfirmingReturn(true);
    } else if (type === "review" && "exception" in action) {
      mutation.mutate(() => reviewReceivingException(deliveryId, action.exception.id, requestId));
    } else if (type === "resolve" && "exception" in action) {
      const remarks = read("remarks");
      const actionTaken = read("actionTaken");
      if (!remarks || !actionTaken) return setError("Enter the resolution remarks and the action taken.");
      mutation.mutate(() => resolveReceivingException(deliveryId, action.exception.id, {
        requestId, remarks, actionTaken, relatedReturnId: read("returnId"),
      }));
    }
  }

  const errorMessage = error || (mutation.isError ? getApiErrorMessage(mutation.error, "Unable to save the receiving action.") : "");

  if (confirmingReturn && returnToConfirm) {
    return (
      <div className="space-y-4 rounded-lg border border-border p-4">
        <h3 className="font-semibold">Confirm return</h3>
        <p className="text-sm">{formatQuantity(returnToConfirm.quantity)} × {selected ? itemLabel(selected) : "Item"}</p>
        <p className="text-sm text-muted-foreground">{returnToConfirm.restoreStock
          ? "This will create a warehouse return and an audited stock receipt at the selected location."
          : "This records the physical return only. Available stock stays unchanged."}</p>
        {errorMessage && <p role="alert" className="text-sm text-destructive">{errorMessage}</p>}
        <div className="flex justify-end gap-2">
          <Button variant="outline" disabled={mutation.isPending} onClick={() => { mutation.reset(); setConfirmingReturn(false); }}>
            Back
          </Button>
          <Button disabled={mutation.isPending}
            onClick={() => mutation.mutate(() => recordReceivingReturn(deliveryId, returnToConfirm))}>
            {mutation.isPending ? "Saving…" : "Confirm return"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form noValidate className="space-y-4 rounded-lg border border-border p-4" onSubmit={(event) => {
      event.preventDefault();
      submit(event.currentTarget);
    }}>
      <fieldset className="space-y-4" disabled={mutation.isPending}>
        {type === "receipt" && (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="receiver">Actual receiving employee</Label>
              <select id="receiver" name="receiver" className={selectClass} disabled={employees.isPending}>
                <option value="">{employees.isPending ? "Loading active employees…" : "Select an employee"}</option>
                {employees.data?.map((employee) =>
                  <option value={employee.id} key={employee.id}>{employee.name} · {employee.department}</option>,
                )}
              </select>
              {employees.isError && <p role="alert" className="text-sm text-destructive">Unable to load active employees.</p>}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {details.items.filter((item) => item.remainingQuantity > 0).map((item) => (
                <div className="space-y-1.5" key={item.id}>
                  <Label htmlFor={`receive-${item.id}`}>Receive {itemLabel(item)}</Label>
                  <Input id={`receive-${item.id}`} name={item.id} inputMode="decimal"
                    placeholder={`Up to ${formatQuantity(item.remainingQuantity)}`} />
                </div>
              ))}
            </div>
            <Notes name="remarks" label="Receiving remarks" />
          </>
        )}

        {(type === "exception" || type === "return") && (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="receiving-action-item">Delivery item</Label>
              <select className={selectClass} id="receiving-action-item" value={itemId}
                onChange={(event) => setItemId(event.target.value)}>
                {items.map((item) => <option key={item.id} value={item.id}>{itemLabel(item)}</option>)}
              </select>
            </div>
            {selected && <p className="text-sm text-muted-foreground">
              Dispatched {formatQuantity(selected.expectedQuantity)} · Received {formatQuantity(selected.receivedQuantity)}
              {" · "}{type === "return" ? `Available to return ${formatQuantity(selected.receivedQuantity - selected.returnedQuantity)}`
                : `Difference ${formatQuantity(selected.remainingQuantity)}`}
            </p>}
            {type === "exception" && (
              <div className="space-y-1.5">
                <Label htmlFor="discrepancy-type">Discrepancy type</Label>
                <select id="discrepancy-type" className={selectClass} value={discrepancyType}
                  onChange={(event) => setDiscrepancyType(event.target.value as keyof typeof discrepancyTypes)}>
                  {Object.entries(discrepancyTypes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="receiving-quantity">{type === "return" ? "Return quantity" : "Discrepancy quantity"}</Label>
              <Input id="receiving-quantity" name="quantity" inputMode="decimal" defaultValue={returnToConfirm?.quantity} />
            </div>
            {type === "exception" ? <Notes name="description" label="Discrepancy description" /> : (
              <>
                <Notes name="reason" label="Return reason" defaultValue={returnToConfirm?.reason} />
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="return-warehouse">Return warehouse</Label>
                    <select id="return-warehouse" className={selectClass} value={warehouseId}
                      onChange={(event) => setWarehouseId(event.target.value)}>
                      <option value="">Select warehouse</option>
                      {warehouses.data?.filter((warehouse) => warehouse.isActive).map((warehouse) =>
                        <option value={warehouse.warehouseId} key={warehouse.warehouseId}>{warehouse.name}</option>,
                      )}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="return-location">Return storage location</Label>
                    <select key={warehouseId} id="return-location" name="location" className={selectClass}
                      defaultValue={returnToConfirm?.storageLocationId ?? ""}>
                      <option value="">Select location</option>
                      {locations.data?.filter((location) => location.isActive).map((location) =>
                        <option value={location.storageLocationId} key={location.storageLocationId}>{location.name}</option>,
                      )}
                    </select>
                  </div>
                </div>
                {(warehouses.isError || locations.isError) && <p role="alert" className="text-sm text-destructive">
                  Unable to load return locations.
                </p>}
                <label className="flex items-start gap-2 text-sm">
                  <input type="checkbox" name="restore" className="mt-0.5" defaultChecked={returnToConfirm?.restoreStock} />
                  <span>Restore stock through a warehouse return transaction</span>
                </label>
                <p className="text-xs text-muted-foreground">A physical return alone leaves available stock unchanged.</p>
              </>
            )}
          </>
        )}

        {type === "review" && <p className="text-sm">Start review of this discrepancy.</p>}
        {type === "resolve" && "exception" in action && (
          <>
            <Notes name="remarks" label="Resolution remarks" />
            <Notes name="actionTaken" label="Action taken" />
            <div className="space-y-1.5">
              <Label htmlFor="resolution-return">Related return</Label>
              <select className={selectClass} id="resolution-return" name="returnId">
                <option value="">Select a return if applicable</option>
                {details.returns.filter((returned) => returned.deliveryItemId === action.exception.deliveryItemId)
                  .map((returned) => (
                    <option value={returned.id} key={returned.id}>
                      {returned.warehouseReturnNumber ?? returned.id.slice(0, 8)} · {returned.reason}
                    </option>
                  ))}
              </select>
            </div>
          </>
        )}
      </fieldset>

      {errorMessage && <p role="alert" className="text-sm text-destructive">{errorMessage}</p>}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" disabled={mutation.isPending} onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={mutation.isPending}>{mutation.isPending ? "Saving…" : labels[type]}</Button>
      </div>
    </form>
  );
}

function Notes({ name, label, defaultValue }: { name: string; label: string; defaultValue?: string }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={`receiving-${name}`}>{label}</Label>
      <textarea id={`receiving-${name}`} name={name} rows={2} maxLength={500} defaultValue={defaultValue}
        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" />
    </div>
  );
}
