const amountFormatter = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const quantityFormatter = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 4,
});

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
});

export function formatAmount(value: number | null | undefined) {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "—";
  }

  return amountFormatter.format(value);
}

export function formatQuantity(value: number | null | undefined) {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "—";
  }

  return quantityFormatter.format(value);
}

/**
 * Formats a backend DateOnly value ("YYYY-MM-DD") without shifting it into
 * another day through timezone conversion.
 */
export function formatDateOnly(value: string | null | undefined) {
  if (!value) return "—";

  const [year, month, day] = value.split("-").map(Number);

  if (!year || !month || !day) return "—";

  return dateFormatter.format(new Date(year, month - 1, day));
}

export function getUsagePercent(value: number, total: number) {
  if (!total || total <= 0) return 0;

  return Math.min(100, Math.max(0, (value / total) * 100));
}
