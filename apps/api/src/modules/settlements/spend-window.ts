import { toDateString } from '../../common/time/clock';

/**
 * Whether a document is dated outside the spending window of its request, which runs from
 * the delivery date to the maximum spend date, both inclusive.
 * Business rule (decision 0015): this only marks the document; it never blocks it.
 * A request without delivery dates has no window, so nothing is outside it.
 */
export function isOutsideSpendWindow(
  documentDate: Date,
  deliveryDate: Date | null,
  maxSpendDate: Date | null,
): boolean {
  if (!deliveryDate || !maxSpendDate) return false;
  const day = toDateString(documentDate);
  return day < toDateString(deliveryDate) || day > toDateString(maxSpendDate);
}
