export function formatPrice(amount) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return "$0";

  const hasCents = !Number.isInteger(value);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(value);
}

export function truncate(text, maxLength = 100) {
  const value = String(text ?? "");
  if (value.length <= maxLength) return value;
  return value.slice(0, Math.max(0, maxLength - 1)).trimEnd() + "…";
}
