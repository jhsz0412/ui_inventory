import { useCallback, useRef } from "react";
import JsBarcode from "jsbarcode";
import { Printer } from "lucide-react";

import type { InventoryStockBalanceSummary } from "@/features/inventory/types/inventory-stock";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type BarcodeLabelDialogProps = {
  item: InventoryStockBalanceSummary;
  onClose: () => void;
};

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export default function BarcodeLabelDialog({
  item,
  onClose,
}: BarcodeLabelDialogProps) {
  const barcodeRef = useRef<SVGSVGElement | null>(null);
  const setBarcodeRef = useCallback(
    (svg: SVGSVGElement | null) => {
      barcodeRef.current = svg;

      if (!svg) return;

      JsBarcode(svg, item.stockNumber, {
        format: "CODE128",
        width: 2,
        height: 64,
        displayValue: true,
        fontSize: 16,
        margin: 8,
        background: "#ffffff",
        lineColor: "#000000",
      });
    },
    [item.stockNumber],
  );

  function handlePrint() {
    const svg = barcodeRef.current;

    if (!svg) return;

    const printWindow = window.open("", "_blank", "width=480,height=360");

    if (!printWindow) return;

    const labelHtml = `
      <html>
        <head>
          <title>Barcode label ${escapeHtml(item.stockNumber)}</title>
          <style>
            @page { margin: 12mm; }
            * { box-sizing: border-box; }
            body {
              margin: 0;
              font-family: Arial, sans-serif;
              color: #000;
              background: #fff;
            }
            .label {
              display: inline-block;
              min-width: 320px;
              max-width: 100%;
              padding: 18px 22px;
              border: 1px solid #000;
              text-align: center;
            }
            .eyebrow {
              margin: 0;
              font-size: 11px;
              font-weight: 700;
              letter-spacing: 0.08em;
              text-transform: uppercase;
            }
            .name {
              margin: 6px 0 0;
              font-size: 20px;
              font-weight: 700;
            }
            .code {
              margin: 4px 0 0;
              font-size: 13px;
            }
            svg {
              display: block;
              max-width: 100%;
              height: auto;
              margin: 10px auto 0;
            }
          </style>
        </head>
        <body>
          <div class="label">
            <p class="eyebrow">Inventory stock</p>
            <p class="name">${escapeHtml(item.itemName)}</p>
            <p class="code">Item code: ${escapeHtml(item.itemCode)}</p>
            ${svg.outerHTML}
          </div>
        </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(labelHtml);
    printWindow.document.close();
    printWindow.addEventListener("afterprint", () => printWindow.close());
    printWindow.focus();
    printWindow.print();
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Barcode label</DialogTitle>
          <DialogDescription>
            Print or scan this label to open the stock details for this item.
          </DialogDescription>
        </DialogHeader>

        <div className="flex justify-center rounded-lg border border-border bg-muted/40 p-4">
          <div className="w-full max-w-sm rounded-md border border-neutral-300 bg-white p-4 text-center text-black">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
              Inventory stock
            </p>
            <p className="mt-1 text-lg font-semibold">{item.itemName}</p>
            <p className="text-xs text-neutral-600">
              Item code: {item.itemCode}
            </p>
            <svg
              ref={setBarcodeRef}
              className="mx-auto mt-3 max-w-full"
              role="img"
              aria-label={`Barcode ${item.stockNumber}`}
            />
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          The barcode encodes the six-digit stock number. The same label works
          for any storage location because scanning identifies the inventory
          item and its details show all locations.
        </p>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-10 px-4"
          >
            Close
          </Button>
          <Button type="button" onClick={handlePrint} className="h-10 px-4">
            <Printer className="size-4" aria-hidden="true" />
            Print label
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
