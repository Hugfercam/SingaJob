import { issuerSelect } from "./brand";
import { readAttachmentFile } from "@/lib/attachments/storage";
import { getPrisma } from "@/lib/db";
import { attachmentKindLabel } from "@/lib/domain/attachments";
import { tenantScope } from "@/lib/domain/tenant";
import type { Role } from "@/lib/generated/prisma/client";
import {
  checklistItems,
  formatFieldValue,
} from "@/lib/work-orders/format";
import { readFieldDefinitions } from "@/lib/work-orders/fields";
import { workOrderScope } from "@/lib/work-orders/access";
import { linesTotalCents, listLines } from "@/lib/work-orders/lines";
import { formatCents, formatQuantity } from "@/lib/work-orders/money";

import {
  formatSignatureDate,
  resolveTechnicianName,
  signatureSignerName,
} from "./data";
import type { AlbaranData } from "./albaran";

export type BuiltAlbaran = {
  data: AlbaranData;
  fileName: string;
  clientName: string;
  clientEmail: string | null;
  status: string;
};

/**
 * Prepara el albarán de un parte.
 *
 * Está fuera de la ruta para que lo usen tanto la descarga como el envío por
 * correo: el PDF tiene que salir idéntico por los dos caminos.
 */
export async function buildAlbaran({
  companyId,
  viewer,
  workOrderId,
}: {
  companyId: string;
  viewer: { role: Role; userId: string };
  workOrderId: string;
}): Promise<BuiltAlbaran | null> {
  const workOrder = await getPrisma().workOrder.findFirst({
    where: {
      id: workOrderId,
      ...workOrderScope(companyId, viewer),
    },
    select: {
      id: true,
      title: true,
      thanks: true,
      footer: true,
      status: true,
      fieldsSnapshot: true,
      values: true,
      startedAt: true,
      completedAt: true,
      createdAt: true,
      client: { select: { name: true, address: true, phone: true, email: true } },
      project: { select: { name: true } },
      assignedTo: { select: { name: true } },
      createdBy: { select: { name: true } },
      company: {
        select: issuerSelect,
      },
      attachments: {
        where: tenantScope(companyId),
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          kind: true,
          storageKey: true,
          createdAt: true,
        },
      },
    },
  });

  if (!workOrder) {
    return null;
  }

  const lines = await listLines(companyId, workOrderId, viewer);
  const linesTotal = linesTotalCents(lines);

  const fields = readFieldDefinitions(workOrder.fieldsSnapshot);
  const values =
    typeof workOrder.values === "object" && workOrder.values !== null
      ? (workOrder.values as Record<string, unknown>)
      : {};

  const technicianName = resolveTechnicianName(
    workOrder.assignedTo?.name ?? null,
    workOrder.createdBy?.name ?? null,
  );

  const photos: AlbaranData["photos"] = [];
  const signatures: AlbaranData["signatures"] = [];

  for (const attachment of workOrder.attachments) {
    try {
      const bytes = await readAttachmentFile(attachment.storageKey);

      if (attachment.kind === "PHOTO") {
        photos.push({ id: attachment.id, bytes });
      } else {
        signatures.push({
          id: attachment.id,
          label: attachmentKindLabel(attachment.kind),
          name: signatureSignerName({
            kind: attachment.kind,
            clientName: workOrder.client.name,
            technicianName,
          }),
          date: formatSignatureDate(attachment.createdAt),
          bytes,
        });
      }
    } catch {
      // Un archivo perdido no debe impedir generar el albarán.
    }
  }

  const data: AlbaranData = {
    thanks: workOrder.thanks,
    footer: workOrder.footer,
    brand: workOrder.company.brand,
    companyName: workOrder.company.name,
    companyCif: workOrder.company.cif,
    companyAddress: workOrder.company.address,
    companyPhone: workOrder.company.phone,
    title: workOrder.title,
    documentDate: workOrder.completedAt ?? workOrder.createdAt,
    clientName: workOrder.client.name,
    clientAddress: workOrder.client.address,
    clientPhone: workOrder.client.phone,
    projectName: workOrder.project?.name ?? null,
    technicianName,
    createdAt: workOrder.createdAt,
    startedAt: workOrder.startedAt,
    completedAt: workOrder.completedAt,
    fields: fields.map((field) => {
      const items =
        field.type === "CHECKLIST"
          ? checklistItems(field, values[field.id])
          : undefined;

      return {
        label: field.label,
        value: formatFieldValue(field, values[field.id]),
        ...(items && items.length > 0 ? { items } : {}),
      };
    }),
    lines: lines.map((line) => ({
      description: line.description,
      kind: line.kind === "LABOR" ? "Mano de obra" : "Material",
      quantity: formatQuantity(line.quantity),
      unitPrice: formatCents(line.unitPriceCents),
      total: formatCents(line.totalCents),
    })),
    linesTotal: lines.length > 0 ? formatCents(linesTotal) : null,
    photos,
    signatures,
    generatedAt: new Date(),
  };

  const safeName = workOrder.title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);

  return {
    data,
    fileName: `albaran-${safeName || "parte"}.pdf`,
    clientName: workOrder.client.name,
    clientEmail: workOrder.client.email,
    status: workOrder.status,
  };
}
