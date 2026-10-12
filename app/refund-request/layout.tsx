import type { Metadata } from "next";
import { REFUND_WINDOW_DAYS } from "@/lib/refundPolicy";

export const metadata: Metadata = {
  title: "Refund Request",
  description: `Request a refund for your Sneh Matrimony membership within ${REFUND_WINDOW_DAYS} days of payment. Our team will review your request promptly.`,
  robots: { index: false, follow: false },
};

export default function RefundRequestLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
