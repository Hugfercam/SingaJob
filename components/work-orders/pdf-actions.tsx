"use client";

import { DocumentActions } from "@/components/ui/document-actions";

export function PdfActions({
  workOrderId,
  title,
  disabled,
  clientEmail,
}: {
  workOrderId: string;
  title: string;
  disabled?: boolean;
  clientEmail?: string | null;
}) {
  if (disabled) return null;
  return (
    <DocumentActions source="partes" id={workOrderId} clientEmail={clientEmail} shareTitle={title} allowSend />
  );
}
