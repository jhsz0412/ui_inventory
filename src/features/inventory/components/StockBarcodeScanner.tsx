import { useState, type FormEvent, type RefObject } from "react";
import { CircleAlert, ScanBarcode } from "lucide-react";

import { useLookupInventoryStockByBarcode } from "@/features/inventory/hooks/use-inventory-stock";
import type { InventoryStockBalanceSummary } from "@/features/inventory/types/inventory-stock";
import { getInventoryErrorMessage } from "@/features/inventory/utils/errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type StockBarcodeScannerProps = {
  onFound: (stock: InventoryStockBalanceSummary) => void;
  inputRef?: RefObject<HTMLInputElement | null>;
  compact?: boolean;
};

export default function StockBarcodeScanner({
  onFound,
  inputRef,
  compact = false,
}: StockBarcodeScannerProps) {
  const [barcode, setBarcode] = useState("");
  const [validationError, setValidationError] = useState("");
  const lookup = useLookupInventoryStockByBarcode();

  const errorMessage =
    validationError ||
    (lookup.isError
      ? getInventoryErrorMessage(
          lookup.error,
          "Unable to find stock for this barcode.",
        )
      : "");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (lookup.isPending) return;

    const value = barcode.trim();

    if (!value) {
      setValidationError("Scan or enter a barcode first.");
      return;
    }

    setValidationError("");
    lookup.mutate(value, {
      onSuccess: (stock) => {
        setBarcode("");
        onFound(stock);
      },
    });
  }

  function handleChange(value: string) {
    setBarcode(value);

    if (validationError) {
      setValidationError("");
    }

    if (lookup.isError) {
      lookup.reset();
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={compact ? "space-y-1.5" : "space-y-2"}
      noValidate
    >
      {compact ? (
        <Label htmlFor="stock-barcode-scan" className="sr-only">
          Scan stock barcode
        </Label>
      ) : (
        <div className="flex flex-col gap-1">
          <Label htmlFor="stock-barcode-scan">
            Scan barcode{" "}
            <span className="font-normal text-muted-foreground">
              (optional)
            </span>
          </Label>
          <p id="stock-barcode-hint" className="text-xs text-muted-foreground">
            Use a USB or Bluetooth scanner, or type the six-digit stock number.
            Scanning opens the stock details without replacing manual stock
            actions.
          </p>
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className={compact ? "relative w-full sm:w-72" : "relative flex-1"}>
          <ScanBarcode
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            ref={inputRef}
            id="stock-barcode-scan"
            name="barcode"
            value={barcode}
            onChange={(event) => handleChange(event.target.value)}
            placeholder="Scan or type stock number, e.g. 000001"
            autoComplete="off"
            spellCheck={false}
            disabled={lookup.isPending}
            aria-describedby={
              compact ? undefined : "stock-barcode-hint"
            }
            aria-invalid={Boolean(errorMessage)}
            className={compact ? "h-10 pl-9" : "h-10 pl-9 sm:w-96"}
          />
        </div>

        <Button
          type="submit"
          disabled={lookup.isPending}
          className="h-10 px-4"
        >
          {lookup.isPending ? "Finding stock..." : "Find stock"}
        </Button>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-2.5 text-sm text-destructive"
        >
          <CircleAlert
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <span>{errorMessage}</span>
        </div>
      )}
    </form>
  );
}
