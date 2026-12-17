"use client";

import { DocumentActions } from "@/components/ui/document-actions";

export function QuoteActions({
  quoteId,
  clientEmail,
  disabled,
}: {
  quoteId: string;
  clientEmail: string | null;
  disabled: boolean;
}) {
  return (
    <DocumentActions source="presupuestos" id={quoteId} clientEmail={clientEmail} allowSend={!disabled} />
  );
}
