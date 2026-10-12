/**
 * Refund policy: a request is only eligible within this many days of the
 * payment date. Enforced server-side by POST /api/refund-request so the client
 * copy and the API can never disagree.
 */
export const REFUND_WINDOW_DAYS = 10;

export const REFUND_WINDOW_MS = REFUND_WINDOW_DAYS * 24 * 60 * 60 * 1000;

/** Check a timestamp against the refund window. */
export function isWithinRefundWindow(paymentDate: Date, now = new Date()) {
  return now.getTime() - paymentDate.getTime() <= REFUND_WINDOW_MS;
}

/**
 * The date the refund window runs from.
 *
 * Prefers `paidAt` — the moment the payment was actually captured. Falls back
 * to `createdAt` for rows predating the `paidAt` column, so the window still
 * works if the backfill ever misses a row.
 */
export function resolvePaymentDate(payment: {
  paidAt?: Date | null;
  createdAt: Date;
}): Date {
  return payment.paidAt ?? payment.createdAt;
}

/**
 * Check a payment against the refund window, starting from its payment date.
 */
export function isPaymentWithinRefundWindow(
  payment: { paidAt?: Date | null; createdAt: Date },
  now = new Date()
) {
  return isWithinRefundWindow(resolvePaymentDate(payment), now);
}

/** Whole days left before the request falls outside the window, floored at 0. */
export function getRefundDaysRemaining(paymentDate: Date, now = new Date()) {
  const elapsed = now.getTime() - paymentDate.getTime();
  if (elapsed < 0) return REFUND_WINDOW_DAYS;
  return Math.max(0, Math.ceil((REFUND_WINDOW_MS - elapsed) / (24 * 60 * 60 * 1000)));
}