const quantityFormatter = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 4,
});

export function formatInventoryQuantity(value: number | null | undefined) {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "—";
  }

  return quantityFormatter.format(value);
}

export function formatSignedQuantity(value: number) {
  if (Number.isNaN(value)) return "—";

  const formatted = quantityFormatter.format(Math.abs(value));

  if (value === 0) return "0";

  return value > 0 ? `+${formatted}` : `-${formatted}`;
}
